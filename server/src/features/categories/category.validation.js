import { body, param } from 'express-validator';

export const categoryCreateValidation = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be between 2 and 60 characters'),
  body('description').optional().trim().isLength({ max: 300 }).withMessage('Description too long'),
  body('icon').optional().isString().isLength({ max: 100 }),
  body('color').optional().matches(/^#[0-9a-fA-F]{6}$/).withMessage('Color must be a hex value'),
  body('subcategories').optional().isArray({ max: 30 }).withMessage('Subcategories must be an array'),
];

export const categoryUpdateValidation = [
  body('name').optional().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be between 2 and 60 characters'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
];

export const categoryIdParamValidation = [
  param('categoryId').isMongoId().withMessage('Invalid category id'),
];
