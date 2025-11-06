import { Response } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { Event, EventStatus } from '../models/Event';
import { SwapRequest, SwapRequestStatus } from '../models/SwapRequest';
import { AuthRequest } from '../middleware/auth';

const swapRequestSchema = z.object({
  mySlotId: z.string(),
  theirSlotId: z.string()
});

const swapResponseSchema = z.object({
  accept: z.boolean()
});

/**
 * GET /api/swappable-slots
 * Returns all swappable slots from other users (not the logged-in user)
 */
export const getSwappableSlots = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const slots = await Event.find({
      status: EventStatus.SWAPPABLE,
      userId: { $ne: req.userId }
    })
      .populate('userId', 'name email')
      .sort({ startTime: 1 });

    res.json(slots);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch swappable slots' });
  }
};

/**
 * POST /api/swap-request
 * Creates a new swap request
 * - Verifies both slots exist and are SWAPPABLE
 * - Creates SwapRequest record
 * - Updates both slots to SWAP_PENDING
 */
export const createSwapRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { mySlotId, theirSlotId } = swapRequestSchema.parse(req.body);

    // Validate ObjectIds
    if (!mongoose.Types.ObjectId.isValid(mySlotId) || !mongoose.Types.ObjectId.isValid(theirSlotId)) {
      await session.abortTransaction();
      res.status(400).json({ error: 'Invalid slot IDs' });
      return;
    }

    // Find and verify both slots
    const mySlot = await Event.findOne({ _id: mySlotId, userId: req.userId }).session(session);
    const theirSlot = await Event.findById(theirSlotId).session(session);

    if (!mySlot || !theirSlot) {
      await session.abortTransaction();
      res.status(404).json({ error: 'One or both slots not found' });
      return;
    }

    // Verify the requester owns their slot
    if (mySlot.userId.toString() !== req.userId) {
      await session.abortTransaction();
      res.status(403).json({ error: 'You do not own the offered slot' });
      return;
    }

    // Verify both slots are SWAPPABLE
    if (mySlot.status !== EventStatus.SWAPPABLE || theirSlot.status !== EventStatus.SWAPPABLE) {
      await session.abortTransaction();
      res.status(400).json({ error: 'Both slots must be swappable' });
      return;
    }

    // Verify not trying to swap with themselves
    if (mySlot.userId.toString() === theirSlot.userId.toString()) {
      await session.abortTransaction();
      res.status(400).json({ error: 'Cannot swap with yourself' });
      return;
    }

    // Create swap request
    const swapRequest = await SwapRequest.create([{
      requesterId: req.userId,
      requesterSlotId: mySlotId,
      targetUserId: theirSlot.userId,
      targetSlotId: theirSlotId,
      status: SwapRequestStatus.PENDING
    }], { session });

    // Update both slots to SWAP_PENDING
    mySlot.status = EventStatus.SWAP_PENDING;
    theirSlot.status = EventStatus.SWAP_PENDING;

    await mySlot.save({ session });
    await theirSlot.save({ session });

    await session.commitTransaction();

    // Populate the swap request for response
    const populatedRequest = await SwapRequest.findById(swapRequest[0]._id)
      .populate('requesterId', 'name email')
      .populate('targetUserId', 'name email')
      .populate('requesterSlotId')
      .populate('targetSlotId');

    res.status(201).json(populatedRequest);
  } catch (error) {
    await session.abortTransaction();
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    res.status(500).json({ error: 'Failed to create swap request' });
  } finally {
    session.endSession();
  }
};

/**
 * POST /api/swap-response/:requestId
 * Responds to a swap request (accept or reject)
 * - If rejected: Sets SwapRequest to REJECTED, sets both slots back to SWAPPABLE
 * - If accepted: Sets SwapRequest to ACCEPTED, swaps the slot owners, sets both slots to BUSY
 */
export const respondToSwapRequest = async (req: AuthRequest, res: Response): Promise<void> => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { requestId } = req.params;
    const { accept } = swapResponseSchema.parse(req.body);

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      await session.abortTransaction();
      res.status(400).json({ error: 'Invalid request ID' });
      return;
    }

    // Find swap request
    const swapRequest = await SwapRequest.findById(requestId).session(session);
    if (!swapRequest) {
      await session.abortTransaction();
      res.status(404).json({ error: 'Swap request not found' });
      return;
    }

    // Verify the user is the target (recipient) of the swap request
    if (swapRequest.targetUserId.toString() !== req.userId) {
      await session.abortTransaction();
      res.status(403).json({ error: 'You are not authorized to respond to this request' });
      return;
    }

    // Verify the request is still pending
    if (swapRequest.status !== SwapRequestStatus.PENDING) {
      await session.abortTransaction();
      res.status(400).json({ error: 'This swap request has already been processed' });
      return;
    }

    // Find both slots
    const requesterSlot = await Event.findById(swapRequest.requesterSlotId).session(session);
    const targetSlot = await Event.findById(swapRequest.targetSlotId).session(session);

    if (!requesterSlot || !targetSlot) {
      await session.abortTransaction();
      res.status(404).json({ error: 'One or both slots no longer exist' });
      return;
    }

    if (accept) {
      // ACCEPT: Swap the datetime slots (not the events themselves)
      // Exchange start and end times between the two events
      const tempStartTime = requesterSlot.startTime;
      const tempEndTime = requesterSlot.endTime;
      
      requesterSlot.startTime = targetSlot.startTime;
      requesterSlot.endTime = targetSlot.endTime;
      
      targetSlot.startTime = tempStartTime;
      targetSlot.endTime = tempEndTime;

      // Keep both events SWAPPABLE so users can revert or make another swap
      requesterSlot.status = EventStatus.SWAPPABLE;
      targetSlot.status = EventStatus.SWAPPABLE;

      swapRequest.status = SwapRequestStatus.ACCEPTED;
    } else {
      // REJECT: Set both slots back to SWAPPABLE
      requesterSlot.status = EventStatus.SWAPPABLE;
      targetSlot.status = EventStatus.SWAPPABLE;

      swapRequest.status = SwapRequestStatus.REJECTED;
    }

    // Save all changes
    swapRequest.updatedAt = new Date();
    await swapRequest.save({ session });
    await requesterSlot.save({ session });
    await targetSlot.save({ session });

    await session.commitTransaction();

    // Populate the swap request for response
    const populatedRequest = await SwapRequest.findById(swapRequest._id)
      .populate('requesterId', 'name email')
      .populate('targetUserId', 'name email')
      .populate('requesterSlotId')
      .populate('targetSlotId');

    res.json(populatedRequest);
  } catch (error) {
    await session.abortTransaction();
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    res.status(500).json({ error: 'Failed to process swap response' });
  } finally {
    session.endSession();
  }
};

/**
 * GET /api/swap-requests
 * Returns both incoming and outgoing swap requests for the logged-in user
 */
export const getSwapRequests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Incoming: where user is the target
    const incoming = await SwapRequest.find({
      targetUserId: req.userId,
      status: SwapRequestStatus.PENDING
    })
      .populate('requesterId', 'name email')
      .populate('requesterSlotId')
      .populate('targetSlotId')
      .sort({ createdAt: -1 });

    // Outgoing: where user is the requester
    const outgoing = await SwapRequest.find({
      requesterId: req.userId,
      status: SwapRequestStatus.PENDING
    })
      .populate('targetUserId', 'name email')
      .populate('requesterSlotId')
      .populate('targetSlotId')
      .sort({ createdAt: -1 });

    res.json({ incoming, outgoing });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch swap requests' });
  }
};
