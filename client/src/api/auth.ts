import { apiClient } from './client';
import { toErrorMessage } from './errors';
import type { ApiResponse, User } from '@/types';

interface AuthPayload {
  name?: string;
  email: string;
  password: string;
}

const unwrapUser = (payload: ApiResponse<{ user: User }>): User => {
  if (!payload.data?.user) {
    throw new Error('Unexpected response from server');
  }
  return payload.data.user;
};

export const register = async (payload: AuthPayload & { role?: string }): Promise<User> => {
  try {
    const res = await apiClient.post<ApiResponse<{ user: User }>>('/auth/register', payload);
    return unwrapUser(res.data);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const login = async (payload: { email: string; password: string }): Promise<User> => {
  try {
    const res = await apiClient.post<ApiResponse<{ user: User }>>('/auth/login', payload);
    return unwrapUser(res.data);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const logout = async (): Promise<void> => {
  await apiClient.post('/auth/logout');
};

export const me = async (): Promise<User> => {
  try {
    const res = await apiClient.get<ApiResponse<{ user: User }>>('/auth/me');
    return unwrapUser(res.data);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const forgotPassword = async (email: string): Promise<string> => {
  try {
    const res = await apiClient.post<ApiResponse<never>>('/auth/forgot-password', { email });
    return res.data.message ?? 'Reset link sent';
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const resetPassword = async (payload: {
  token: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<User> => {
  try {
    const res = await apiClient.post<ApiResponse<{ user: User }>>('/auth/reset-password', payload);
    return unwrapUser(res.data);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const changePassword = async (payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<User> => {
  try {
    const res = await apiClient.patch<ApiResponse<{ user: User }>>('/auth/password', payload);
    return unwrapUser(res.data);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};

export const updateProfile = async (payload: { name?: string }): Promise<User> => {
  try {
    const res = await apiClient.patch<ApiResponse<{ user: User }>>('/auth/profile', payload);
    return unwrapUser(res.data);
  } catch (err) {
    throw new Error(toErrorMessage(err));
  }
};
