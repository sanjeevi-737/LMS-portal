import { body, param, query } from 'express-validator';

export const courseApprovalValidation = [
  param('courseId').isMongoId().withMessage('Invalid course id'),
  body('approved').isBoolean().withMessage('approved must be a boolean'),
  body('note').optional().isString().trim().isLength({ max: 500 }).withMessage('Note cannot exceed 500 characters'),
];

export const courseFeatureValidation = [
  param('courseId').isMongoId().withMessage('Invalid course id'),
  body('featured').isBoolean().withMessage('featured must be a boolean'),
];

export const userUpdateValidation = [
  param('userId').isMongoId().withMessage('Invalid user id'),
  body('role').optional().isIn(['student', 'instructor', 'admin']).withMessage('Invalid role'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  body('isInstructorApproved').optional().isBoolean().withMessage('isInstructorApproved must be a boolean'),
];

export const auditLogsValidation = [
  query('admin').optional().isMongoId().withMessage('Invalid admin id'),
  query('action').optional().isString().trim().isLength({ max: 100 }).withMessage('Invalid action filter'),
  query('targetType').optional().isIn(['Course', 'User', 'Coupon']).withMessage('Invalid target type filter'),
];
