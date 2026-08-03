import axios from 'axios';
import type { AppDispatch } from '@/store';
import { setSession, clearSession } from '@/store/authSlice';
import type { User } from '@/types';

const API_URL = import.meta.env.VITE_API_URL || '/api';

let appDispatch: AppDispatch | null = null;

export const setAppDispatch = (dispatch: AppDispatch) => {
  appDispatch = dispatch;
};

const getDispatch = (): AppDispatch => {
  if (!appDispatch) {
    throw new Error('Redux dispatch has not been registered');
  }
  return appDispatch;
};

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let isRefreshing = false;
let pendingRequests: Array<{ resolve: () => void; reject: (error: unknown) => void }> = [];

const flushPending = (ok: boolean) => {
  pendingRequests.forEach(({ resolve, reject }) => (ok ? resolve() : reject(new Error('Session expired'))));
  pendingRequests = [];
};

const refreshSession = async (): Promise<boolean> => {
  try {
    const { data } = await axios.post<{ success: boolean; data: { user: User } }>(
      `${API_URL}/auth/refresh`,
      null,
      { withCredentials: true }
    );
    getDispatch()(setSession({ user: data.data.user }));
    return true;
  } catch {
    getDispatch()(clearSession());
    return false;
  }
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as (typeof error.config & { _retry?: boolean }) | undefined;
    const status = error.response?.status as number | undefined;
    const isAuthUrl = original?.url?.includes('/auth/');

    if (status === 401 && original && !original._retry && !isAuthUrl) {
      original._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingRequests.push({
            resolve: () => resolve(apiClient(original)),
            reject: (err) => reject(err),
          });
        });
      }

      isRefreshing = true;
      const ok = await refreshSession();
      isRefreshing = false;
      flushPending(ok);

      if (ok) {
        return apiClient(original);
      }
    }

    return Promise.reject(error);
  }
);
