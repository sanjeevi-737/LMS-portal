import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import * as enrollmentController from './enrollment.controller.js';
import { enrollValidation, lessonProgressValidation } from './enrollment.validation.js';

const router = Router();

router.use(authenticate);

router.get('/', enrollmentController.myEnrollments);
router.post('/', enrollValidation, validate, enrollmentController.enroll);
router.get('/:courseId', enrollmentController.myEnrollment);
router.patch('/:courseId/progress', lessonProgressValidation, validate, enrollmentController.updateProgress);

export default router;
