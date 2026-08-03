import { apiClient } from './client';
import { toErrorMessage } from './errors';
import type { ApiResponse } from '@/types';
import type { Coupon, CouponFilters, CouponFormValues, CouponsResponse } from '@/types/admin';

const emptyPagination = { page: 1, limit: 20, total: 0, pages: 0 };

export const fetchCoupons = async (params: CouponFilters): Promise<CouponsResponse> => {
  try {
    const res = await apiClient.get<ApiResponse<CouponsResponse>>('/admin/coupons', { params });
    return res.data.data ?? { coupons: [], pagination: emptyPagination };
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const createCoupon = async (payload: CouponFormValues): Promise<Coupon> => {
  try {
    const res = await apiClient.post<ApiResponse<{ coupon: Coupon }>>('/admin/coupons', {
      ...payload,
      maxUses: payload.maxUses === '' ? null : Number(payload.maxUses),
      validFrom: payload.validFrom || null,
      validUntil: payload.validUntil || null,
    });
    return res.data.data!.coupon;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const updateCoupon = async (couponId: string, payload: CouponFormValues): Promise<Coupon> => {
  try {
    const res = await apiClient.patch<ApiResponse<{ coupon: Coupon }>>(`/admin/coupons/${couponId}`, {
      ...payload,
      maxUses: payload.maxUses === '' ? null : Number(payload.maxUses),
      validFrom: payload.validFrom || null,
      validUntil: payload.validUntil || null,
    });
    return res.data.data!.coupon;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const deleteCoupon = async (couponId: string): Promise<void> => {
  try {
    await apiClient.delete<ApiResponse<{ deleted: boolean }>>(`/admin/coupons/${couponId}`);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};
