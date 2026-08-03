import { apiClient } from './client';
import { toErrorMessage } from './errors';
import type { ApiResponse } from '@/types';
import type { AppNotification, NotificationsResponse } from '@/types';

const emptyPagination = { page: 1, limit: 20, total: 0, pages: 0 };

export interface NotificationFilters {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}

export const fetchNotifications = async (params: NotificationFilters): Promise<NotificationsResponse> => {
  try {
    const res = await apiClient.get<ApiResponse<NotificationsResponse>>('/notifications', { params });
    return res.data.data ?? { notifications: [], pagination: emptyPagination };
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchUnreadCount = async (): Promise<number> => {
  try {
    const res = await apiClient.get<ApiResponse<{ count: number }>>('/notifications/unread-count');
    return res.data.data?.count ?? 0;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const markNotificationRead = async (id: string): Promise<AppNotification> => {
  try {
    const res = await apiClient.patch<ApiResponse<{ notification: AppNotification }>>(
      `/notifications/${id}/read`
    );
    return res.data.data!.notification;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const markAllNotificationsRead = async (): Promise<void> => {
  try {
    await apiClient.patch<ApiResponse<{ updated: boolean }>>('/notifications/read-all');
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};
