import { asyncHandler } from '../../middleware/asyncHandler.js';
import { categoryService } from './category.service.js';

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await categoryService.list({ includeInactive: req.query.all === 'true' });
  res.status(200).json({ success: true, data: { categories } });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.create(req.body);
  res.status(201).json({ success: true, data: { category } });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.update(req.params.categoryId, req.body);
  res.status(200).json({ success: true, data: { category } });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  await categoryService.remove(req.params.categoryId);
  res.status(200).json({ success: true, message: 'Category deleted' });
});
