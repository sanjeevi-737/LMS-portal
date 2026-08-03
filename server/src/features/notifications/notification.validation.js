import { param } from 'express-validator';

export const notificationIdParamValidation = [
  param('id').isMongoId().withMessage('Invalid notification id'),
];
