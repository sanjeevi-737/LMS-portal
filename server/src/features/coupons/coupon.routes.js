import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import * as couponController from './coupon.controller.js';
import {
  createCouponValidation,
  updateCouponValidation,
  couponIdParamValidation,
  listCouponsValidation,
} from './coupon.validation.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/', listCouponsValidation, validate, couponController.listCoupons);
router.post('/', createCouponValidation, validate, couponController.createCoupon);
router.patch('/:couponId', couponIdParamValidation, updateCouponValidation, validate, couponController.updateCoupon);
router.delete('/:couponId', couponIdParamValidation, validate, couponController.deleteCoupon);

export default router;
