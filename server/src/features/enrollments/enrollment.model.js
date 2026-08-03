import mongoose from 'mongoose';

const enrollmentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    progressPercent: { type: Number, default: 0, min: 0, max: 100 },
    completedLessons: { type: [{ type: mongoose.Schema.Types.ObjectId }], default: [] },
    lastLessonId: { type: mongoose.Schema.Types.ObjectId, default: null },
    lastAccessedAt: { type: Date, default: Date.now },
    paymentStatus: { type: String, enum: ['free', 'paid'], default: 'free' },
    paymentProvider: { type: String, default: null },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
  },
  { timestamps: true }
);

enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });

const Enrollment = mongoose.model('Enrollment', enrollmentSchema);
export default Enrollment;
