import express from 'express';
import { authMiddleware } from '../middleware/auth';
import { getEvents, createEvent, updateEvent, deleteEvent } from '../controllers/eventController';

const router = express.Router();

// All event routes require authentication
router.use(authMiddleware);

router.get('/', getEvents);
router.post('/', createEvent);
router.patch('/:id', updateEvent);
router.delete('/:id', deleteEvent);

export default router;
