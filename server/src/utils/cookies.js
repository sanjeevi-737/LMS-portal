import { env } from '../config/env.js';

export const ACCESS_TOKEN_COOKIE = 'accessToken';
export const REFRESH_TOKEN_COOKIE = 'refreshToken';

const base = {
  httpOnly: true,
  secure: env.COOKIE_SECURE || env.NODE_ENV === 'production',
  sameSite: env.COOKIE_SAMESITE,
};

export const accessCookieOptions = {
  ...base,
  maxAge: 15 * 60 * 1000,
};

export const refreshCookieOptions = {
  ...base,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/auth',
};

export const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie(ACCESS_TOKEN_COOKIE, accessToken, accessCookieOptions);
  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, refreshCookieOptions);
};

export const clearAuthCookies = (res) => {
  res.clearCookie(ACCESS_TOKEN_COOKIE, { ...base });
  res.clearCookie(REFRESH_TOKEN_COOKIE, { ...base, path: '/api/auth' });
};
