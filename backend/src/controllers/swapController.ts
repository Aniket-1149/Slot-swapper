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

    
    if (!mongoose.Types.ObjectId.isValid(mySlotId) || !mongoose.Types.ObjectId.isValid(theirSlotId)) {
      await session.abortTransaction();
      res.status(400).json({ error: 'Invalid slot IDs' });
      return;
    }

   
    const mySlot = await Event.findOne({ _id: mySlotId, userId: req.userId }).session(session);
    const theirSlot = await Event.findById(theirSlotId).session(session);

    if (!mySlot || !theirSlot) {
      await session.abortTransaction();
      res.status(404).json({ error: 'One or both slots not found' });
      return;
    }

    
    if (mySlot.userId.toString() !== req.userId) {
      await session.abortTransaction();
      res.status(403).json({ error: 'You do not own the offered slot' });
      return;
    }

    
    if (mySlot.status !== EventStatus.SWAPPABLE || theirSlot.status !== EventStatus.SWAPPABLE) {
      await session.abortTransaction();
      res.status(400).json({ error: 'Both slots must be swappable' });
      return;
    }

    
    if (mySlot.userId.toString() === theirSlot.userId.toString()) {
      await session.abortTransaction();
      res.status(400).json({ error: 'Cannot swap with yourself' });
      return;
    }

    
    const swapRequest = await SwapRequest.create([{
      requesterId: req.userId,
      requesterSlotId: mySlotId,
      targetUserId: theirSlot.userId,
      targetSlotId: theirSlotId,
      status: SwapRequestStatus.PENDING
    }], { session });

    
    mySlot.status = EventStatus.SWAP_PENDING;
    theirSlot.status = EventStatus.SWAP_PENDING;

    await mySlot.save({ session });
    await theirSlot.save({ session });

    await session.commitTransaction();

    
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

    
    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      await session.abortTransaction();
      res.status(400).json({ error: 'Invalid request ID' });
      return;
    }

    
    const swapRequest = await SwapRequest.findById(requestId).session(session);
    if (!swapRequest) {
      await session.abortTransaction();
      res.status(404).json({ error: 'Swap request not found' });
      return;
    }

    
    if (swapRequest.targetUserId.toString() !== req.userId) {
      await session.abortTransaction();
      res.status(403).json({ error: 'You are not authorized to respond to this request' });
      return;
    }

    
    if (swapRequest.status !== SwapRequestStatus.PENDING) {
      await session.abortTransaction();
      res.status(400).json({ error: 'This swap request has already been processed' });
      return;
    }

    
    const requesterSlot = await Event.findById(swapRequest.requesterSlotId).session(session);
    const targetSlot = await Event.findById(swapRequest.targetSlotId).session(session);

    if (!requesterSlot || !targetSlot) {
      await session.abortTransaction();
      res.status(404).json({ error: 'One or both slots no longer exist' });
      return;
    }

    if (accept) {
     
      const tempStartTime = requesterSlot.startTime;
      const tempEndTime = requesterSlot.endTime;
      
      requesterSlot.startTime = targetSlot.startTime;
      requesterSlot.endTime = targetSlot.endTime;
      
      targetSlot.startTime = tempStartTime;
      targetSlot.endTime = tempEndTime;

     
      requesterSlot.status = EventStatus.SWAPPABLE;
      targetSlot.status = EventStatus.SWAPPABLE;

      swapRequest.status = SwapRequestStatus.ACCEPTED;
    } else {
      
      requesterSlot.status = EventStatus.SWAPPABLE;
      targetSlot.status = EventStatus.SWAPPABLE;

      swapRequest.status = SwapRequestStatus.REJECTED;
    }

    
    swapRequest.updatedAt = new Date();
    await swapRequest.save({ session });
    await requesterSlot.save({ session });
    await targetSlot.save({ session });

    await session.commitTransaction();

    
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
   
    const incoming = await SwapRequest.find({
      targetUserId: req.userId,
      status: SwapRequestStatus.PENDING
    })
      .populate('requesterId', 'name email')
      .populate('requesterSlotId')
      .populate('targetSlotId')
      .sort({ createdAt: -1 });

   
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
