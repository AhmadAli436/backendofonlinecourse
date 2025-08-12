import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { createPaymentSession, webhook } from '../controllers/PaymentController.js';

const router = express.Router();

router.post('/create-session', protect, createPaymentSession);
router.post('/webhook', express.raw({ type: 'application/json' }), webhook);

export default router;