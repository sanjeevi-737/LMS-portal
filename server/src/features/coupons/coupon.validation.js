import { body, param, query } from 'express-validator';

const buildCouponFields = () => [
  body('code')
    .isString()
    .trim()
    .isLength({ min: 2, max: 40 })
    .withMessage('Coupon code must be 2-40 characters'),
  body('description').optional().isString().trim().isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
  body('discountType').isIn(['percent', 'fixed']).withMessage('Invalid discount type'),
  body('discountValue').isFloat({ gt: 0 }).withMessage('Discount value must be greater than 0'),
  body('currency').optional().isString().trim().isLength({ min: 3, max: 3 }).withMessage('Currency must be a 3-letter code'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  body('validFrom')
    .optional({ nullable: true })
    .custom((value) => value === null || value === '' || !Number.isNaN(Date.parse(value)))
    .withMessage('validFrom must be a valid date'),
  body('validUntil')
    .optional({ nullable: true })
    .custom((value) => value === null || value === '' || !Number.isNaN(Date.parse(value)))
    .withMessage('validUntil must be a valid date'),
  body('maxUses')
    .optional({ nullable: true })
    .custom((value) => value === null || value === '' || (Number.isInteger(Number(value)) && Number(value) >= 1))
    .withMessage('maxUses must be a positive integer'),
];

export const createCouponValidation = buildCouponFields();

export const updateCouponValidation = buildCouponFields().map((validator) => validator.optional());

export const couponIdParamValidation = [
  param('couponId').isMongoId().withMessage('Invalid coupon id'),
];

export const listCouponsValidation = [
  query('q').optional().isString().trim().isLength({ max: 40 }).withMessage('Invalid search term'),
  query('status').optional().isIn(['true', 'false']).withMessage('Invalid status filter'),
];
