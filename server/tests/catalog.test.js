import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { authService } from '../src/features/auth/auth.service.js';
import { categoryService } from '../src/features/categories/category.service.js';
import { courseService } from '../src/features/courses/course.service.js';
import Category from '../src/features/categories/category.model.js';
import Course from '../src/features/courses/course.model.js';
import Enrollment from '../src/features/enrollments/enrollment.model.js';
import Review from '../src/features/reviews/review.model.js';
import Wishlist from '../src/features/wishlist/wishlist.model.js';
import User from '../src/models/user.model.js';

let mongoServer;

const register = async (overrides = {}) => {
  const { approved, ...payload } = {
    name: 'Test User',
    email: 'user@example.com',
    password: 'Password123',
    role: 'student',
    ...overrides,
  };
  const { user, tokens } = await authService.register(payload);
  if (user.role === 'instructor' && approved !== false) {
    await User.findByIdAndUpdate(user.id, { isInstructorApproved: true });
    user.isInstructorApproved = true;
  }
  return { user, token: tokens.accessToken };
};

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

const buildPublishedCourse = async (
  instructorId,
  categoryId,
  { title = 'Test Course', isFree = true, price = 0 } = {}
) => {
  const course = await courseService.createCourse(instructorId, {
    title,
    category: categoryId,
    shortDescription: 'A short description of the course.',
    description: 'A longer description of the course.',
    thumbnail: 'https://example.com/thumb.jpg',
    isFree,
    price,
  });
  const module = await courseService.addModule(instructorId, course.id, { title: 'Module 1' });
  await courseService.addLesson(instructorId, course.id, module.id, {
    title: 'Lesson 1',
    type: 'video',
    duration: 100,
  });
  await courseService.addLesson(instructorId, course.id, module.id, {
    title: 'Lesson 2',
    type: 'text',
    duration: 60,
  });
  const published = await courseService.publishCourse(instructorId, course.id);
  await Course.findByIdAndUpdate(published.id, { isApproved: true });
  return published;
};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await connectDB(mongoServer.getUri('lms-test'));
});

afterAll(async () => {
  await disconnectDB();
  await mongoServer.stop();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Course.deleteMany({}),
    Enrollment.deleteMany({}),
    Review.deleteMany({}),
    Wishlist.deleteMany({}),
  ]);
});

describe('Categories', () => {
  let admin;
  let student;
  let category;

  beforeEach(async () => {
    admin = await register({ role: 'admin', email: 'admin@example.com' });
    student = await register({ email: 'student@example.com' });
    category = await categoryService.create({ name: 'Development', subcategories: ['Web', 'Backend'] });
  });

  it('lists categories publicly', async () => {
    const res = await request(app).get('/api/categories');
    expect(res.status).toBe(200);
    expect(res.body.data.categories).toHaveLength(1);
    expect(res.body.data.categories[0].name).toBe('Development');
    expect(res.body.data.categories[0].subcategories).toHaveLength(2);
  });

  it('blocks non-admins from creating a category', async () => {
    const res = await request(app)
      .post('/api/categories')
      .set(bearer(student.token))
      .send({ name: 'Design' });
    expect(res.status).toBe(403);
  });

  it('lets an admin create a category', async () => {
    const res = await request(app)
      .post('/api/categories')
      .set(bearer(admin.token))
      .send({ name: 'Design', color: '#ec4899' });
    expect(res.status).toBe(201);
    expect(res.body.data.category.slug).toBe('design');
  });

  it('allows admins to update a category', async () => {
    const res = await request(app)
      .patch(`/api/categories/${category.id}`)
      .set(bearer(admin.token))
      .send({ description: 'All things software.' });
    expect(res.status).toBe(200);
    expect(res.body.data.category.description).toBe('All things software.');
  });
});

describe('Course management', () => {
  let instructor;
  let student;
  let otherInstructor;
  let category;

  beforeEach(async () => {
    instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    otherInstructor = await register({ role: 'instructor', email: 'instructor2@example.com' });
    student = await register({ email: 'student@example.com' });
    category = await categoryService.create({ name: 'Development' });
  });

  it('blocks students from creating courses', async () => {
    const res = await request(app)
      .post('/api/instructor/courses')
      .set(bearer(student.token))
      .send({ title: 'My Course', category: category.id });
    expect(res.status).toBe(403);
  });

  it('blocks instructors who have not been approved yet', async () => {
    const pending = await register({ role: 'instructor', email: 'pending@example.com', approved: false });

    const create = await request(app)
      .post('/api/instructor/courses')
      .set(bearer(pending.token))
      .send({ title: 'Not Yet', category: category.id });
    expect(create.status).toBe(403);

    const dashboard = await request(app)
      .get('/api/instructor/dashboard')
      .set(bearer(pending.token));
    expect(dashboard.status).toBe(403);
  });

  it('creates a draft course as an instructor', async () => {
    const res = await request(app)
      .post('/api/instructor/courses')
      .set(bearer(instructor.token))
      .send({ title: 'My Course', category: category.id });
    expect(res.status).toBe(201);
    expect(res.body.data.course.status).toBe('draft');
    expect(res.body.data.course.slug).toBe('my-course');
  });

  it('validates category on course creation', async () => {
    const res = await request(app)
      .post('/api/instructor/courses')
      .set(bearer(instructor.token))
      .send({ title: 'My Course', category: '000000000000000000000000' });
    expect(res.status).toBe(400);
  });

  it('adds modules and lessons to a course', async () => {
    const course = await courseService.createCourse(instructor.user.id, {
      title: 'Build a Course',
      category: category.id,
    });

    const moduleRes = await request(app)
      .post(`/api/instructor/courses/${course.id}/modules`)
      .set(bearer(instructor.token))
      .send({ title: 'Intro' });
    expect(moduleRes.status).toBe(201);
    expect(moduleRes.body.data.module.title).toBe('Intro');

    const lessonRes = await request(app)
      .post(`/api/instructor/courses/${course.id}/modules/${moduleRes.body.data.module.id}/lessons`)
      .set(bearer(instructor.token))
      .send({ title: 'Hello', type: 'video', duration: 120 });
    expect(lessonRes.status).toBe(201);
    expect(lessonRes.body.data.lesson.title).toBe('Hello');
  });

  it('prevents instructors from editing courses they do not own', async () => {
    const course = await courseService.createCourse(instructor.user.id, {
      title: 'Owned Course',
      category: category.id,
    });
    const res = await request(app)
      .patch(`/api/instructor/courses/${course.id}`)
      .set(bearer(otherInstructor.token))
      .send({ shortDescription: 'Hacked' });
    expect(res.status).toBe(403);
  });

  it('publishes a complete course', async () => {
    const course = await courseService.createCourse(instructor.user.id, {
      title: 'Publishable',
      category: category.id,
      shortDescription: 'Short desc',
      thumbnail: 'https://example.com/thumb.jpg',
      isFree: true,
    });
    const module = await courseService.addModule(instructor.user.id, course.id, { title: 'M1' });
    await courseService.addLesson(instructor.user.id, course.id, module.id, { title: 'L1' });

    const res = await request(app)
      .post(`/api/instructor/courses/${course.id}/publish`)
      .set(bearer(instructor.token));
    expect(res.status).toBe(200);
    expect(res.body.data.course.status).toBe('published');
  });

  it('rejects publishing an incomplete course with warnings', async () => {
    const course = await courseService.createCourse(instructor.user.id, {
      title: 'Incomplete',
      category: category.id,
    });
    const res = await request(app)
      .post(`/api/instructor/courses/${course.id}/publish`)
      .set(bearer(instructor.token));
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('lists the instructor own courses', async () => {
    await buildPublishedCourse(instructor.user.id, category.id);
    const res = await request(app)
      .get('/api/instructor/courses')
      .set(bearer(instructor.token));
    expect(res.status).toBe(200);
    expect(res.body.data.courses).toHaveLength(1);
  });
});

describe('Public catalog', () => {
  let instructor;
  let student;
  let category;
  let published;

  beforeEach(async () => {
    instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    student = await register({ email: 'student@example.com' });
    category = await categoryService.create({ name: 'Development' });
    published = await buildPublishedCourse(instructor.user.id, category.id, { title: 'Visible Course' });
    await courseService.createCourse(instructor.user.id, { title: 'Hidden Draft', category: category.id });
  });

  it('lists only published and approved courses', async () => {
    const res = await request(app).get('/api/courses');
    expect(res.status).toBe(200);
    expect(res.body.data.courses).toHaveLength(1);
    expect(res.body.data.courses[0].title).toBe('Visible Course');
  });

  it('filters courses by search query', async () => {
    const res = await request(app).get('/api/courses?q=visible');
    expect(res.body.data.courses).toHaveLength(1);
  });

  it('shows locked lessons to anonymous viewers', async () => {
    const res = await request(app).get(`/api/courses/${published.slug}`);
    expect(res.status).toBe(200);
    expect(res.body.data.course.canAccessFull).toBe(false);
    expect(res.body.data.course.modules[0].lessons[0].isLocked).toBe(true);
    expect(res.body.data.course.modules[0].lessons[0].videoUrl).toBeUndefined();
  });

  it('returns 404 for draft courses to the public', async () => {
    const res = await request(app).get('/api/courses/hidden-draft');
    expect(res.status).toBe(404);
  });
});

describe('Enrollments and progress', () => {
  let instructor;
  let student;
  let category;
  let freeCourse;
  let paidCourse;

  beforeEach(async () => {
    instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    student = await register({ email: 'student@example.com' });
    category = await categoryService.create({ name: 'Development' });
    freeCourse = await buildPublishedCourse(instructor.user.id, category.id, {
      title: 'Free Course',
      isFree: true,
    });
    paidCourse = await buildPublishedCourse(instructor.user.id, category.id, {
      title: 'Paid Course',
      isFree: false,
      price: 19.99,
    });
  });

  it('enrolls a student into a free course', async () => {
    const res = await request(app)
      .post('/api/enrollments')
      .set(bearer(student.token))
      .send({ courseId: freeCourse.id });
    expect(res.status).toBe(201);
    expect(res.body.data.enrollment.progressPercent).toBe(0);
  });

  it('rejects paid courses until payments land (402)', async () => {
    const res = await request(app)
      .post('/api/enrollments')
      .set(bearer(student.token))
      .send({ courseId: paidCourse.id });
    expect(res.status).toBe(402);
  });

  it('does not create duplicate enrollments', async () => {
    const first = await request(app)
      .post('/api/enrollments')
      .set(bearer(student.token))
      .send({ courseId: freeCourse.id });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post('/api/enrollments')
      .set(bearer(student.token))
      .send({ courseId: freeCourse.id });
    expect(second.status).toBe(201);
    const count = await Enrollment.countDocuments({ student: student.user.id });
    expect(count).toBe(1);
  });

  it('tracks lesson completion and progress percent', async () => {
    const course = await Course.findOne({ slug: freeCourse.slug });
    const lessonIds = course.modules[0].lessons.map((l) => l._id.toString());

    await request(app)
      .post('/api/enrollments')
      .set(bearer(student.token))
      .send({ courseId: freeCourse.id });

    const res = await request(app)
      .patch(`/api/enrollments/${freeCourse.id}/progress`)
      .set(bearer(student.token))
      .send({ lessonId: lessonIds[0] });
    expect(res.status).toBe(200);
    expect(res.body.data.enrollment.progressPercent).toBe(50);
    expect(res.body.data.enrollment.completedLessons).toHaveLength(1);
  });

  it('rejects progress updates for lessons outside the course', async () => {
    const res = await request(app)
      .patch(`/api/enrollments/${freeCourse.id}/progress`)
      .set(bearer(student.token))
      .send({ lessonId: '000000000000000000000000' });
    expect(res.status).toBe(404);
  });

  it('lists my enrollments', async () => {
    await request(app)
      .post('/api/enrollments')
      .set(bearer(student.token))
      .send({ courseId: freeCourse.id });

    const res = await request(app).get('/api/enrollments').set(bearer(student.token));
    expect(res.status).toBe(200);
    expect(res.body.data.enrollments).toHaveLength(1);
    expect(res.body.data.enrollments[0].course.title).toBe('Free Course');
  });
});

describe('Learning view', () => {
  let instructor;
  let student;
  let category;
  let course;

  beforeEach(async () => {
    instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    student = await register({ email: 'student@example.com' });
    category = await categoryService.create({ name: 'Development' });
    course = await buildPublishedCourse(instructor.user.id, category.id);
  });

  it('gives enrolled students full lesson access in the learning view', async () => {
    await request(app)
      .post('/api/enrollments')
      .set(bearer(student.token))
      .send({ courseId: course.id });

    const res = await request(app)
      .get(`/api/courses/learn/${course.slug}`)
      .set(bearer(student.token));
    expect(res.status).toBe(200);
    expect(res.body.data.course.canAccessFull).toBe(true);
    expect(res.body.data.course.modules[0].lessons[0].videoUrl).toBeDefined();
    expect(res.body.data.enrollment.progressPercent).toBe(0);
  });

  it('blocks the learning view for non-enrolled students', async () => {
    const res = await request(app)
      .get(`/api/courses/learn/${course.slug}`)
      .set(bearer(student.token));
    expect(res.status).toBe(403);
  });
});

describe('Reviews', () => {
  let instructor;
  let student;
  let category;
  let course;

  beforeEach(async () => {
    instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    student = await register({ email: 'student@example.com' });
    category = await categoryService.create({ name: 'Development' });
    course = await buildPublishedCourse(instructor.user.id, category.id);
  });

  it('blocks reviews from non-enrolled students', async () => {
    const res = await request(app)
      .post(`/api/courses/${course.id}/reviews`)
      .set(bearer(student.token))
      .send({ rating: 5, comment: 'Great!' });
    expect(res.status).toBe(403);
  });

  it('lets an enrolled student review and updates the average rating', async () => {
    await request(app)
      .post('/api/enrollments')
      .set(bearer(student.token))
      .send({ courseId: course.id });

    const res = await request(app)
      .post(`/api/courses/${course.id}/reviews`)
      .set(bearer(student.token))
      .send({ rating: 5, comment: 'Loved it' });
    expect(res.status).toBe(201);
    expect(res.body.data.review.rating).toBe(5);

    const stored = await Course.findById(course.id);
    expect(stored.averageRating).toBe(5);
    expect(stored.ratingCount).toBe(1);
  });

  it('upserts the review for the same student', async () => {
    await request(app)
      .post('/api/enrollments')
      .set(bearer(student.token))
      .send({ courseId: course.id });

    await request(app)
      .post(`/api/courses/${course.id}/reviews`)
      .set(bearer(student.token))
      .send({ rating: 3, comment: 'Meh' });
    const res = await request(app)
      .post(`/api/courses/${course.id}/reviews`)
      .set(bearer(student.token))
      .send({ rating: 4, comment: 'Better' });

    expect(res.status).toBe(201);
    const count = await Review.countDocuments({ student: student.user.id, course: course.id });
    expect(count).toBe(1);
    expect(res.body.data.review.rating).toBe(4);
  });

  it('lists reviews publicly', async () => {
    const res = await request(app).get(`/api/courses/${course.id}/reviews`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });
});

describe('Wishlist', () => {
  let instructor;
  let student;
  let category;
  let course;

  beforeEach(async () => {
    instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    student = await register({ email: 'student@example.com' });
    category = await categoryService.create({ name: 'Development' });
    course = await buildPublishedCourse(instructor.user.id, category.id);
  });

  it('adds, lists and removes courses from the wishlist', async () => {
    const add = await request(app)
      .post(`/api/wishlist/${course.id}`)
      .set(bearer(student.token));
    expect(add.status).toBe(201);

    const list = await request(app).get('/api/wishlist').set(bearer(student.token));
    expect(list.status).toBe(200);
    expect(list.body.data.items).toHaveLength(1);
    expect(list.body.data.items[0].course.id).toBe(course.id);

    const remove = await request(app)
      .delete(`/api/wishlist/${course.id}`)
      .set(bearer(student.token));
    expect(remove.status).toBe(200);

    const after = await request(app).get('/api/wishlist').set(bearer(student.token));
    expect(after.body.data.items).toHaveLength(0);
  });

  it('rejects wishlisting a non-existent course', async () => {
    const res = await request(app)
      .post('/api/wishlist/000000000000000000000000')
      .set(bearer(student.token));
    expect(res.status).toBe(404);
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/wishlist');
    expect(res.status).toBe(401);
  });
});

describe('Dashboards', () => {
  let instructor;
  let student;
  let category;
  let course;

  beforeEach(async () => {
    instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    student = await register({ email: 'student@example.com' });
    category = await categoryService.create({ name: 'Development' });
    course = await buildPublishedCourse(instructor.user.id, category.id);
    await request(app)
      .post('/api/enrollments')
      .set(bearer(student.token))
      .send({ courseId: course.id });
  });

  it('returns student dashboard stats', async () => {
    const res = await request(app)
      .get('/api/student/dashboard')
      .set(bearer(student.token));
    expect(res.status).toBe(200);
    expect(res.body.data.stats.totalEnrolled).toBe(1);
    expect(res.body.data.continueLearning).toHaveLength(1);
  });

  it('returns instructor dashboard stats', async () => {
    const res = await request(app)
      .get('/api/instructor/dashboard')
      .set(bearer(instructor.token));
    expect(res.status).toBe(200);
    expect(res.body.data.stats.totalCourses).toBe(1);
    expect(res.body.data.stats.publishedCourses).toBe(1);
    expect(res.body.data.stats.totalEnrollments).toBe(1);
    expect(res.body.data.courses).toHaveLength(1);
  });

  it('blocks students from the instructor dashboard', async () => {
    const res = await request(app)
      .get('/api/instructor/dashboard')
      .set(bearer(student.token));
    expect(res.status).toBe(403);
  });
});
