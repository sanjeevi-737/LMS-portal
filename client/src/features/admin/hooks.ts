import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as adminApi from '@/api/admin';
import * as couponsApi from '@/api/coupons';
import type {
  AdminCourseFilters,
  AdminUser,
  AdminUserFilters,
  AuditLogFilters,
  CouponFilters,
  CouponFormValues,
} from '@/types/admin';

export const useAdminCourses = (params: AdminCourseFilters) =>
  useQuery({
    queryKey: ['admin-courses', params],
    queryFn: () => adminApi.fetchAdminCourses(params),
  });

export const useAdminUsers = (params: AdminUserFilters) =>
  useQuery({
    queryKey: ['admin-users', params],
    queryFn: () => adminApi.fetchAdminUsers(params),
  });

export const useAdminDashboard = () =>
  useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminApi.fetchAdminDashboard,
  });

export const useSetCourseApproval = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, approved, note }: { courseId: string; approved: boolean; note?: string }) =>
      adminApi.setCourseApproval(courseId, { approved, note }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['course'] });
      queryClient.invalidateQueries({ queryKey: ['instructor-courses'] });
    },
  });
};

export const useSetCourseFeatured = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, featured }: { courseId: string; featured: boolean }) =>
      adminApi.setCourseFeatured(courseId, featured),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      queryClient.invalidateQueries({ queryKey: ['course'] });
    },
  });
};

export const useUpdateAdminUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string;
      payload: Partial<Pick<AdminUser, 'role' | 'isActive' | 'isInstructorApproved' | 'isVerified'>>;
    }) => adminApi.updateAdminUser(userId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
  });
};

export const useAdminCoupons = (params: CouponFilters) =>
  useQuery({
    queryKey: ['admin-coupons', params],
    queryFn: () => couponsApi.fetchCoupons(params),
  });

export const useCreateCoupon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CouponFormValues) => couponsApi.createCoupon(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
  });
};

export const useUpdateCoupon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ couponId, payload }: { couponId: string; payload: CouponFormValues }) =>
      couponsApi.updateCoupon(couponId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
  });
};

export const useDeleteCoupon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (couponId: string) => couponsApi.deleteCoupon(couponId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-coupons'] });
      queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
    },
  });
};

export const useAuditLogs = (params: AuditLogFilters) =>
  useQuery({
    queryKey: ['admin-audit-logs', params],
    queryFn: () => adminApi.fetchAuditLogs(params),
  });
