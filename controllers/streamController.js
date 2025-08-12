import mongoose from 'mongoose';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';

const createLiveStream = async (req, res) => {
  const { courseId, streamId } = req.body;

  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    return res.status(400).json({ msg: 'Invalid course ID' });
  }

  try {
    const course = await Course.findById(courseId);
    if (!course || course.instructor.toString() !== req.user.id) {
      return res.status(403).json({ msg: 'Unauthorized' });
    }

    course.streamId = streamId; // Store the provided streamId
    await course.save();

    res.json({ streamId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};
const getStreamUrl = async (req, res) => {
  const { courseId } = req.params;
  try {
    const enrollment = await Enrollment.findOne({ student: req.user.id, course: courseId, status: 'paid' });
    if (!enrollment) return res.status(403).json({ msg: 'Not enrolled or payment not confirmed' });

    const course = await Course.findById(courseId);
    if (!course.streamId) return res.status(404).json({ msg: 'No active stream for this course' });

    res.json({ streamId: course.streamId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: err.message });
  }
};

export { createLiveStream, getStreamUrl };