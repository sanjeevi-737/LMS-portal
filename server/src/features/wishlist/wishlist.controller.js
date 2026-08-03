import { asyncHandler } from '../../middleware/asyncHandler.js';
import { wishlistService } from './wishlist.service.js';

export const addToWishlist = asyncHandler(async (req, res) => {
  const result = await wishlistService.add(req.user.id, req.params.courseId);
  res.status(201).json({ success: true, data: result });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const result = await wishlistService.remove(req.user.id, req.params.courseId);
  res.status(200).json({ success: true, data: result });
});

export const listWishlist = asyncHandler(async (req, res) => {
  const items = await wishlistService.list(req.user.id);
  res.status(200).json({ success: true, data: { items } });
});
