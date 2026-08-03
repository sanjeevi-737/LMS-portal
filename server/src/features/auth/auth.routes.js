import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { authLimiter } from '../../middleware/rateLimiter.js';
import { uploadAvatar } from '../../middleware/upload.js';
import * as authController from './auth.controller.js';
import {
  registerValidation,
  loginValidation,
  verifyEmailValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  changePasswordValidation,
  updateProfileValidation,
} from './auth.validation.js';

const router = Router();

router.post('/register', authLimiter, registerValidation, validate, authController.register);
router.post('/login', authLimiter, loginValidation, validate, authController.login);
router.post('/refresh', authLimiter, authController.refresh);
router.post('/logout', authController.logout);
router.post('/verify-email', verifyEmailValidation, validate, authController.verifyEmail);
router.post(
  '/forgot-password',
  authLimiter,
  forgotPasswordValidation,
  validate,
  authController.forgotPassword
);
router.post(
  '/reset-password',
  authLimiter,
  resetPasswordValidation,
  validate,
  authController.resetPassword
);

router.get('/me', authenticate, authController.getMe);
router.patch(
  '/profile',
  authenticate,
  updateProfileValidation,
  validate,
  authController.updateProfile
);
router.patch(
  '/password',
  authenticate,
  changePasswordValidation,
  validate,
  authController.changePassword
);
router.post('/avatar', authenticate, uploadAvatar, authController.uploadAvatar);
router.post('/become-instructor', authenticate, authController.becomeInstructor);

export default router;
