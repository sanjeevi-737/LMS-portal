import axios from 'axios';
import { apiClient } from './client';
import { toErrorMessage } from './errors';
import type { ApiResponse } from '@/types';
import type { CheckoutResult, Order } from '@/types/course';

export const checkoutCourse = async (courseId: string, couponCode?: string): Promise<CheckoutResult> => {
  try {
    const res = await apiClient.post<ApiResponse<CheckoutResult>>('/payments/checkout', {
      courseId,
      couponCode: couponCode?.trim() ? couponCode.trim().toUpperCase() : undefined,
    });
    return res.data.data!;
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchMyOrders = async (): Promise<Order[]> => {
  try {
    const res = await apiClient.get<ApiResponse<{ orders: Order[] }>>('/payments/orders');
    return res.data.data?.orders ?? [];
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const fetchOrderForCourse = async (courseId: string): Promise<Order | null> => {
  try {
    const res = await apiClient.get<ApiResponse<{ order: Order }>>(`/payments/orders/${courseId}`);
    return res.data.data?.order ?? null;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 404) return null;
    throw new Error(toErrorMessage(err));
  }
};

