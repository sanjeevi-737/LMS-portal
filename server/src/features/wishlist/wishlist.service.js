import { AppError } from '../../utils/AppError.js';
import { courseRepository } from '../courses/course.repository.js';
import { wishlistRepository } from './wishlist.repository.js';

const serializeCourse = (course) => ({
  id: String(course._id),
  title: course.title,
  slug: course.slug,
  thumbnail: course.thumbnail,
  shortDescription: course.shortDescription,
  price: course.price,
  isFree: course.isFree,
  level: course.level,
  language: course.language,
  averageRating: course.averageRating,
  ratingCount: course.ratingCount,
  enrollmentCount: course.enrollmentCount,
  totalLessons: course.totalLessons,
  totalDuration: course.totalDuration,
  instructor: course.instructor
    ? { id: String(course.instructor._id), name: course.instructor.name, avatar: course.instructor.avatar }
    : null,
});

export const wishlistService = {
  async add(userId, courseId) {
    const course = await courseRepository.findById(courseId);
    if (!course) throw new AppError('Course not found', 404);
    await wishlistRepository.add(userId, courseId);
    return { courseId, added: true };
  },

  async remove(userId, courseId) {
    await wishlistRepository.remove(userId, courseId);
    return { courseId, removed: true };
  },

  async list(userId) {
    const items = await wishlistRepository.findByUser(userId);
    return items.map((item) => ({
      id: item._id.toString(),
      addedAt: item.createdAt,
      course: item.course ? serializeCourse(item.course) : null,
    }));
  },

  async isWishlisted(userId, courseId) {
    return wishlistRepository.isWishlisted(userId, courseId);
  },
};
