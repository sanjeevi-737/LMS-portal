import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import * as reviewController from './review.controller.js';
import { reviewValidation } from './review.validation.js';

const router = Router();

router.get('/:courseId/reviews', reviewController.listByCourse);
router.post('/:courseId/reviews', authenticate, reviewValidation, validate, reviewController.createOrUpdate);
router.get('/:courseId/my-review', authenticate, reviewController.myReview);

export default router;
