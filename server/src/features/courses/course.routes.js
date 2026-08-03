import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import * as courseController from './course.controller.js';
import {
  courseCreateValidation,
  courseUpdateValidation,
  courseIdParamValidation,
  moduleValidation,
  lessonValidation,
} from './course.validation.js';

const publicRouter = Router();
const instructorRouter = Router();

publicRouter.get('/', courseController.listCourses);
publicRouter.get('/learn/:slug', authenticate, courseController.getLearnCourse);
publicRouter.get('/:slug', courseController.getCourseBySlug);

instructorRouter.use(authenticate, authorize('instructor', 'admin'));

instructorRouter.get('/', courseController.getMyCourses);
instructorRouter.post('/', courseCreateValidation, validate, courseController.createCourse);
instructorRouter.get('/:courseId', courseIdParamValidation, validate, courseController.getCourseById);
instructorRouter.patch('/:courseId', courseIdParamValidation, courseUpdateValidation, validate, courseController.updateCourse);
instructorRouter.delete('/:courseId', courseIdParamValidation, validate, courseController.deleteCourse);
instructorRouter.post('/:courseId/publish', courseIdParamValidation, validate, courseController.publishCourse);

instructorRouter.post('/:courseId/modules', courseIdParamValidation, moduleValidation, validate, courseController.addModule);
instructorRouter.patch('/:courseId/modules/:moduleId', moduleValidation, validate, courseController.updateModule);
instructorRouter.delete('/:courseId/modules/:moduleId', courseIdParamValidation, validate, courseController.deleteModule);

instructorRouter.post('/:courseId/modules/:moduleId/lessons', lessonValidation, validate, courseController.addLesson);
instructorRouter.patch('/:courseId/modules/:moduleId/lessons/:lessonId', lessonValidation, validate, courseController.updateLesson);
instructorRouter.delete('/:courseId/modules/:moduleId/lessons/:lessonId', lessonValidation, validate, courseController.deleteLesson);

export { publicRouter, instructorRouter };
