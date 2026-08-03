import { asyncHandler } from '../../middleware/asyncHandler.js';
import { couponService } from './coupon.service.js';

export const listCoupons = asyncHandler(async (req, res) => {
  const data = await couponService.listCoupons(req.query);
  res.status(200).json({ success: true, data });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await couponService.createCoupon(req.user.id, req.body);
  res.status(201).json({ success: true, data: { coupon } });
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await couponService.updateCoupon(req.user.id, req.params.couponId, req.body);
  res.status(200).json({ success: true, data: { coupon } });
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const data = await couponService.deleteCoupon(req.user.id, req.params.couponId);
  res.status(200).json({ success: true, data });
});
