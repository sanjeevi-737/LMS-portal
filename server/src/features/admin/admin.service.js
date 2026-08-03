import { AppError } from '../../utils/AppError.js';
import { getPagination, paginateResult } from '../../utils/pagination.js';
import { toCSV } from '../../utils/csv.js';
import { logger } from '../../utils/logger.js';
import { sendCourseStatusEmail } from '../../utils/email.js';
import User from '../../models/user.model.js';
import { courseRepository } from '../courses/course.repository.js';
import { serializeListCourse } from '../courses/course.service.js';
import { enrollmentRepository } from '../enrollments/enrollment.repository.js';
import { orderRepository } from '../payments/order.repository.js';
import { notificationService } from '../notifications/notification.service.js';
import { adminRepository } from './admin.repository.js';
import { auditLogRepository } from './audit-log.repository.js';
import { auditLog } from './audit-log.service.js';

const COURSE_SORT = { createdAt: -1 };
const USER_SORT = { createdAt: -1 };

const parseBoolean = (value) => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
};

const serializeUser = (user) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
  isVerified: user.isVerified,
  isInstructorApproved: user.isInstructorApproved,
  isActive: user.isActive,
  twoFactorEnabled: user.twoFactorEnabled,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const buildRevenueByDay = (rows) => {
  const revenueMap = new Map(rows.map((row) => [row._id, row.revenue]));
  const labels = [];
  const data = [];
  const today = new Date();
  for (let i = 29; i >= 0; i -= 1) {
    const day = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
    const label = day.toISOString().slice(0, 10);
    labels.push(label);
    data.push(Math.round((revenueMap.get(label) ?? 0) * 100) / 100);
  }
  return { labels, data };
};

const notifyInstructor = async (instructor, course, nextApproved) => {
  try {
    if (nextApproved) {
      await notificationService.create(instructor._id, {
        type: 'course_approved',
        title: 'Course approved',
        message: `Your course "${course.title}" has been approved and is now live.`,
        link: `/instructor/courses/${course._id}`,
      });
    } else {
      await notificationService.create(instructor._id, {
        type: 'course_rejected',
        title: 'Course not approved',
        message: course.adminNote
          ? `Your course "${course.title}" was not approved. Reason: ${course.adminNote}`
          : `Your course "${course.title}" was not approved.`,
        link: `/instructor/courses/${course._id}`,
      });
    }
    await sendCourseStatusEmail(instructor, course, {
      status: nextApproved ? 'approved' : 'rejected',
      note: course.adminNote,
    });
  } catch (err) {
    logger.warn(`Failed to notify instructor ${instructor.email}: ${err.message}`);
  }
};

export const adminService = {
  async listCourses(query) {
    const { page, limit, skip } = getPagination(query, { page: 1, limit: 20, maxLimit: 100 });
    const filter = {};
    if (query.status) filter.status = query.status;
    const approved = parseBoolean(query.isApproved);
    if (approved !== undefined) filter.isApproved = approved;
    if (query.q) {
      const term = String(query.q).trim();
      if (term) filter.title = { $regex: term, $options: 'i' };
    }
    const [items, total] = await Promise.all([
      courseRepository.listFiltered(filter, COURSE_SORT, skip, limit),
      courseRepository.countAll(filter),
    ]);
    const { data, pagination } = paginateResult(items.map(serializeListCourse), total, page, limit);
    return { courses: data, pagination };
  },

  async setApproval(adminId, courseId, { approved, note }) {
    const course = await adminRepository.findCourseById(courseId);
    if (!course) throw new AppError('Course not found', 404);
    const nextApproved = Boolean(approved);
    const stateChanged = course.isApproved !== nextApproved;
    course.isApproved = nextApproved;
    course.adminNote = note && String(note).trim() ? String(note).trim() : null;
    if (!nextApproved) course.isFeatured = false;
    await course.save();

    if (stateChanged) {
      await auditLog(adminId, nextApproved ? 'course.approved' : 'course.rejected', {
        targetType: 'Course',
        targetId: course._id.toString(),
        details: course.adminNote ? { note: course.adminNote } : null,
      });
      const instructor = await User.findById(course.instructor);
      if (instructor) {
        await notifyInstructor(instructor, course, nextApproved);
      }
    }

    return serializeListCourse(await courseRepository.findByIdDetailed(course._id));
  },

  async setFeatured(adminId, courseId, { featured }) {
    const course = await adminRepository.findCourseById(courseId);
    if (!course) throw new AppError('Course not found', 404);
    if (featured && (course.status !== 'published' || !course.isApproved)) {
      throw new AppError('Only published and approved courses can be featured', 400);
    }
    course.isFeatured = Boolean(featured);
    await course.save();
    await auditLog(adminId, featured ? 'course.featured' : 'course.unfeatured', {
      targetType: 'Course',
      targetId: course._id.toString(),
    });
    return serializeListCourse(await courseRepository.findByIdDetailed(course._id));
  },

  async listUsers(query) {
    const { page, limit, skip } = getPagination(query, { page: 1, limit: 20, maxLimit: 100 });
    const filter = {};
    if (query.role) filter.role = query.role;
    const active = parseBoolean(query.isActive);
    if (active !== undefined) filter.isActive = active;
    const instructorApproved = parseBoolean(query.isInstructorApproved);
    if (instructorApproved !== undefined) filter.isInstructorApproved = instructorApproved;
    if (query.q) {
      const term = String(query.q).trim();
      if (term) {
        filter.$or = [
          { name: { $regex: term, $options: 'i' } },
          { email: { $regex: term, $options: 'i' } },
        ];
      }
    }
    const [items, total] = await Promise.all([
      adminRepository.listUsers(filter, USER_SORT, skip, limit),
      adminRepository.countUsers(filter),
    ]);
    const { data, pagination } = paginateResult(items.map(serializeUser), total, page, limit);
    return { users: data, pagination };
  },

  async updateUser(adminId, userId, payload) {
    const target = await adminRepository.findUserById(userId);
    if (!target) throw new AppError('User not found', 404);
    const isSelf = String(target._id) === String(adminId);
    if (isSelf) {
      if (payload.role !== undefined && payload.role !== target.role) {
        throw new AppError('You cannot change your own role', 400);
      }
      if (payload.isActive === false) {
        throw new AppError('You cannot deactivate your own account', 400);
      }
    }
    const data = {};
    const details = {};
    if (payload.role !== undefined) {
      data.role = payload.role;
      details.role = payload.role;
    }
    if (payload.isActive !== undefined) {
      data.isActive = payload.isActive;
      details.isActive = payload.isActive;
    }
    if (payload.isInstructorApproved !== undefined) {
      data.isInstructorApproved = payload.isInstructorApproved;
      details.isInstructorApproved = payload.isInstructorApproved;
    }
    if (!Object.keys(data).length) throw new AppError('Nothing to update', 400);
    const updated = await adminRepository.updateUser(userId, data);
    await auditLog(adminId, 'user.updated', { targetType: 'User', targetId: userId, details });
    return serializeUser(updated);
  },

  async listAuditLogs(query) {
    const { page, limit, skip } = getPagination(query, { page: 1, limit: 20, maxLimit: 100 });
    const filter = {};
    if (query.admin) filter.admin = query.admin;
    if (query.action) filter.action = query.action;
    if (query.targetType) filter.targetType = query.targetType;
    const [items, total] = await Promise.all([
      auditLogRepository.list(filter, { createdAt: -1 }, skip, limit),
      auditLogRepository.count(filter),
    ]);
    const { data, pagination } = paginateResult(items.map(auditLogRepository.serialize), total, page, limit);
    return { logs: data, pagination };
  },

  async getDashboard() {
    const [
      totalUsers,
      totalInstructors,
      totalCourses,
      publishedCourses,
      pendingApprovals,
      totalEnrollments,
      revenueTotals,
      ordersCount,
      roleCounts,
      recentUsers,
      pendingCourses,
      revenueByDayRows,
      topCourseRows,
    ] = await Promise.all([
      adminRepository.countUsers({}),
      adminRepository.countUsers({ role: 'instructor' }),
      adminRepository.countCourses({}),
      adminRepository.countCourses({ status: 'published' }),
      adminRepository.countCourses({ status: 'published', isApproved: false }),
      enrollmentRepository.countAll(),
      orderRepository.revenueTotals(),
      orderRepository.countByStatus('paid'),
      adminRepository.countUsersByRole(),
      adminRepository.recentUsers(6),
      courseRepository.listFiltered({ status: 'published', isApproved: false }, COURSE_SORT, 0, 5),
      adminRepository.revenueByDay(30),
      adminRepository.topCourses(5),
    ]);

    return {
      stats: {
        totalUsers,
        totalInstructors,
        totalCourses,
        publishedCourses,
        pendingApprovals,
        totalEnrollments,
        totalRevenue: Math.max(0, revenueTotals.paid - revenueTotals.refunded),
        ordersCount,
      },
      usersByRole: {
        labels: roleCounts.map((role) => role._id),
        data: roleCounts.map((role) => role.count),
      },
      revenueByDay: buildRevenueByDay(revenueByDayRows),
      topCourses: topCourseRows.map((row) => ({
        id: String(row._id ?? row.course?._id ?? ''),
        title: row.course?.title ?? 'Deleted course',
        slug: row.course?.slug ?? '',
        revenue: Math.round((row.revenue ?? 0) * 100) / 100,
        enrollments: row.course?.enrollmentCount ?? 0,
      })),
      recentUsers: recentUsers.map(serializeUser),
      pendingCourses: pendingCourses.map(serializeListCourse),
    };
  },

  async exportCoursesCSV() {
    const courses = await adminRepository.listAllCoursesForExport();
    const rows = courses.map((course) => ({
      id: String(course._id),
      title: course.title,
      slug: course.slug,
      status: course.status,
      isApproved: course.isApproved,
      instructorEmail: course.instructor?.email ?? '',
      instructorName: course.instructor?.name ?? '',
      category: course.category?.name ?? '',
      price: course.price,
      isFree: course.isFree,
      enrollmentCount: course.enrollmentCount,
      averageRating: course.averageRating,
      ratingCount: course.ratingCount,
      createdAt: course.createdAt ? course.createdAt.toISOString() : '',
    }));
    return toCSV(rows);
  },

  async exportUsersCSV() {
    const users = await adminRepository.listAllUsers();
    const rows = users.map((user) => ({
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      isActive: user.isActive,
      isInstructorApproved: user.isInstructorApproved,
      createdAt: user.createdAt ? user.createdAt.toISOString() : '',
    }));
    return toCSV(rows);
  },
};
