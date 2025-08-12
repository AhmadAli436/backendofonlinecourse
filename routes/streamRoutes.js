import express from 'express';
import { protect, instructorOnly } from '../middleware/authMiddleware.js';
import { createLiveStream, getStreamUrl } from '../controllers/streamController.js';

const router = express.Router();

router.post('/create', protect, instructorOnly, createLiveStream);
router.get('/:courseId/url', protect, getStreamUrl);

export default router;