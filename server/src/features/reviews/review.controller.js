import { asyncHandler } from '../../middleware/asyncHandler.js';
import { reviewService } from './review.service.js';

export const createOrUpdate = asyncHandler(async (req, res) => {
  const review = await reviewService.createOrUpdate(req.user.id, req.params.courseId, req.body);
  res.status(201).json({ success: true, data: { review } });
});

export const myReview = asyncHandler(async (req, res) => {
  const review = await reviewService.myReview(req.user.id, req.params.courseId);
  res.status(200).json({ success: true, data: { review } });
});

export const listByCourse = asyncHandler(async (req, res) => {
  const result = await reviewService.listByCourse(req.params.courseId, req.query);
  res.status(200).json({ success: true, ...result });
});
