import { body, param } from 'express-validator';

export const enrollValidation = [
  body('courseId').isMongoId().withMessage('Invalid course id'),
];

export const lessonProgressValidation = [
  param('courseId').isMongoId().withMessage('Invalid course id'),
  body('lessonId').isMongoId().withMessage('Invalid lesson id'),
];
