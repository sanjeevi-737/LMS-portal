import { AppError } from '../utils/AppError.js';

export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Not authenticated', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action', 403)
      );
    }
    return next();
  };

export const authorizeInstructor = (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Not authenticated', 401));
  }
  if (req.user.role === 'admin') {
    return next();
  }
  if (req.user.role === 'instructor' && req.user.isInstructorApproved) {
    return next();
  }
  return next(
    new AppError(
      req.user.role === 'instructor'
        ? 'Your instructor account is pending approval by an administrator'
        : 'You do not have permission to perform this action',
      403
    )
  );
};
