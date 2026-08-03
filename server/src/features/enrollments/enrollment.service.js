import { AppError } from '../../utils/AppError.js';
import { courseRepository } from '../courses/course.repository.js';
import { enrollmentRepository } from './enrollment.repository.js';

export const enrollmentService = {
  async enroll(studentId, courseId) {
    const course = await courseRepository.findById(courseId);
    if (!course) throw new AppError('Course not found', 404);
    if (course.status !== 'published' || !course.isApproved) {
      throw new AppError('This course is not available for enrollment', 400);
    }

    const existing = await enrollmentRepository.findByStudentAndCourse(studentId, courseId);
    if (existing) {
      return enrollmentRepository.serialize(existing);
    }

    if (!course.isFree) {
      throw new AppError(
        'This course requires payment. Secure payments arrive in Phase 4.',
        402
      );
    }

    const enrollment = await enrollmentRepository.create({
      student: studentId,
      course: courseId,
      paymentStatus: 'free',
    });
    await courseRepository.incrementEnrollment(courseId);
    return enrollmentRepository.serialize(enrollment);
  },

  async enrollPaid(studentId, courseId, { orderId, provider = 'stripe' } = {}) {
    const existing = await enrollmentRepository.findByStudentAndCourse(studentId, courseId);
    if (existing) {
      return enrollmentRepository.serialize(existing);
    }

    const enrollment = await enrollmentRepository.create({
      student: studentId,
      course: courseId,
      paymentStatus: 'paid',
      paymentProvider: provider,
      orderId: orderId ?? null,
    });
    await courseRepository.incrementEnrollment(courseId);
    return enrollmentRepository.serialize(enrollment);
  },

  async myEnrollments(studentId) {
    const enrollments = await enrollmentRepository.findByStudent(studentId);
    return enrollments.map((enrollment) => ({
      id: enrollment._id.toString(),
      progressPercent: enrollment.progressPercent,
      completedLessons: (enrollment.completedLessons || []).map((id) => id.toString()),
      lastLessonId: enrollment.lastLessonId ? enrollment.lastLessonId.toString() : null,
      lastAccessedAt: enrollment.lastAccessedAt,
      course: enrollment.course
        ? {
            id: String(enrollment.course._id),
            title: enrollment.course.title,
            slug: enrollment.course.slug,
            thumbnail: enrollment.course.thumbnail,
            level: enrollment.course.level,
            language: enrollment.course.language,
            price: enrollment.course.price,
            isFree: enrollment.course.isFree,
            averageRating: enrollment.course.averageRating,
            enrollmentCount: enrollment.course.enrollmentCount,
            totalLessons: enrollment.course.totalLessons,
            totalDuration: enrollment.course.totalDuration,
            instructor: enrollment.course.instructor
              ? { id: String(enrollment.course.instructor._id), name: enrollment.course.instructor.name, avatar: enrollment.course.instructor.avatar }
              : null,
          }
        : null,
    }));
  },

  async myEnrollment(studentId, courseId) {
    const enrollment = await enrollmentRepository.findByCourseAndStudent(courseId, studentId);
    if (!enrollment) {
      throw new AppError('You are not enrolled in this course', 404);
    }
    return enrollmentRepository.serialize(enrollment);
  },

  async updateProgress(studentId, courseId, lessonId) {
    const enrollment = await enrollmentRepository.findByStudentAndCourse(studentId, courseId);
    if (!enrollment) {
      throw new AppError('You are not enrolled in this course', 404);
    }

    const course = await courseRepository.findById(courseId);
    if (!course) throw new AppError('Course not found', 404);

    const lessonExists = (course.modules || []).some((m) =>
      (m.lessons || []).some((l) => l._id.toString() === lessonId)
    );
    if (!lessonExists) {
      throw new AppError('Lesson not found in this course', 400);
    }

    if (!enrollment.completedLessons.some((id) => id.toString() === lessonId)) {
      enrollment.completedLessons.push(lessonId);
      enrollment.progressPercent =
        course.totalLessons > 0
          ? Math.min(100, Math.round((enrollment.completedLessons.length / course.totalLessons) * 100))
          : 0;
    }
    enrollment.lastLessonId = lessonId;
    enrollment.lastAccessedAt = new Date();
    await enrollment.save();
    return enrollmentRepository.serialize(enrollment);
  },
};
