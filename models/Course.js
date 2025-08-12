// models/Course.js
import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  image: { fileName: String, s3Key: String },
  materials: [{ fileName: String, s3Key: String }],
  streamId: { type: String },
});
export default mongoose.model('Course', courseSchema);