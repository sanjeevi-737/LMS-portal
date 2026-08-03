import { apiClient } from './client';
import { toErrorMessage } from './errors';
import type { ApiResponse } from '@/types';
import type {
  AdminCourse,
  AdminCourseFilters,
  AdminCoursesResponse,
  AdminDashboard,
  AdminUser,
  AdminUserFilters,
  AdminUsersResponse,
  AuditLogFilters,
  AuditLogsResponse,
} from '@/types/admin';

const emptyPagination = { page: 1, limit: 20, total: 0, pages: 0 };

export const fetchAdminCourses = async (params: AdminCourseFilters): Promise<AdminCoursesResponse> => {
  try {
    const res = await apiClient.get<ApiResponse<AdminCoursesResponse>>('/admin/courses', { params });
    return res.data.data ?? { courses: [], pagination: emptyPagination };
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const setCourseApproval = async (
  courseId: string,
  payload: { approved: boolean; note?: string }
): Promise<AdminCourse> => {
  try {
    const res = await apiClient.patch<ApiResponse<{ course: AdminCourse }>>(
      `/admin/courses/${courseId}/approval`,
      payload
    );
    return res.data.data!.course;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const setCourseFeatured = async (courseId: string, featured: boolean): Promise<AdminCourse> => {
  try {
    const res = await apiClient.patch<ApiResponse<{ course: AdminCourse }>>(
      `/admin/courses/${courseId}/feature`,
      { featured }
    );
    return res.data.data!.course;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchAdminUsers = async (params: AdminUserFilters): Promise<AdminUsersResponse> => {
  try {
    const res = await apiClient.get<ApiResponse<AdminUsersResponse>>('/admin/users', { params });
    return res.data.data ?? { users: [], pagination: emptyPagination };
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const updateAdminUser = async (
  userId: string,
  payload: Partial<Pick<AdminUser, 'role' | 'isActive' | 'isInstructorApproved' | 'isVerified'>>
): Promise<AdminUser> => {
  try {
    const res = await apiClient.patch<ApiResponse<{ user: AdminUser }>>(`/admin/users/${userId}`, payload);
    return res.data.data!.user;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchAdminDashboard = async (): Promise<AdminDashboard> => {
  try {
    const res = await apiClient.get<ApiResponse<AdminDashboard>>('/admin/dashboard');
    return res.data.data!;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchAuditLogs = async (params: AuditLogFilters): Promise<AuditLogsResponse> => {
  try {
    const res = await apiClient.get<ApiResponse<AuditLogsResponse>>('/admin/audit-logs', { params });
    return res.data.data ?? { logs: [], pagination: emptyPagination };
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const downloadAdminCSV = async (endpoint: 'courses' | 'users'): Promise<void> => {
  try {
    const res = await apiClient.get<Blob>(`/admin/export/${endpoint}.csv`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(res.data);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${endpoint}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};
