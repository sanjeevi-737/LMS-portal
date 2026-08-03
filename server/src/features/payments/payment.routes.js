import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import * as paymentController from './payment.controller.js';
import { checkoutValidation, courseIdParamValidation } from './payment.validation.js';

const router = Router();

router.use(authenticate);

router.post('/checkout', checkoutValidation, validate, paymentController.checkout);
router.get('/orders', paymentController.myOrders);
router.get('/orders/:courseId', courseIdParamValidation, validate, paymentController.myOrderForCourse);

export default router;
