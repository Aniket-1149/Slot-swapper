import express from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  getSwappableSlots,
  createSwapRequest,
  respondToSwapRequest,
  getSwapRequests
} from '../controllers/swapController';

const router = express.Router();

// All swap routes require authentication
router.use(authMiddleware);

router.get('/swappable-slots', getSwappableSlots);
router.post('/swap-request', createSwapRequest);
router.post('/swap-response/:requestId', respondToSwapRequest);
router.get('/swap-requests', getSwapRequests);

export default router;
