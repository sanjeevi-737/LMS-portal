import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { User } from '@/types';
import * as authApi from '@/api/auth';

const USER_STORAGE_KEY = 'lms:user';

interface AuthState {
  user: User | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const loadPersistedUser = (): User | null => {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
};

const initialState: AuthState = {
  user: loadPersistedUser(),
  status: 'idle',
  error: null,
};

export const login = createAsyncThunk('auth/login', async (payload: { email: string; password: string }) =>
  authApi.login(payload)
);

export const register = createAsyncThunk(
  'auth/register',
  async (payload: { name: string; email: string; password: string; role?: string }) =>
    authApi.register(payload)
);

export const fetchMe = createAsyncThunk('auth/fetchMe', async () => authApi.me());

export const logout = createAsyncThunk('auth/logout', async () => {
  await authApi.logout();
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSession(state, action: { payload: { user: User } }) {
      state.user = action.payload.user;
      state.status = 'succeeded';
      state.error = null;
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(action.payload.user));
    },
    clearSession(state) {
      state.user = null;
      state.status = 'idle';
      state.error = null;
      localStorage.removeItem(USER_STORAGE_KEY);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = 'succeeded';
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(action.payload));
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message ?? 'Login failed';
      })
      .addCase(register.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = 'succeeded';
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(action.payload));
      })
      .addCase(register.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message ?? 'Registration failed';
      })
      .addCase(fetchMe.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = 'succeeded';
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(action.payload));
      })
      .addCase(fetchMe.rejected, (state) => {
        state.user = null;
        state.status = 'idle';
        localStorage.removeItem(USER_STORAGE_KEY);
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.status = 'idle';
        state.error = null;
        localStorage.removeItem(USER_STORAGE_KEY);
      });
  },
});

export const { setSession, clearSession } = authSlice.actions;
export default authSlice.reducer;
