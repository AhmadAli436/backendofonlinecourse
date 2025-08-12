import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import dotenv from 'dotenv';

dotenv.config();

const s3 = new S3Client({ region: process.env.AWS_REGION });

const createCourse = async (req, res) => {
  const { title, description, price } = req.body;
  try {
    const courseData = {
      title,
      description,
      price,
      instructor: req.user.id,
    };

    if (req.file) {
      courseData.image = {
        fileName: req.file.originalname,
        s3Key: req.file.key,
      };
    }

    const course = await Course.create(courseData);
    res.status(201).json(course);
  } catch (err) {
    console.error(err);
    res.status(400).json({ msg: err.message });
  }
};

const uploadMaterial = async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course || course.instructor.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Unauthorized' });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ msg: 'No files uploaded' });
    }

    const newMaterials = req.files.map(file => ({
      fileName: file.originalname,
      s3Key: file.key
    }));
    course.materials.push(...newMaterials);
    await course.save();

    // Return updated materials with pre-signed URLs
    const materialsWithUrls = await Promise.all(
      newMaterials.map(async (material) => {
        const expiry = parseInt(process.env.PRESIGNED_URL_EXPIRY) || 3600;
        const url = await getSignedUrl(
          s3,
          new GetObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET,
            Key: material.s3Key,
          }),
          { expiresIn: expiry }
        );
        return { ...material, url };
      })
    );

    res.json({ msg: 'Files uploaded', materials: materialsWithUrls });
  } catch (err) {
    console.error('Error uploading materials:', err);
    res.status(500).json({ msg: err.message });
  }
};

const getCourses = async (req, res) => {
  try {
    const courses = await Course.find().populate('instructor', 'name');
    const coursesWithImageUrls = await Promise.all(
      courses.map(async (course) => {
        let imageUrl = null;
        if (course.image?.s3Key) {
          const expiry = parseInt(process.env.PRESIGNED_URL_EXPIRY) || 3600;
          imageUrl = await getSignedUrl(
            s3,
            new GetObjectCommand({
              Bucket: process.env.AWS_S3_BUCKET,
              Key: course.image.s3Key,
            }),
            { expiresIn: expiry }
          );
        }
        const isEnrolled = req.user ? await Enrollment.exists({ student: req.user.id, course: course._id, status: 'paid' }) : false;
        return { ...course.toJSON(), imageUrl, isEnrolled };
      })
    );
    res.json(coursesWithImageUrls);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

const getCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId).populate('instructor', 'name');
    if (!course) return res.status(404).json({ msg: 'Course not found' });

    let isEnrolled = false;
    if (req.user) {
      const enrollment = await Enrollment.findOne({ student: req.user.id, course: course._id, status: 'paid' });
      isEnrolled = !!enrollment;
    }

    let imageUrl = null;
    if (course.image?.s3Key) {
      const expiry = parseInt(process.env.PRESIGNED_URL_EXPIRY) || 3600;
      imageUrl = await getSignedUrl(
        s3,
        new GetObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: course.image.s3Key,
        }),
        { expiresIn: expiry }
      );
    }

    const materials = isEnrolled ? await Promise.all(
      course.materials.map(async (material) => {
        const expiry = parseInt(process.env.PRESIGNED_URL_EXPIRY) || 3600;
        const url = await getSignedUrl(
          s3,
          new GetObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET,
            Key: material.s3Key,
          }),
          { expiresIn: expiry }
        );
        return { ...material.toJSON(), url };
      })
    ) : [];

    res.json({ ...course.toJSON(), imageUrl, isEnrolled, materials });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

const getMaterialUrl = async (req, res) => {
  const { courseId, materialId } = req.params;
  try {
    const enrollment = await Enrollment.findOne({ student: req.user.id, course: courseId, status: 'paid' });
    if (!enrollment) return res.status(403).json({ msg: 'Not enrolled or payment not confirmed' });

    const course = await Course.findById(courseId);
    const material = course.materials.find(m => m._id.toString() === materialId);
    if (!material) return res.status(404).json({ msg: 'Material not found' });

    const expiry = parseInt(process.env.PRESIGNED_URL_EXPIRY) || 3600;
    const url = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: material.s3Key,
      }),
      { expiresIn: expiry }
    );
    res.json({ url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

const getMyCourses = async (req, res) => {
  try {
    const courses = await Course.find({ instructor: req.user.id });

    const coursesWithStats = await Promise.all(
      courses.map(async (course) => {
        const enrollmentCount = await Enrollment.countDocuments({ course: course._id, status: 'paid' });

        let imageUrl = null;
        if (course.image && course.image.s3Key) {
          const expiry = parseInt(process.env.PRESIGNED_URL_EXPIRY) || 3600;
          try {
            imageUrl = await getSignedUrl(
              s3,
              new GetObjectCommand({
                Bucket: process.env.AWS_S3_BUCKET,
                Key: course.image.s3Key,
              }),
              { expiresIn: expiry }
            );
          } catch (err) {
            console.error(`Failed to generate image URL for course ${course._id}`, err);
          }
        }

        const materialsWithUrls = await Promise.all(
          (course.materials || []).map(async (material) => {
            if (!material.s3Key) {
              console.warn(`Material missing s3Key for course ${course._id}`, material);
              return { ...material.toJSON(), url: null };
            }
            try {
              const expiry = parseInt(process.env.PRESIGNED_URL_EXPIRY) || 3600;
              const url = await getSignedUrl(
                s3,
                new GetObjectCommand({
                  Bucket: process.env.AWS_S3_BUCKET,
                  Key: material.s3Key,
                }),
                { expiresIn: expiry }
              );
              return { ...material.toJSON(), url };
            } catch (error) {
              console.error("Error generating URL for material:", material._id, error);
              return { ...material.toJSON(), url: null };
            }
          })
        );

        return {
          ...course.toJSON(),
          students: enrollmentCount,
          revenue: enrollmentCount * course.price,
          imageUrl,
          materials: materialsWithUrls,
        };
      })
    );

    console.log("Final courses with URLs:", coursesWithStats);

    res.json(coursesWithStats);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

const getEnrolledCourses = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ student: req.user.id, status: 'paid' }).populate({
      path: 'course',
      populate: { path: 'instructor', select: 'name' }
    });
    const courses = await Promise.all(
      enrollments.map(async (enrollment) => {
        const course = enrollment.course.toJSON();
        let imageUrl = null;
        if (course.image?.s3Key) {
          const expiry = parseInt(process.env.PRESIGNED_URL_EXPIRY) || 3600;
          imageUrl = await getSignedUrl(
            s3,
            new GetObjectCommand({
              Bucket: process.env.AWS_S3_BUCKET,
              Key: course.image.s3Key,
            }),
            { expiresIn: expiry }
          );
        }
        return { ...course, imageUrl, progress: 0 }; // Add progress field if needed
      })
    );
    res.json(courses);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

export {
  createCourse,
  uploadMaterial,
  getCourses,
  getCourse,
  getMaterialUrl,
  getMyCourses,
  getEnrolledCourses
};