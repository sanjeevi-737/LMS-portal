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
import User from '../src/models/user.model.js';
import Order from '../src/features/payments/order.model.js';
import Enrollment from '../src/features/enrollments/enrollment.model.js';
import AuditLog from '../src/features/admin/audit-log.model.js';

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

const buildPendingCourse = async (instructorId, categoryId, overrides = {}) => {
  const course = await courseService.createCourse(instructorId, {
    title: 'Pending Course',
    category: categoryId,
    shortDescription: 'A short description of the course.',
    description: 'A longer description of the course.',
    thumbnail: 'https://example.com/thumb.jpg',
    ...overrides,
  });
  const module = await courseService.addModule(instructorId, course.id, { title: 'Module 1' });
  await courseService.addLesson(instructorId, course.id, module.id, {
    title: 'Lesson 1',
    type: 'video',
    duration: 100,
  });
  return courseService.publishCourse(instructorId, course.id);
};

const seedPaidOrders = async (studentId, courseId, { amount = 50, daysAgo = 1 } = {}) => {
  const order = await Order.create({
    student: studentId,
    course: courseId,
    instructor: null,
    amount,
    currency: 'usd',
    status: 'paid',
    paymentId: `pi_test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  });
  await Order.collection.updateOne(
    { _id: order._id },
    { $set: { createdAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000) } }
  );
  return order;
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
    AuditLog.deleteMany({}),
  ]);
});

describe('Admin - analytics dashboard', () => {
  it('returns revenueByDay for the last 30 days and top courses by revenue', async () => {
    const admin = await register({ role: 'admin', email: 'admin@example.com' });
    const instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    const student = await register({ email: 'student@example.com' });
    const category = await categoryService.create({ name: 'Development' });

    const top = await buildPendingCourse(instructor.user.id, category.id, { title: 'Top Course', price: 50 });
    await request(app)
      .patch(`/api/admin/courses/${top.id}/approval`)
      .set(bearer(admin.token))
      .send({ approved: true });
    const small = await buildPendingCourse(instructor.user.id, category.id, { title: 'Small Course', price: 10 });
    await request(app)
      .patch(`/api/admin/courses/${small.id}/approval`)
      .set(bearer(admin.token))
      .send({ approved: true });

    const orderTop = await seedPaidOrders(student.user.id, top.id, { amount: 50, daysAgo: 1 });
    await enrollmentService.enrollPaid(student.user.id, top.id, { orderId: orderTop._id });
    const orderSmall = await seedPaidOrders(student.user.id, small.id, { amount: 10, daysAgo: 31 });
    await enrollmentService.enrollPaid(student.user.id, small.id, { orderId: orderSmall._id });

    const res = await request(app).get('/api/admin/dashboard').set(bearer(admin.token));
    expect(res.status).toBe(200);

    // 30-day window only includes the recent order (31-day-old order is excluded)
    expect(res.body.data.revenueByDay.labels).toHaveLength(30);
    expect(res.body.data.revenueByDay.data).toHaveLength(30);
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const yesterdayIndex = res.body.data.revenueByDay.labels.indexOf(yesterday);
    expect(yesterdayIndex).toBeGreaterThanOrEqual(0);
    expect(res.body.data.revenueByDay.data[yesterdayIndex]).toBe(50);

    // topCourses is all-time: both orders qualify, highest revenue first
    expect(res.body.data.topCourses).toHaveLength(2);
    expect(res.body.data.topCourses[0].title).toBe('Top Course');
    expect(res.body.data.topCourses[0].revenue).toBe(50);
    expect(res.body.data.topCourses[0].enrollments).toBeGreaterThan(0);
    expect(res.body.data.topCourses[1].title).toBe('Small Course');
    expect(res.body.data.topCourses[1].revenue).toBe(10);
  });
});

describe('Admin - CSV export', () => {
  it('exports courses.csv with headers and escaped fields', async () => {
    const admin = await register({ role: 'admin', email: 'admin@example.com' });
    const instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    const category = await categoryService.create({ name: 'Development' });
    await buildPendingCourse(instructor.user.id, category.id, { title: 'CSV, "Quoted" Course' });

    const res = await request(app).get('/api/admin/export/courses.csv').set(bearer(admin.token));
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-disposition']).toContain('courses.csv');

    const text = res.text;
    const firstLine = text.split('\n')[0];
    expect(firstLine).toContain('id,title');
    expect(firstLine).toContain('instructorEmail');
expect(firstLine).toContain('status,isApproved');
    expect(text).toContain('"CSV, ""Quoted"" Course"');
  });

  it('exports users.csv with headers and role column', async () => {
    const admin = await register({ role: 'admin', email: 'admin@example.com' });
    await register({ role: 'instructor', email: 'instructor@example.com' });
    await register({ role: 'student', email: 'student@example.com' });

    const res = await request(app).get('/api/admin/export/users.csv').set(bearer(admin.token));
    expect(res.status).toBe(200);
    const firstLine = res.text.split('\n')[0];
    expect(firstLine).toContain('id,name,email,role');
  });

  it('rejects CSV export without admin role', async () => {
    const student = await register({ email: 'student@example.com' });
    const res = await request(app).get('/api/admin/export/users.csv').set(bearer(student.token));
    expect(res.status).toBe(403);
  });
});

describe('Admin - audit log', () => {
  it('records audit entries and lists them with populated admin', async () => {
    const admin = await register({ role: 'admin', email: 'admin@example.com' });
    const instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    const category = await categoryService.create({ name: 'Development' });
    const course = await buildPendingCourse(instructor.user.id, category.id, { title: 'Audit Me' });

    await request(app)
      .patch(`/api/admin/courses/${course.id}/approval`)
      .set(bearer(admin.token))
      .send({ approved: true, note: 'Looking good' });

    const res = await request(app).get('/api/admin/audit-logs').set(bearer(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.data.logs.length).toBeGreaterThan(0);

    const entry = res.body.data.logs[0];
    expect(entry.action).toBe('course.approved');
    expect(entry.targetType).toBe('Course');
    expect(entry.targetId).toBe(course.id);
    expect(entry.details.note).toBe('Looking good');
    expect(entry.admin).toBeDefined();
    expect(entry.admin.name).toBe(admin.user.name);
  });

  it('filters audit logs by action and target type', async () => {
    const admin = await register({ role: 'admin', email: 'admin@example.com' });
    const student = await register({ email: 'student@example.com' });

    await request(app)
      .patch(`/api/admin/users/${student.user.id}`)
      .set(bearer(admin.token))
      .send({ role: 'instructor' });

    const filtered = await request(app)
      .get('/api/admin/audit-logs?action=user.updated')
      .set(bearer(admin.token));
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.logs.length).toBe(1);
    expect(filtered.body.data.logs[0].targetType).toBe('User');
    expect(filtered.body.data.logs[0].details.role).toBe('instructor');

    const wrong = await request(app)
      .get('/api/admin/audit-logs?action=course.approved')
      .set(bearer(admin.token));
    expect(wrong.body.data.logs).toHaveLength(0);
  });
});



