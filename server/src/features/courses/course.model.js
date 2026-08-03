import mongoose from 'mongoose';

export const COURSE_LEVELS = Object.freeze(['beginner', 'intermediate', 'advanced']);
export const COURSE_STATUSES = Object.freeze(['draft', 'published', 'archived']);
export const LESSON_TYPES = Object.freeze(['video', 'text', 'pdf', 'quiz', 'assignment']);

const lessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Lesson title is required'], trim: true, maxlength: 200 },
    type: { type: String, enum: { values: LESSON_TYPES, message: 'Invalid lesson type' }, default: 'video' },
    order: { type: Number, default: 0 },
    duration: { type: Number, default: 0, min: 0 },
    videoUrl: { type: String, default: null },
    content: { type: String, default: '' },
    resourceUrl: { type: String, default: null },
    isPreview: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const moduleSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Module title is required'], trim: true, maxlength: 200 },
    order: { type: Number, default: 0 },
    lessons: { type: [lessonSchema], default: [] },
  },
  { timestamps: true }
);

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Course title is required'], trim: true, maxlength: 200, index: true },
    slug: { type: String, required: true, unique: true, index: true, lowercase: true },
    shortDescription: { type: String, trim: true, default: '', maxlength: 300 },
    description: { type: String, trim: true, default: '', maxlength: 50000 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    subcategory: { type: String, trim: true, default: '' },
    level: { type: String, enum: { values: COURSE_LEVELS, message: 'Invalid course level' }, default: 'beginner' },
    language: { type: String, trim: true, default: 'English', maxlength: 50 },
    tags: { type: [String], default: [] },
    requirements: { type: [String], default: [] },
    outcomes: { type: [String], default: [] },
    price: { type: Number, default: 0, min: 0 },
    isFree: { type: Boolean, default: true },
    thumbnail: { type: String, default: null },
    promoVideoUrl: { type: String, default: null },
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    modules: { type: [moduleSchema], default: [] },
    status: {
      type: String,
      enum: { values: COURSE_STATUSES, message: 'Invalid course status' },
      default: 'draft',
      index: true,
    },
    isApproved: { type: Boolean, default: false },
    adminNote: { type: String, default: null },
    isFeatured: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0 },
    enrollmentCount: { type: Number, default: 0 },
    totalLessons: { type: Number, default: 0 },
    totalDuration: { type: Number, default: 0 },
  },
  { timestamps: true }
);

courseSchema.index({ status: 1, isApproved: 1, createdAt: -1 });

const Course = mongoose.model('Course', courseSchema);
export default Course;
