import { AppError } from '../../utils/AppError.js';
import { getPagination, paginateResult } from '../../utils/pagination.js';
import { courseRepository } from '../courses/course.repository.js';
import { enrollmentRepository } from '../enrollments/enrollment.repository.js';
import { reviewRepository } from './review.repository.js';

export const reviewService = {
  async createOrUpdate(studentId, courseId, { rating, comment }) {
    const course = await courseRepository.findById(courseId);
    if (!course) throw new AppError('Course not found', 404);

    const enrolled = await enrollmentRepository.exists(studentId, courseId);
    if (!enrolled) {
      throw new AppError('Only enrolled students can review this course', 403);
    }

    const review = await reviewRepository.upsert(courseId, studentId, {
      rating: Number(rating),
      comment: String(comment || '').trim(),
    });
    await this.recalculateRating(courseId);
    return reviewRepository.serialize(
      await reviewRepository.findByCourseAndStudent(courseId, studentId)
    );
  },

  async myReview(studentId, courseId) {
    const review = await reviewRepository.findByCourseAndStudent(courseId, studentId);
    return review ? reviewRepository.serialize(review) : null;
  },

  async listByCourse(courseId, query) {
    const { page, limit, skip } = getPagination(query, { page: 1, limit: 10, maxLimit: 50 });
    const [items, total] = await Promise.all([
      reviewRepository.listByCourse(courseId, skip, limit),
      reviewRepository.countByCourse(courseId),
    ]);
    return paginateResult(items.map(reviewRepository.serialize), total, page, limit);
  },

  async recalculateRating(courseId) {
    const { avg, count } = await reviewRepository.aggregateRating(courseId);
    await courseRepository.updateAverageRating(courseId, avg, count);
  },
};
