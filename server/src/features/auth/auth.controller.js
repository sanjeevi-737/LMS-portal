import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { setAuthCookies, clearAuthCookies, REFRESH_TOKEN_COOKIE } from '../../utils/cookies.js';
import { authService } from './auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const { user, tokens } = await authService.register(req.body);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  res.status(201).json({ success: true, data: { user } });
});

export const login = asyncHandler(async (req, res) => {
  const { user, tokens } = await authService.login(req.body);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  res.status(200).json({ success: true, data: { user } });
});

export const refresh = asyncHandler(async (req, res) => {
  const { user, tokens } = await authService.refresh(req.cookies?.[REFRESH_TOKEN_COOKIE]);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  res.status(200).json({ success: true, data: { user } });
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.cookies?.[REFRESH_TOKEN_COOKIE]);
  clearAuthCookies(res);
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await authService.verifyEmail(req.body);
  res.status(200).json({ success: true, data: { user } });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body);
  res.status(200).json({
    success: true,
    message: 'If an account exists for this email, a reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { user, tokens } = await authService.resetPassword(req.body);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  res.status(200).json({ success: true, data: { user } });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user.id);
  res.status(200).json({ success: true, data: { user } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user.id, req.body);
  res.status(200).json({ success: true, data: { user } });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { user, tokens } = await authService.changePassword(req.user.id, {
    currentPassword: req.body.currentPassword,
    newPassword: req.body.newPassword,
  });
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  res.status(200).json({ success: true, data: { user } });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please upload an image file', 400);
  }
  const user = await authService.updateProfile(req.user.id, {
    avatar: `/uploads/${req.file.filename}`,
  });
  res.status(200).json({ success: true, data: { user } });
});

export const becomeInstructor = asyncHandler(async (req, res) => {
  const user = await authService.requestInstructor(req.user.id);
  res.status(200).json({ success: true, data: { user } });
});
