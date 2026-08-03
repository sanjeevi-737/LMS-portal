import { body, param } from 'express-validator';
import { COURSE_LEVELS, LESSON_TYPES } from './course.model.js';

const stringArray = ({ max = 50, maxItem = 200, field } = {}) =>
  (value) =>
    Array.isArray(value) &&
    value.length <= max &&
    value.every((item) => typeof item === 'string' && item.trim().length <= maxItem);

export const courseCreateValidation = [
  body('title').trim().isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
  body('category').isMongoId().withMessage('Select a valid category'),
];

export const courseUpdateValidation = [
  body('title').optional().trim().isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
  body('category').optional().isMongoId().withMessage('Select a valid category'),
  body('shortDescription').optional().trim().isLength({ max: 300 }).withMessage('Short description too long'),
  body('description').optional().trim().isLength({ max: 50000 }).withMessage('Description too long'),
  body('level').optional().isIn(COURSE_LEVELS).withMessage('Invalid course level'),
  body('language').optional().trim().isLength({ max: 50 }).withMessage('Language name too long'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('isFree').optional().isBoolean().withMessage('isFree must be a boolean'),
  body('thumbnail').optional().isString().isLength({ max: 500 }),
  body('promoVideoUrl').optional().isString().isLength({ max: 500 }),
  body('tags').optional().custom(stringArray({ max: 20, maxItem: 30, field: 'tags' })).withMessage('Tags must be an array of short strings'),
  body('requirements').optional().custom(stringArray({ max: 50, maxItem: 200, field: 'requirements' })).withMessage('Requirements must be an array of strings'),
  body('outcomes').optional().custom(stringArray({ max: 50, maxItem: 200, field: 'outcomes' })).withMessage('Outcomes must be an array of strings'),
];

export const courseIdParamValidation = [
  param('courseId').isMongoId().withMessage('Invalid course id'),
];

export const moduleValidation = [
  param('courseId').isMongoId().withMessage('Invalid course id'),
  param('moduleId').optional().isMongoId().withMessage('Invalid module id'),
  body('title').trim().isLength({ min: 1, max: 200 }).withMessage('Module title is required'),
];

export const lessonValidation = [
  param('courseId').isMongoId().withMessage('Invalid course id'),
  param('moduleId').isMongoId().withMessage('Invalid module id'),
  param('lessonId').optional().isMongoId().withMessage('Invalid lesson id'),
  body('title').trim().isLength({ min: 1, max: 200 }).withMessage('Lesson title is required'),
  body('type').optional().isIn(LESSON_TYPES).withMessage('Invalid lesson type'),
  body('duration').optional().isFloat({ min: 0 }).withMessage('Duration must be positive'),
  body('isPreview').optional().isBoolean().withMessage('isPreview must be a boolean'),
  body('videoUrl').optional().isString().isLength({ max: 500 }),
  body('resourceUrl').optional().isString().isLength({ max: 500 }),
];
