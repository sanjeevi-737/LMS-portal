import Enrollment from './enrollment.model.js';

export const enrollmentRepository = {
  async create(data) {
    return Enrollment.create(data);
  },

  async findByStudentAndCourse(studentId, courseId) {
    return Enrollment.findOne({ student: studentId, course: courseId });
  },

  async exists(studentId, courseId) {
    return Enrollment.exists({ student: studentId, course: courseId });
  },

  async findByStudent(studentId) {
    return Enrollment.find({ student: studentId })
      .sort({ lastAccessedAt: -1 })
      .populate('course', 'title slug thumbnail level language price isFree averageRating enrollmentCount totalLessons totalDuration')
      .populate({ path: 'course', populate: { path: 'instructor', select: 'name avatar' } })
      .populate('course.category', 'name slug');
  },

  async findByCourseAndStudent(courseId, studentId) {
    return Enrollment.findOne({ course: courseId, student: studentId });
  },

  async findByCourse(courseId) {
    return Enrollment.find({ course: courseId }).populate('student', 'name avatar');
  },

  async findByCourses(courseIds, limit = 10) {
    return Enrollment.find({ course: { $in: courseIds } })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('student', 'name avatar')
      .populate('course', 'title slug');
  },

  async removeLessons(courseId, lessonIds) {
    return Enrollment.updateMany(
      { course: courseId },
      { $pull: { completedLessons: { $in: lessonIds } } }
    );
  },

  async countAll() {
    return Enrollment.countDocuments({});
  },

  async recomputeProgress(courseId, totalLessons) {
    const enrollments = await Enrollment.find({ course: courseId });
    if (!enrollments.length) return;
    for (const enrollment of enrollments) {
      enrollment.progressPercent =
        totalLessons > 0
          ? Math.min(100, Math.round((enrollment.completedLessons.length / totalLessons) * 100))
          : 0;
    }
    await Enrollment.bulkSave(enrollments);
  },

  serialize(enrollment) {
    return {
      id: enrollment._id.toString(),
      course: enrollment.course
        ? String(enrollment.course._id ?? enrollment.course)
        : null,
      progressPercent: enrollment.progressPercent,
      completedLessons: (enrollment.completedLessons || []).map((id) => id.toString()),
      lastLessonId: enrollment.lastLessonId ? enrollment.lastLessonId.toString() : null,
      lastAccessedAt: enrollment.lastAccessedAt,
      enrolledAt: enrollment.createdAt,
      paymentStatus: enrollment.paymentStatus,
      paymentProvider: enrollment.paymentProvider,
      orderId: enrollment.orderId ? enrollment.orderId.toString() : null,
    };
  },
};
