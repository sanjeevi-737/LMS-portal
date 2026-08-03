import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as notificationsApi from '@/api/notifications';
import type { NotificationFilters } from '@/api/notifications';

export const useNotifications = (params: NotificationFilters = {}) =>
  useQuery({
    queryKey: ['notifications', params],
    queryFn: () => notificationsApi.fetchNotifications(params),
  });

export const useUnreadCount = (enabled = true) =>
  useQuery({
    queryKey: ['notifications-unread'],
    queryFn: notificationsApi.fetchUnreadCount,
    enabled,
    refetchInterval: 30000,
  });

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notificationsApi.markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });
};

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => notificationsApi.markAllNotificationsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });
};
