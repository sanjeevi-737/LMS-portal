import Category from './category.model.js';

export const categoryRepository = {
  async create(data) {
    return Category.create(data);
  },
  async findById(id) {
    return Category.findById(id);
  },
  async findBySlug(slug) {
    return Category.findOne({ slug });
  },
  async listActive() {
    return Category.find({ isActive: true }).sort({ name: 1 }).lean();
  },
  async listAll() {
    return Category.find().sort({ name: 1 }).lean();
  },
  async updateById(id, data) {
    return Category.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  },
  async deleteById(id) {
    return Category.findByIdAndDelete(id);
  },
};
