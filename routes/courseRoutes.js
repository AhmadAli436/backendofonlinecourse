import express from 'express';
import { protect, instructorOnly } from '../middleware/authMiddleware.js';
import { createCourse, uploadMaterial, getCourses, getCourse, getMaterialUrl, getMyCourses, getEnrolledCourses } from '../controllers/courseController.js';
import multer from 'multer';
import multerS3 from 'multer-s3';
import { S3Client } from '@aws-sdk/client-s3';
import dotenv from 'dotenv';

dotenv.config();

const s3 = new S3Client({ region: process.env.AWS_REGION });

const upload = multer({
  storage: multerS3({
    s3,
    bucket: process.env.AWS_S3_BUCKET,
    key: (req, file, cb) => {
      cb(null, `courses/${req.params.courseId}/${Date.now()}-${file.originalname}`);
    },
  }),
});

const router = express.Router();

router.post('/', protect, instructorOnly, upload.single('image'), createCourse);
router.post('/:courseId/upload', protect, instructorOnly, upload.array('files', 10), uploadMaterial);
router.get('/', protect, getCourses);
router.get('/my', protect, instructorOnly, getMyCourses);
router.get('/enrolled', protect, getEnrolledCourses);
router.get('/:courseId', protect, getCourse);
router.get('/:courseId/material/:materialId/url', protect, getMaterialUrl);

export default router;