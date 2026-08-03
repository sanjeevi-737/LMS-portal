import mongoose from 'mongoose';
import Review from './review.model.js';

export const reviewRepository = {
  async findByCourseAndStudent(courseId, studentId) {
    return Review.findOne({ course: courseId, student: studentId });
  },

  async upsert(courseId, studentId, { rating, comment }) {
    const review = await Review.findOneAndUpdate(
      { course: courseId, student: studentId },
      { $set: { rating, comment } },
      { new: true, upsert: true, runValidators: true }
    );
    return review;
  },

  async listByCourse(courseId, skip, limit) {
    return Review.find({ course: courseId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('student', 'name avatar')
      .lean();
  },

  async countByCourse(courseId) {
    return Review.countDocuments({ course: courseId });
  },

  async aggregateRating(courseId) {
    const [result] = await Review.aggregate([
      { $match: { course: new mongoose.Types.ObjectId(String(courseId)) } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    return result ?? { avg: 0, count: 0 };
  },

  serialize(review) {
    return {
      id: review._id.toString(),
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      student: review.student
        ? {
            id: String(review.student._id ?? review.student),
            name: review.student.name,
            avatar: review.student.avatar,
          }
        : null,
    };
  },
};
