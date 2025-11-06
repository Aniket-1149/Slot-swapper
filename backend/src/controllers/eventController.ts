import { Response } from 'express';
import { z } from 'zod';
import { Event, EventStatus } from '../models/Event';
import { AuthRequest } from '../middleware/auth';
import mongoose from 'mongoose';

const createEventSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  status: z.enum([EventStatus.BUSY, EventStatus.SWAPPABLE]).optional()
});

const updateEventSchema = z.object({
  title: z.string().min(1).optional(),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  status: z.enum([EventStatus.BUSY, EventStatus.SWAPPABLE, EventStatus.SWAP_PENDING]).optional()
});

export const getEvents = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const events = await Event.find({ userId: req.userId }).sort({ startTime: 1 });
    res.json(events);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch events' });
  }
};

export const createEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = createEventSchema.parse(req.body);

    // Validate end time is after start time
    if (new Date(data.endTime) <= new Date(data.startTime)) {
      res.status(400).json({ error: 'End time must be after start time' });
      return;
    }

    const event = await Event.create({
      ...data,
      startTime: new Date(data.startTime),
      endTime: new Date(data.endTime),
      userId: req.userId
    });

    res.status(201).json(event);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    res.status(500).json({ error: 'Failed to create event' });
  }
};

export const updateEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const data = updateEventSchema.parse(req.body);

    // Find event and verify ownership
    const event = await Event.findOne({ _id: id, userId: req.userId });
    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    // Prevent updating events that are in SWAP_PENDING status to anything other than back to SWAPPABLE
    if (event.status === EventStatus.SWAP_PENDING && data.status && data.status !== EventStatus.SWAPPABLE) {
      res.status(400).json({ error: 'Cannot modify event with pending swap request' });
      return;
    }

    // Update fields
    if (data.title) event.title = data.title;
    if (data.startTime) event.startTime = new Date(data.startTime);
    if (data.endTime) event.endTime = new Date(data.endTime);
    if (data.status) event.status = data.status;

    // Validate end time is after start time
    if (event.endTime <= event.startTime) {
      res.status(400).json({ error: 'End time must be after start time' });
      return;
    }

    await event.save();
    res.json(event);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    res.status(500).json({ error: 'Failed to update event' });
  }
};

export const deleteEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const event = await Event.findOne({ _id: id, userId: req.userId });
    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    // Prevent deleting events with pending swaps
    if (event.status === EventStatus.SWAP_PENDING) {
      res.status(400).json({ error: 'Cannot delete event with pending swap request' });
      return;
    }

    await Event.deleteOne({ _id: id });
    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete event' });
  }
};
