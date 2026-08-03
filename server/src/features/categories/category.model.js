import mongoose from 'mongoose';

const subcategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, trim: true, lowercase: true },
  },
  { _id: false }
);

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: [60, 'Category name cannot exceed 60 characters'],
    },
    slug: { type: String, required: true, unique: true, index: true, lowercase: true },
    description: { type: String, trim: true, default: '', maxlength: 300 },
    icon: { type: String, default: null },
    color: { type: String, default: '#4f46e5', match: [/^#[0-9a-fA-F]{6}$/, 'Invalid color'] },
    isActive: { type: Boolean, default: true },
    subcategories: { type: [subcategorySchema], default: [] },
    courseCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Category = mongoose.model('Category', categorySchema);
export default Category;
