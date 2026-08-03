import { body, param } from 'express-validator';

export const checkoutValidation = [
  body('courseId').isMongoId().withMessage('Invalid course id'),
  body('couponCode')
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ max: 40 })
    .withMessage('Invalid coupon code'),
];

export const courseIdParamValidation = [
  param('courseId').isMongoId().withMessage('Invalid course id'),
];
