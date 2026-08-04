import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { authService } from '../src/features/auth/auth.service.js';
import { categoryService } from '../src/features/categories/category.service.js';
import { courseService } from '../src/features/courses/course.service.js';
import { enrollmentService } from '../src/features/enrollments/enrollment.service.js';
import Category from '../src/features/categories/category.model.js';
import Course from '../src/features/courses/course.model.js';
import Enrollment from '../src/features/enrollments/enrollment.model.js';
import Order from '../src/features/payments/order.model.js';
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

const buildPendingCourse = async (
  instructorId,
  categoryId,
  { title = 'Pending Course', isFree = true, price = 0 } = {}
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
  return courseService.publishCourse(instructorId, course.id);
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
    Order.deleteMany({}),
  ]);
});

describe('Admin - access control', () => {
  it('blocks non-admins from admin routes', async () => {
    const student = await register({ email: 'student@example.com' });
    const instructor = await register({ role: 'instructor', email: 'instructor@example.com' });

    const studentRes = await request(app)
      .get('/api/admin/courses')
      .set(bearer(student.token));
    expect(studentRes.status).toBe(403);

    const instructorRes = await request(app)
      .get('/api/admin/dashboard')
      .set(bearer(instructor.token));
    expect(instructorRes.status).toBe(403);
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/admin/courses');
    expect(res.status).toBe(401);
  });
});

describe('Admin - course moderation', () => {
  let admin;
  let instructor;
  let category;

  beforeEach(async () => {
    admin = await register({ role: 'admin', email: 'admin@example.com' });
    instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    category = await categoryService.create({ name: 'Development' });
  });

  it('lists all courses including drafts with pagination and filters', async () => {
    const published = await buildPendingCourse(instructor.user.id, category.id, { title: 'Alpha Course' });
    await courseService.createCourse(instructor.user.id, {
      title: 'Hidden Draft',
      category: category.id,
      shortDescription: 'Draft',
    });

    const all = await request(app).get('/api/admin/courses').set(bearer(admin.token));
    expect(all.status).toBe(200);
    expect(all.body.data.courses).toHaveLength(2);
    expect(all.body.data.pagination.total).toBe(2);

    const pending = await request(app)
      .get('/api/admin/courses?status=published&isApproved=false')
      .set(bearer(admin.token));
    expect(pending.status).toBe(200);
    expect(pending.body.data.courses).toHaveLength(1);
    expect(pending.body.data.courses[0].id).toBe(published.id);
    expect(pending.body.data.courses[0].isApproved).toBe(false);

    const search = await request(app)
      .get('/api/admin/courses?q=alpha')
      .set(bearer(admin.token));
    expect(search.body.data.courses).toHaveLength(1);
  });

  it('approves a course and makes it publicly visible', async () => {
    const course = await buildPendingCourse(instructor.user.id, category.id, { title: 'To Approve' });

    const hidden = await request(app).get(`/api/courses/${course.slug}`);
    expect(hidden.status).toBe(404);

    const res = await request(app)
      .patch(`/api/admin/courses/${course.id}/approval`)
      .set(bearer(admin.token))
      .send({ approved: true });
    expect(res.status).toBe(200);
    expect(res.body.data.course.isApproved).toBe(true);
    expect(res.body.data.course.status).toBe('published');

    const visible = await request(app).get(`/api/courses/${course.slug}`);
    expect(visible.status).toBe(200);
  });

  it('rejects a course, clears featured and records the note', async () => {
    const course = await buildPendingCourse(instructor.user.id, category.id, { title: 'Reject Me' });
    await request(app)
      .patch(`/api/admin/courses/${course.id}/approval`)
      .set(bearer(admin.token))
      .send({ approved: true });
    await request(app)
      .patch(`/api/admin/courses/${course.id}/feature`)
      .set(bearer(admin.token))
      .send({ featured: true });

    const res = await request(app)
      .patch(`/api/admin/courses/${course.id}/approval`)
      .set(bearer(admin.token))
      .send({ approved: false, note: 'Missing outcomes' });
    expect(res.status).toBe(200);
    expect(res.body.data.course.isApproved).toBe(false);
    expect(res.body.data.course.isFeatured).toBe(false);
    expect(res.body.data.course.adminNote).toBe('Missing outcomes');
    expect(res.body.data.course.status).toBe('published');

    const publicView = await request(app).get(`/api/courses/${course.slug}`);
    expect(publicView.status).toBe(404);

    const ownerView = await request(app)
      .get(`/api/instructor/courses/${course.id}`)
      .set(bearer(instructor.token));
    expect(ownerView.status).toBe(200);
  });

  it('validates the course id', async () => {
    const res = await request(app)
      .patch('/api/admin/courses/not-an-id/approval')
      .set(bearer(admin.token))
      .send({ approved: true });
    expect(res.status).toBe(400);
  });

  it('features a course', async () => {
    const course = await buildPendingCourse(instructor.user.id, category.id, { title: 'Feature Me' });
    await request(app)
      .patch(`/api/admin/courses/${course.id}/approval`)
      .set(bearer(admin.token))
      .send({ approved: true });

    const res = await request(app)
      .patch(`/api/admin/courses/${course.id}/feature`)
      .set(bearer(admin.token))
      .send({ featured: true });
    expect(res.status).toBe(200);
    expect(res.body.data.course.isFeatured).toBe(true);

    const off = await request(app)
      .patch(`/api/admin/courses/${course.id}/feature`)
      .set(bearer(admin.token))
      .send({ featured: false });
    expect(off.status).toBe(200);
    expect(off.body.data.course.isFeatured).toBe(false);
  });

  it('refuses to feature a course that is not published and approved', async () => {
    const course = await buildPendingCourse(instructor.user.id, category.id, { title: 'Not Ready' });
    const res = await request(app)
      .patch(`/api/admin/courses/${course.id}/feature`)
      .set(bearer(admin.token))
      .send({ featured: true });
    expect(res.status).toBe(400);
  });
});

describe('Admin - user management', () => {
  let admin;

  beforeEach(async () => {
    admin = await register({ role: 'admin', email: 'admin@example.com' });
  });

  it('lists users with role filter, search and safety fields', async () => {
    await register({ email: 'alice@example.com', name: 'Alice Alpha' });
    await register({ role: 'instructor', email: 'bob@example.com', name: 'Bob Builder' });

    const all = await request(app).get('/api/admin/users').set(bearer(admin.token));
    expect(all.status).toBe(200);
    expect(all.body.data.users.length).toBe(3);
    expect(all.body.data.users[0]).toHaveProperty('isActive');
    expect(all.body.data.users[0]).toHaveProperty('isInstructorApproved');
    expect(all.body.data.users[0]).toHaveProperty('isVerified');
    expect(all.body.data.users[0]).not.toHaveProperty('password');

    const instructors = await request(app)
      .get('/api/admin/users?role=instructor')
      .set(bearer(admin.token));
    expect(instructors.body.data.users).toHaveLength(1);
    expect(instructors.body.data.users[0].email).toBe('bob@example.com');

    const search = await request(app)
      .get('/api/admin/users?q=alice')
      .set(bearer(admin.token));
    expect(search.body.data.users).toHaveLength(1);
    expect(search.body.data.users[0].name).toBe('Alice Alpha');
  });

  it('surfaces pending instructor applications', async () => {
    await register({ role: 'instructor', email: 'pending@example.com', approved: false });

    const res = await request(app)
      .get('/api/admin/users?role=instructor&isInstructorApproved=false')
      .set(bearer(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.data.users).toHaveLength(1);
    expect(res.body.data.users[0].email).toBe('pending@example.com');
    expect(res.body.data.users[0].isInstructorApproved).toBe(false);
  });

  it('updates a user role and instructor approval', async () => {
    const target = await register({ email: 'target@example.com' });

    const promote = await request(app)
      .patch(`/api/admin/users/${target.user.id}`)
      .set(bearer(admin.token))
      .send({ role: 'instructor', isInstructorApproved: true });
    expect(promote.status).toBe(200);
    expect(promote.body.data.user.role).toBe('instructor');
    expect(promote.body.data.user.isInstructorApproved).toBe(true);

    const stored = await User.findById(target.user.id);
    expect(stored.role).toBe('instructor');
    expect(stored.isInstructorApproved).toBe(true);
  });

  it('deactivates a user and blocks their next request', async () => {
    const target = await register({ email: 'victim@example.com' });

    const res = await request(app)
      .patch(`/api/admin/users/${target.user.id}`)
      .set(bearer(admin.token))
      .send({ isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.data.user.isActive).toBe(false);

    const blocked = await request(app).get('/api/auth/me').set(bearer(target.token));
    expect(blocked.status).toBe(401);
    expect(blocked.body.message).toMatch(/deactivated/i);
  });

  it('blocks an admin from demoting or deactivating themselves', async () => {
    const demote = await request(app)
      .patch(`/api/admin/users/${admin.user.id}`)
      .set(bearer(admin.token))
      .send({ role: 'student' });
    expect(demote.status).toBe(400);

    const deactivate = await request(app)
      .patch(`/api/admin/users/${admin.user.id}`)
      .set(bearer(admin.token))
      .send({ isActive: false });
    expect(deactivate.status).toBe(400);
  });

  it('returns 404 for an unknown user', async () => {
    const res = await request(app)
      .patch('/api/admin/users/000000000000000000000000')
      .set(bearer(admin.token))
      .send({ role: 'instructor' });
    expect(res.status).toBe(404);
  });
});

describe('Admin - dashboard', () => {
  it('returns admin dashboard stats', async () => {
    const admin = await register({ role: 'admin', email: 'admin@example.com' });
    const instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    const student = await register({ email: 'student@example.com' });
    const category = await categoryService.create({ name: 'Development' });
    const course = await buildPendingCourse(instructor.user.id, category.id, {
      title: 'Revenue Course',
      isFree: false,
      price: 19.99,
    });

    const pending = await request(app).get('/api/admin/dashboard').set(bearer(admin.token));
    expect(pending.status).toBe(200);
    expect(pending.body.data.stats.totalUsers).toBe(3);
    expect(pending.body.data.stats.totalInstructors).toBe(1);
    expect(pending.body.data.stats.totalCourses).toBe(1);
    expect(pending.body.data.stats.publishedCourses).toBe(1);
    expect(pending.body.data.stats.pendingApprovals).toBe(1);
    expect(pending.body.data.stats.totalRevenue).toBe(0);
    expect(pending.body.data.pendingCourses).toHaveLength(1);

    await request(app)
      .patch(`/api/admin/courses/${course.id}/approval`)
      .set(bearer(admin.token))
      .send({ approved: true });

    const paidOrder = await Order.create({
      student: student.user.id,
      course: course.id,
      amount: 19.99,
      currency: 'usd',
      status: 'paid',
      provider: 'stripe',
    });
    await enrollmentService.enrollPaid(student.user.id, course.id, { orderId: paidOrder._id });
    await Order.create({
      student: student.user.id,
      course: course.id,
      amount: 5,
      currency: 'usd',
      status: 'refunded',
      provider: 'stripe',
    });

    const res = await request(app).get('/api/admin/dashboard').set(bearer(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.data.stats.pendingApprovals).toBe(0);
    expect(res.body.data.stats.totalEnrollments).toBe(1);
    expect(res.body.data.stats.ordersCount).toBe(1);
    expect(res.body.data.stats.totalRevenue).toBeCloseTo(14.99, 2);
    expect(res.body.data.recentUsers).toHaveLength(3);
    const roles = res.body.data.usersByRole;
    expect(roles.labels).toContain('admin');
    expect(roles.labels).toContain('instructor');
    expect(roles.labels).toContain('student');
    expect(roles.data).toHaveLength(3);
  });
});