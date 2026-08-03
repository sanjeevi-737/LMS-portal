import { AppError } from '../../utils/AppError.js';
import { slugify, uniqueSlug } from '../../utils/slugify.js';
import Category from './category.model.js';
import { categoryRepository } from './category.repository.js';

const serialize = (category) => ({
  id: category._id.toString(),
  name: category.name,
  slug: category.slug,
  description: category.description,
  icon: category.icon,
  color: category.color,
  courseCount: category.courseCount,
  subcategories: (category.subcategories || []).map((s) => ({
    name: s.name,
    slug: s.slug,
  })),
});

export const categoryService = {
  async list({ includeInactive = false } = {}) {
    const categories = includeInactive
      ? await categoryRepository.listAll()
      : await categoryRepository.listActive();
    return categories.map(serialize);
  },

  async create({ name, description, icon, color, subcategories = [] }) {
    const cleanName = (name || '').trim();
    if (!cleanName) {
      throw new AppError('Category name is required', 400);
    }
    const slug = await uniqueSlug(Category, cleanName);
    const subs = (subcategories || [])
      .map((s) => String(s).trim())
      .filter(Boolean)
      .map((s) => ({ name: s, slug: slugify(s) }));

    const category = await categoryRepository.create({
      name: cleanName,
      slug,
      description: description ?? '',
      icon: icon ?? null,
      color: color ?? '#4f46e5',
      subcategories: subs,
    });
    return serialize(category);
  },

  async update(id, data) {
    const category = await categoryRepository.findById(id);
    if (!category) {
      throw new AppError('Category not found', 404);
    }
    if (data.name !== undefined) {
      const name = String(data.name).trim();
      if (!name) throw new AppError('Category name is required', 400);
      category.name = name;
      category.slug = await uniqueSlug(Category, name, category._id);
    }
    if (data.description !== undefined) category.description = data.description;
    if (data.icon !== undefined) category.icon = data.icon;
    if (data.color !== undefined) category.color = data.color;
    if (data.isActive !== undefined) category.isActive = data.isActive;
    if (data.subcategories !== undefined) {
      category.subcategories = (data.subcategories || [])
        .map((s) => String(s).trim())
        .filter(Boolean)
        .map((s) => ({ name: s, slug: slugify(s) }));
    }
    await category.save();
    return serialize(category);
  },

  async remove(id) {
    const category = await categoryRepository.findById(id);
    if (!category) {
      throw new AppError('Category not found', 404);
    }
    await categoryRepository.deleteById(id);
  },
};
