import { asyncHandler } from '../../middleware/asyncHandler.js';
import { paymentService } from './payment.service.js';

export const checkout = asyncHandler(async (req, res) => {
  const data = await paymentService.createCheckoutSession(
    req.user.id,
    req.body.courseId,
    req.body.couponCode ? String(req.body.couponCode).trim().toUpperCase() : null
  );
  res.status(200).json({ success: true, data });
});

export const webhook = asyncHandler(async (req, res) => {
  await paymentService.handleWebhook(req.body, req.headers['stripe-signature']);
  res.status(200).json({ received: true });
});

export const myOrders = asyncHandler(async (req, res) => {
  const orders = await paymentService.myOrders(req.user.id);
  res.status(200).json({ success: true, data: { orders } });
});

export const myOrderForCourse = asyncHandler(async (req, res) => {
  const order = await paymentService.myOrderForCourse(req.user.id, req.params.courseId);
  res.status(200).json({ success: true, data: { order } });
});
