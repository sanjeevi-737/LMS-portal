import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { generateToken, hashToken } from '../../utils/crypto.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/JWT.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../../utils/email.js';
import { logger } from '../../utils/logger.js';
import { authRepository } from './auth.repository.js';

const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;

const issueTokens = (user) => ({
  accessToken: signAccessToken(user._id),
  refreshToken: signRefreshToken(user._id, user.refreshTokenVersion ?? 0),
});

export const authService = {
  async register({ name, email, password, role = 'student' }) {
    const existing = await authRepository.findByEmail(email);
    if (existing) {
      throw new AppError('An account with this email already exists', 409);
    }

    const user = await authRepository.create({ name, email, password, role });

    const token = generateToken();
    await authRepository.updateById(user._id, {
      emailVerificationToken: hashToken(token),
      emailVerificationTokenExpires: new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS),
    });

    try {
      await sendVerificationEmail(user, token);
    } catch (err) {
      logger.warn(`Failed to send verification email to ${email}: ${err.message}`);
    }

    return { user: user.toSafeObject(), tokens: issueTokens(user) };
  },

  async login({ email, password }) {
    const user = await authRepository.findByEmail(email, { withSecrets: true });
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401);
    }
    if (user.isActive === false) {
      throw new AppError('Account has been deactivated. Please contact support.', 401);
    }
    return { user: user.toSafeObject(), tokens: issueTokens(user) };
  },

  async refresh(refreshToken) {
    if (!refreshToken) {
      throw new AppError('Refresh token is required', 401);
    }

    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new AppError('Refresh token is invalid or expired', 401);
    }

    const user = await authRepository.findById(payload.sub, { withSecrets: true });
    if (!user) {
      throw new AppError('The account associated with this session no longer exists', 401);
    }
    if (payload.ver !== user.refreshTokenVersion) {
      throw new AppError('Refresh token has been revoked', 401);
    }

    return { user: user.toSafeObject(), tokens: issueTokens(user) };
  },

  async logout(refreshToken) {
    if (!refreshToken) return;
    try {
      const payload = verifyRefreshToken(refreshToken);
      const user = await authRepository.findById(payload.sub, { withSecrets: true });
      if (user) {
        await authRepository.updateById(user._id, {
          refreshTokenVersion: (user.refreshTokenVersion ?? 0) + 1,
        });
      }
    } catch {
      return;
    }
  },

  async verifyEmail({ token, email }) {
    const user = await authRepository.findByEmailVerificationToken(hashToken(token), email);
    if (!user) {
      throw new AppError('Verification token is invalid or has expired', 400);
    }
    const updated = await authRepository.updateById(user._id, {
      isVerified: true,
      emailVerificationToken: null,
      emailVerificationTokenExpires: null,
    });
    return updated.toSafeObject();
  },

  async forgotPassword({ email }) {
    const user = await authRepository.findByEmail(email);
    if (!user) {
      return { sent: false };
    }

    const token = generateToken();
    await authRepository.updateById(user._id, {
      passwordResetToken: hashToken(token),
      passwordResetTokenExpires: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
    });

    try {
      await sendPasswordResetEmail(user, token);
    } catch (err) {
      logger.warn(`Failed to send password reset email to ${email}: ${err.message}`);
    }

    return { sent: true, token: env.NODE_ENV === 'test' ? token : undefined };
  },

  async resetPassword({ token, email, password }) {
    const user = await authRepository.findByPasswordResetToken(hashToken(token), email);
    if (!user) {
      throw new AppError('Reset token is invalid or has expired', 400);
    }

    user.password = password;
    user.passwordResetToken = null;
    user.passwordResetTokenExpires = null;
    user.refreshTokenVersion = (user.refreshTokenVersion ?? 0) + 1;
    await user.save();

    return { user: user.toSafeObject(), tokens: issueTokens(user) };
  },

  async changePassword(userId, { currentPassword, newPassword }) {
    const user = await authRepository.findById(userId, { withSecrets: true });
    if (!user) {
      throw new AppError('User not found', 404);
    }
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      throw new AppError('Current password is incorrect', 400);
    }

    user.password = newPassword;
    user.refreshTokenVersion = (user.refreshTokenVersion ?? 0) + 1;
    await user.save();

    return { user: user.toSafeObject(), tokens: issueTokens(user) };
  },

  async getProfile(userId) {
    const user = await authRepository.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }
    return user.toSafeObject();
  },

  async updateProfile(userId, { name, avatar }) {
    const user = await authRepository.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }
    const payload = {};
    if (name !== undefined) payload.name = name;
    if (avatar !== undefined) payload.avatar = avatar;
    const updated = await authRepository.updateById(userId, payload);
    return updated.toSafeObject();
  },

  async requestInstructor(userId) {
    const user = await authRepository.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }
    await authRepository.updateById(userId, { role: 'instructor', isInstructorApproved: false });
    const updated = await authRepository.findById(userId);
    return updated.toSafeObject();
  },
};
