import type { Pagination } from './course';

export type Role = 'student' | 'instructor' | 'admin';

export interface User {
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
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface ApiError {
  success: boolean;
  message: string;
  errors?: { field: string; message: string }[];
}

export type NotificationType = 'course_approved' | 'course_rejected' | 'system';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsResponse {
  notifications: AppNotification[];
  pagination: Pagination;
}
