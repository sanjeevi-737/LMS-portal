import Course from './course.model.js';
import { AppError } from '../../utils/AppError.js';
import { uniqueSlug } from '../../utils/slugify.js';
import { getPagination, paginateResult } from '../../utils/pagination.js';
import { courseRepository } from './course.repository.js';
import { categoryRepository } from '../categories/category.repository.js';
import { enrollmentRepository } from '../enrollments/enrollment.repository.js';
import { reviewRepository } from '../reviews/review.repository.js';
import Enrollment from '../enrollments/enrollment.model.js';
import Review from '../reviews/review.model.js';
import Wishlist from '../wishlist/wishlist.model.js';

const SORT_MAP = Object.freeze({
  newest: { createdAt: -1 },
  popular: { enrollmentCount: -1 },
  rating: { averageRating: -1, ratingCount: -1 },
  'price-asc': { price: 1 },
  'price-desc': { price: -1 },
});

const buildPublicQuery = ({ q, category, subcategory, level, language, price, rating }) => {
  const query = { status: 'published', isApproved: true };
  if (q) {
    const term = String(q).trim();
    if (term) {
      query.$or = [
        { title: { $regex: term, $options: 'i' } },
        { shortDescription: { $regex: term, $options: 'i' } },
        { tags: { $regex: term, $options: 'i' } },
      ];
    }
  }
  if (category) query.category = category;
  if (subcategory) query.subcategory = subcategory;
  if (level) query.level = level;
  if (language) query.language = language;
  if (price === 'free') query.isFree = true;
  if (price === 'paid') query.isFree = false;
  if (rating && !Number.isNaN(Number(rating))) {
    query.averageRating = { $gte: Number(rating) };
  }
  return query;
};

const isCourseOwner = (course, userId) =>
  userId != null &&
  (String(course.instructor?._id ?? course.instructor) === String(userId));

const canManage = (course, userId, isAdmin) =>
  Boolean(userId) && (isAdmin || isCourseOwner(course, userId));

const recomputeContentStats = (course) => {
  course.totalLessons = (course.modules || []).reduce(
    (sum, m) => sum + (m.lessons?.length || 0),
    0
  );
  course.totalDuration = (course.modules || []).reduce(
    (sum, m) => sum + (m.lessons || []).reduce((s, l) => s + (Number(l.duration) || 0), 0),
    0
  );
};

const getPublishWarnings = (course) => {
  const warnings = [];
  if (!course.title) warnings.push('Add a course title');
  if (!course.category) warnings.push('Choose a category');
  if (!course.isFree && (!course.price || course.price <= 0)) {
    warnings.push('Set a valid price for a paid course');
  }
  if (!course.shortDescription) warnings.push('Add a short description');
  if (!course.thumbnail) warnings.push('Upload a course thumbnail');
  if (!course.modules.length) warnings.push('Add at least one module');
  if (course.totalLessons === 0) warnings.push('Add at least one lesson');
  return warnings;
};

const mapLesson = (lesson, { full, hasPreview = false }) => {
  const base = {
    id: lesson._id.toString(),
    title: lesson.title,
    type: lesson.type,
    order: lesson.order,
    duration: lesson.duration,
    isPreview: Boolean(lesson.isPreview),
  };
  if (full || lesson.isPreview) {
    base.videoUrl = lesson.videoUrl ?? null;
    base.content = lesson.content ?? '';
    base.resourceUrl = lesson.resourceUrl ?? null;
  } else {
    base.isLocked = true;
    base.resourceUrl = lesson.resourceUrl ?? null;
  }
  return base;
};

export const serializeListCourse = (course) => ({
  id: course._id.toString(),
  title: course.title,
  slug: course.slug,
  shortDescription: course.shortDescription,
  thumbnail: course.thumbnail,
  level: course.level,
  language: course.language,
  price: course.price,
  isFree: course.isFree,
  averageRating: course.averageRating,
  ratingCount: course.ratingCount,
  enrollmentCount: course.enrollmentCount,
  totalLessons: course.totalLessons,
  totalDuration: course.totalDuration,
  tags: course.tags,
  status: course.status,
  isApproved: course.isApproved,
  isFeatured: course.isFeatured,
  adminNote: course.adminNote ?? null,
  updatedAt: course.updatedAt,
  category: course.category
    ? { id: String(course.category._id ?? course.category), name: course.category.name, slug: course.category.slug }
    : null,
  instructor: course.instructor
    ? {
        id: String(course.instructor._id ?? course.instructor),
        name: course.instructor.name,
        avatar: course.instructor.avatar,
      }
    : null,
  createdAt: course.createdAt,
  publishedAt: course.publishedAt,
});

const serializeCourseDetail = (course, { canAccessFull, isEnrolled, myReview, isOwner, viewerRole }) => ({
  id: course._id.toString(),
  title: course.title,
  slug: course.slug,
  shortDescription: course.shortDescription,
  description: course.description,
  category: course.category
    ? { id: String(course.category._id ?? course.category), name: course.category.name, slug: course.category.slug }
    : null,
  subcategory: course.subcategory,
  level: course.level,
  language: course.language,
  tags: course.tags,
  requirements: course.requirements,
  outcomes: course.outcomes,
  price: course.price,
  isFree: course.isFree,
  thumbnail: course.thumbnail,
  promoVideoUrl: course.promoVideoUrl,
  instructor: course.instructor
    ? {
        id: String(course.instructor._id ?? course.instructor),
        name: course.instructor.name,
        avatar: course.instructor.avatar,
      }
    : null,
  status: course.status,
  isApproved: course.isApproved,
  isFeatured: course.isFeatured,
  averageRating: course.averageRating,
  ratingCount: course.ratingCount,
  enrollmentCount: course.enrollmentCount,
  totalLessons: course.totalLessons,
  totalDuration: course.totalDuration,
  isEnrolled,
  myReview,
  isOwner,
  canAccessFull,
  modules: (course.modules || []).map((m) => ({
    id: m._id.toString(),
    title: m.title,
    order: m.order,
    lessons: (m.lessons || []).map((l) => mapLesson(l, { full: canAccessFull })),
  })),
});

export const courseService = {
  async createCourse(instructorId, data) {
    const title = String(data.title || '').trim();
    if (!title) throw new AppError('Course title is required', 400);

    const category = data.category
      ? await categoryRepository.findById(data.category)
      : null;
    if (!category) throw new AppError('Please select a valid category', 400);

    const slug = await uniqueSlug(Course, title);
    const course = await courseRepository.create({
      title,
      slug,
      instructor: instructorId,
      category: category._id,
      subcategory: String(data.subcategory || '').trim(),
      shortDescription: String(data.shortDescription || '').trim(),
      description: data.description ?? '',
      level: data.level ?? 'beginner',
      language: data.language ?? 'English',
      tags: data.tags ?? [],
      requirements: data.requirements ?? [],
      outcomes: data.outcomes ?? [],
      isFree: data.isFree !== false,
      price: data.isFree !== false ? 0 : Math.max(0, Number(data.price) || 0),
      thumbnail: data.thumbnail ?? null,
      status: 'draft',
    });
    return serializeCourseDetail(
      await courseRepository.findByIdDetailed(course._id),
      { canAccessFull: true, isEnrolled: false, myReview: null, isOwner: true, viewerRole: 'instructor' }
    );
  },

  async updateCourse(userId, courseId, data, isAdmin = false) {
    const course = await courseRepository.findById(courseId);
    if (!course) throw new AppError('Course not found', 404);
    if (!canManage(course, userId, isAdmin)) {
      throw new AppError('You can only manage your own courses', 403);
    }

    if (data.category !== undefined) {
      const category = data.category
        ? await categoryRepository.findById(data.category)
        : null;
      if (!category) throw new AppError('Please select a valid category', 400);
      course.category = category._id;
    }
    if (data.title !== undefined) {
      const title = String(data.title).trim();
      if (!title) throw new AppError('Course title is required', 400);
      course.title = title;
      if (title !== course.title) course.slug = await uniqueSlug(Course, title, course._id);
    }

    const scalarFields = [
      'shortDescription',
      'description',
      'subcategory',
      'level',
      'language',
      'tags',
      'requirements',
      'outcomes',
      'thumbnail',
      'promoVideoUrl',
    ];
    for (const field of scalarFields) {
      if (data[field] !== undefined) course[field] = data[field];
    }
    if (data.isFree !== undefined) {
      course.isFree = Boolean(data.isFree);
      if (course.isFree) course.price = 0;
    }
    if (data.price !== undefined) {
      course.price = Math.max(0, Number(data.price) || 0);
      if (course.price > 0) course.isFree = false;
    }

    await course.save();
    return serializeCourseDetail(await courseRepository.findByIdDetailed(course._id), {
      canAccessFull: true,
      isEnrolled: false,
      myReview: null,
      isOwner: true,
      viewerRole: 'instructor',
    });
  },

  async deleteCourse(userId, courseId, isAdmin = false) {
    const course = await courseRepository.findById(courseId);
    if (!course) throw new AppError('Course not found', 404);
    if (!canManage(course, userId, isAdmin)) {
      throw new AppError('You can only manage your own courses', 403);
    }
    await Promise.all([
      Enrollment.deleteMany({ course: course._id }),
      Review.deleteMany({ course: course._id }),
      Wishlist.deleteMany({ course: course._id }),
      courseRepository.deleteById(course._id),
    ]);
  },

  async getMyCourses(userId, isAdmin = false) {
    const courses = isAdmin
      ? await courseRepository.listAll()
      : await courseRepository.listByInstructor(userId);
    return courses.map(serializeListCourse);
  },

  async getCourseById(userId, courseId, isAdmin = false) {
    const course = await courseRepository.findByIdDetailed(courseId);
    if (!course) throw new AppError('Course not found', 404);
    if (!canManage(course, userId, isAdmin)) {
      throw new AppError('You can only manage your own courses', 403);
    }
    return serializeCourseDetail(course, {
      canAccessFull: true,
      isEnrolled: false,
      myReview: null,
      isOwner: true,
      viewerRole: isAdmin ? 'admin' : 'instructor',
    });
  },

  async publishCourse(userId, courseId, isAdmin = false) {
    const course = await courseRepository.findById(courseId);
    if (!course) throw new AppError('Course not found', 404);
    if (!canManage(course, userId, isAdmin)) {
      throw new AppError('You can only manage your own courses', 403);
    }
    recomputeContentStats(course);
    const warnings = getPublishWarnings(course);
    if (warnings.length) {
      throw new AppError('Course is not ready to publish', 400, warnings.map((m) => ({ field: 'course', message: m })));
    }
    course.status = 'published';
    course.publishedAt = course.publishedAt ?? new Date();
    await course.save();
    return serializeCourseDetail(await courseRepository.findByIdDetailed(course._id), {
      canAccessFull: true,
      isEnrolled: false,
      myReview: null,
      isOwner: true,
      viewerRole: 'instructor',
    });
  },

  async listCourses(query) {
    const { page, limit, skip } = getPagination(query, { page: 1, limit: 12, maxLimit: 50 });
    const mongoQuery = buildPublicQuery(query);
    const sort = SORT_MAP[query.sort] || SORT_MAP.newest;
    const [items, total] = await Promise.all([
      courseRepository.listPublic(mongoQuery, sort, skip, limit),
      courseRepository.countPublic(mongoQuery),
    ]);
    const { data, pagination } = paginateResult(items.map(serializeListCourse), total, page, limit);
    return { courses: data, pagination };
  },

  async getCourseBySlug(slug, viewer = null) {
    const course = await courseRepository.findBySlugDetailed(slug);
    if (!course) throw new AppError('Course not found', 404);

    const owner = viewer ? isCourseOwner(course, viewer.id) : false;
    const admin = viewer?.role === 'admin';
    const visible = course.status === 'published' && course.isApproved;
    if (!visible && !owner && !admin) throw new AppError('Course not found', 404);

    let isEnrolled = false;
    let myReview = null;
    if (viewer) {
      if (!owner) isEnrolled = await enrollmentRepository.exists(viewer.id, course._id);
      myReview = await reviewRepository.findByCourseAndStudent(course._id, viewer.id);
    }

    const canAccessFull = owner || admin || isEnrolled;
    return serializeCourseDetail(course, {
      canAccessFull,
      isEnrolled,
      myReview: myReview ? reviewRepository.serialize(myReview) : null,
      isOwner: owner,
      viewerRole: viewer?.role ?? null,
    });
  },

  async getLearnCourse(userId, slug) {
    const course = await courseRepository.findBySlugDetailed(slug);
    if (!course) throw new AppError('Course not found', 404);
    const enrolled = await enrollmentRepository.findByStudentAndCourse(userId, course._id);
    if (!enrolled) {
      throw new AppError('Enroll in this course to start learning', 403);
    }
    const owner = isCourseOwner(course, userId);
    const courseData = serializeCourseDetail(course, {
      canAccessFull: true,
      isEnrolled: true,
      myReview: null,
      isOwner: owner,
      viewerRole: 'student',
    });
    return { course: courseData, enrollment: enrollmentRepository.serialize(enrolled) };
  },

  async addModule(userId, courseId, data, isAdmin = false) {
    const course = await this.requireManagedCourse(userId, courseId, isAdmin);
    const title = String(data.title || '').trim();
    if (!title) throw new AppError('Module title is required', 400);
    const module = course.modules.create({ title, order: course.modules.length });
    course.modules.push(module);
    recomputeContentStats(course);
    await course.save();
    return { id: module._id.toString(), title: module.title, order: module.order, lessons: [] };
  },

  async updateModule(userId, courseId, moduleId, data, isAdmin = false) {
    const course = await this.requireManagedCourse(userId, courseId, isAdmin);
    const module = course.modules.id(moduleId);
    if (!module) throw new AppError('Module not found', 404);
    const title = String(data.title || '').trim();
    if (!title) throw new AppError('Module title is required', 400);
    module.title = title;
    await course.save();
    return this.serializeModule(module);
  },

  async deleteModule(userId, courseId, moduleId, isAdmin = false) {
    const course = await this.requireManagedCourse(userId, courseId, isAdmin);
    const module = course.modules.id(moduleId);
    if (!module) throw new AppError('Module not found', 404);
    const removedLessonIds = (module.lessons || []).map((l) => l._id.toString());
    module.deleteOne();
    recomputeContentStats(course);
    await course.save();
    if (removedLessonIds.length) {
      await enrollmentRepository.removeLessons(course._id, removedLessonIds);
      await enrollmentRepository.recomputeProgress(course._id, course.totalLessons);
    }
  },

  async addLesson(userId, courseId, moduleId, data, isAdmin = false) {
    const course = await this.requireManagedCourse(userId, courseId, isAdmin);
    const module = course.modules.id(moduleId);
    if (!module) throw new AppError('Module not found', 404);
    const title = String(data.title || '').trim();
    if (!title) throw new AppError('Lesson title is required', 400);
    const lesson = module.lessons.create({
      title,
      type: data.type ?? 'video',
      order: module.lessons.length,
      duration: Math.max(0, Number(data.duration) || 0),
      videoUrl: data.videoUrl ?? null,
      content: data.content ?? '',
      resourceUrl: data.resourceUrl ?? null,
      isPreview: Boolean(data.isPreview),
    });
    module.lessons.push(lesson);
    recomputeContentStats(course);
    await course.save();
    return this.serializeLesson(lesson);
  },

  async updateLesson(userId, courseId, moduleId, lessonId, data, isAdmin = false) {
    const course = await this.requireManagedCourse(userId, courseId, isAdmin);
    const module = course.modules.id(moduleId);
    if (!module) throw new AppError('Module not found', 404);
    const lesson = module.lessons.id(lessonId);
    if (!lesson) throw new AppError('Lesson not found', 404);
    if (data.title !== undefined) {
      const title = String(data.title).trim();
      if (!title) throw new AppError('Lesson title is required', 400);
      lesson.title = title;
    }
    const fields = ['type', 'videoUrl', 'content', 'resourceUrl'];
    for (const field of fields) {
      if (data[field] !== undefined) lesson[field] = data[field];
    }
    if (data.duration !== undefined) lesson.duration = Math.max(0, Number(data.duration) || 0);
    if (data.isPreview !== undefined) lesson.isPreview = Boolean(data.isPreview);
    recomputeContentStats(course);
    await course.save();
    return this.serializeLesson(lesson);
  },

  async deleteLesson(userId, courseId, moduleId, lessonId, isAdmin = false) {
    const course = await this.requireManagedCourse(userId, courseId, isAdmin);
    const module = course.modules.id(moduleId);
    if (!module) throw new AppError('Module not found', 404);
    const lesson = module.lessons.id(lessonId);
    if (!lesson) throw new AppError('Lesson not found', 404);
    lesson.deleteOne();
    recomputeContentStats(course);
    await course.save();
    await enrollmentRepository.removeLessons(course._id, [lessonId]);
    await enrollmentRepository.recomputeProgress(course._id, course.totalLessons);
  },

  async requireManagedCourse(userId, courseId, isAdmin) {
    const course = await courseRepository.findById(courseId);
    if (!course) throw new AppError('Course not found', 404);
    if (!canManage(course, userId, isAdmin)) {
      throw new AppError('You can only manage your own courses', 403);
    }
    return course;
  },

  serializeModule(module) {
    return {
      id: module._id.toString(),
      title: module.title,
      order: module.order,
      lessons: (module.lessons || []).map((l) => this.serializeLesson(l)),
    };
  },

  serializeLesson(lesson) {
    return {
      id: lesson._id.toString(),
      title: lesson.title,
      type: lesson.type,
      order: lesson.order,
      duration: lesson.duration,
      videoUrl: lesson.videoUrl ?? null,
      content: lesson.content ?? '',
      resourceUrl: lesson.resourceUrl ?? null,
      isPreview: Boolean(lesson.isPreview),
    };
  },
};
