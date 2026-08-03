import type { Role } from './index';
import type { CourseListItem, Pagination } from './course';

export interface AdminCourse extends CourseListItem {
  isFeatured: boolean;
  adminNote: string | null;
}

export interface AdminCourseFilters {
  q?: string;
  status?: CourseListItem['status'] | '';
  isApproved?: string;
  page?: number;
  limit?: number;
}

export interface AdminCoursesResponse {
  courses: AdminCourse[];
  pagination: Pagination;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string | null;
  isVerified: boolean;
  isInstructorApproved: boolean;
  isActive: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserFilters {
  q?: string;
  role?: Role | '';
  isActive?: string;
  isInstructorApproved?: string;
  page?: number;
  limit?: number;
}

export interface AdminUsersResponse {
  users: AdminUser[];
  pagination: Pagination;
}

export interface TopCourse {
  id: string;
  title: string;
  slug: string;
  revenue: number;
  enrollments: number;
}

export interface AdminDashboard {
  stats: {
    totalUsers: number;
    totalInstructors: number;
    totalCourses: number;
    publishedCourses: number;
    pendingApprovals: number;
    totalEnrollments: number;
    totalRevenue: number;
    ordersCount: number;
  };
  usersByRole: { labels: string[]; data: number[] };
  revenueByDay: { labels: string[]; data: number[] };
  topCourses: TopCourse[];
  recentUsers: AdminUser[];
  pendingCourses: AdminCourse[];
}

export type DiscountType = 'percent' | 'fixed';

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  currency: string;
  isActive: boolean;
  validFrom: string | null;
  validUntil: string | null;
  maxUses: number | null;
  usedCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CouponFilters {
  q?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface CouponsResponse {
  coupons: Coupon[];
  pagination: Pagination;
}

export interface CouponFormValues {
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  isActive: boolean;
  validFrom: string;
  validUntil: string;
  maxUses: string;
}

export interface AuditLog {
  id: string;
  admin: { id: string; name: string; email: string } | null;
  action: string;
  targetType: 'Course' | 'User' | 'Coupon';
  targetId: string;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export interface AuditLogFilters {
  action?: string;
  targetType?: string;
  page?: number;
  limit?: number;
}

export interface AuditLogsResponse {
  logs: AuditLog[];
  pagination: Pagination;
}
