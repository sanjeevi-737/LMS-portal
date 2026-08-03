import { apiClient } from './client';
import { toErrorMessage } from './errors';
import type { ApiResponse } from '@/types';
import type { WishlistItem } from '@/types/course';

export const fetchWishlist = async (): Promise<WishlistItem[]> => {
  try {
    const res = await apiClient.get<ApiResponse<{ items: WishlistItem[] }>>('/wishlist');
    return res.data.data?.items ?? [];
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const addToWishlist = async (courseId: string): Promise<void> => {
  try {
    await apiClient.post(`/wishlist/${courseId}`);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const removeFromWishlist = async (courseId: string): Promise<void> => {
  try {
    await apiClient.delete(`/wishlist/${courseId}`);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};
