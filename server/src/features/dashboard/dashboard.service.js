import { courseRepository } from '../courses/course.repository.js';
import { serializeListCourse } from '../courses/course.service.js';
import { enrollmentRepository } from '../enrollments/enrollment.repository.js';
import { orderRepository } from '../payments/order.repository.js';

export const dashboardService = {
  async studentDashboard(studentId) {
    const enrollments = await enrollmentRepository.findByStudent(studentId);

    const totalEnrolled = enrollments.length;
    const completed = enrollments.filter((e) => e.progressPercent >= 100).length;
    const inProgress = enrollments.filter((e) => e.progressPercent > 0 && e.progressPercent < 100).length;
    const notStarted = enrollments.filter((e) => e.progressPercent === 0).length;

    const continueLearning = enrollments
      .filter((e) => e.progressPercent < 100)
      .slice(0, 5)
      .map(serializeEnrollment);

    const recentlyViewed = enrollments.slice(0, 6).map(serializeEnrollment);

    return {
      stats: { totalEnrolled, completed, inProgress, notStarted },
      continueLearning,
      recentlyViewed,
      progressDistribution: {
        labels: ['Completed', 'In progress', 'Not started'],
        data: [completed, inProgress, notStarted],
      },
    };
  },

  async instructorDashboard(instructorId) {
    const courses = await courseRepository.listByInstructor(instructorId);
    const courseIds = courses.map((c) => c._id);

    const totalCourses = courses.length;
    const publishedCourses = courses.filter((c) => c.status === 'published').length;
    const totalEnrollments = courses.reduce((sum, c) => sum + (c.enrollmentCount || 0), 0);

    const revenueTotals = await orderRepository.revenueTotalsByCourses(courseIds);
    const estimatedRevenue = Math.max(0, revenueTotals.paid - revenueTotals.refunded);

    const perCourseRevenue = await orderRepository.revenueByCourses(courseIds);
    const revenueMap = new Map(perCourseRevenue.map((row) => [String(row._id), row.total]));
    const revenueByCourse = courses.slice(0, 8).map((course) => ({
      courseId: course._id.toString(),
      title: course.title,
      revenue: revenueMap.get(course._id.toString()) ?? 0,
    }));

    const enrollmentsByCourse = {
      labels: courses.slice(0, 8).map((c) => (c.title.length > 22 ? `${c.title.slice(0, 22)}...` : c.title)),
      data: courses.slice(0, 8).map((c) => c.enrollmentCount || 0),
    };

    const recentEnrollments = courseIds.length
      ? await enrollmentRepository.findByCourses(courseIds, 6)
      : [];

    return {
      stats: { totalCourses, publishedCourses, totalEnrollments, estimatedRevenue },
      enrollmentsByCourse,
      revenueByCourse,
      courses: courses.map(serializeListCourse),
      recentEnrollments: recentEnrollments.map((e) => ({
        id: e._id.toString(),
        student: e.student ? { id: String(e.student._id), name: e.student.name, avatar: e.student.avatar } : null,
        course: e.course ? { id: String(e.course._id), title: e.course.title, slug: e.course.slug } : null,
        enrolledAt: e.createdAt,
      })),
    };
  },
};

const serializeEnrollment = (enrollment) => ({
  id: enrollment._id.toString(),
  progressPercent: enrollment.progressPercent,
  lastAccessedAt: enrollment.lastAccessedAt,
  paymentStatus: enrollment.paymentStatus,
  paymentProvider: enrollment.paymentProvider,
  orderId: enrollment.orderId ? enrollment.orderId.toString() : null,
  course: enrollment.course
    ? {
        id: String(enrollment.course._id),
        title: enrollment.course.title,
        slug: enrollment.course.slug,
        thumbnail: enrollment.course.thumbnail,
        level: enrollment.course.level,
        totalLessons: enrollment.course.totalLessons,
        instructor: enrollment.course.instructor
          ? { id: String(enrollment.course.instructor._id), name: enrollment.course.instructor.name }
          : null,
      }
    : null,
});