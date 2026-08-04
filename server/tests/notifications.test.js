import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { authService } from '../src/features/auth/auth.service.js';
import { categoryService } from '../src/features/categories/category.service.js';
import { courseService } from '../src/features/courses/course.service.js';
import { notificationService } from '../src/features/notifications/notification.service.js';
import Category from '../src/features/categories/category.model.js';
import Course from '../src/features/courses/course.model.js';
import Notification from '../src/features/notifications/notification.model.js';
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

const buildPendingCourse = async (instructorId, categoryId, title = 'Pending Course') => {
  const course = await courseService.createCourse(instructorId, {
    title,
    category: categoryId,
    shortDescription: 'A short description of the course.',
    description: 'A longer description of the course.',
    thumbnail: 'https://example.com/thumb.jpg',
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
    Notification.deleteMany({}),
  ]);
});

describe('Notifications - API', () => {
  let student;

  beforeEach(async () => {
    student = await register({ email: 'student@example.com' });
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/notifications');
    expect(res.status).toBe(401);
  });

  it('lists notifications for the current user with pagination', async () => {
    await notificationService.create(student.user.id, { type: 'system', title: 'Welcome', message: 'Hello there' });
    await notificationService.create(student.user.id, { type: 'system', title: 'Tip', message: 'Try the catalog' });

    const res = await request(app).get('/api/notifications').set(bearer(student.token));
    expect(res.status).toBe(200);
    expect(res.body.data.notifications).toHaveLength(2);
    expect(res.body.data.pagination.total).toBe(2);
    expect(res.body.data.notifications[0].title).toBe('Tip');
    expect(res.body.data.notifications[0].link).toBeNull();
  });

  it('filters unread notifications and counts them', async () => {
    const first = await notificationService.create(student.user.id, { type: 'system', title: 'A', message: 'msg' });
    await notificationService.create(student.user.id, { type: 'system', title: 'B', message: 'msg' });
    await notificationService.markRead(student.user.id, first.id);

    const unread = await request(app)
      .get('/api/notifications?unreadOnly=true')
      .set(bearer(student.token));
    expect(unread.status).toBe(200);
    expect(unread.body.data.notifications).toHaveLength(1);
    expect(unread.body.data.notifications[0].title).toBe('B');

    const count = await request(app).get('/api/notifications/unread-count').set(bearer(student.token));
    expect(count.status).toBe(200);
    expect(count.body.data.count).toBe(1);
  });

  it('marks a notification read with ownership checks', async () => {
    const other = await register({ email: 'other@example.com' });
    const mine = await notificationService.create(student.user.id, { type: 'system', title: 'Mine', message: 'msg' });
    const theirs = await notificationService.create(other.user.id, { type: 'system', title: 'Theirs', message: 'msg' });

    const forbidden = await request(app)
      .patch(`/api/notifications/${theirs.id}/read`)
      .set(bearer(student.token));
    expect(forbidden.status).toBe(404);

    const res = await request(app)
      .patch(`/api/notifications/${mine.id}/read`)
      .set(bearer(student.token));
    expect(res.status).toBe(200);
    expect(res.body.data.notification.readAt).not.toBeNull();

    const stored = await Notification.findById(mine.id);
    expect(stored.readAt).not.toBeNull();
  });

  it('marks all notifications read', async () => {
    await notificationService.create(student.user.id, { type: 'system', title: 'A', message: 'msg' });
    await notificationService.create(student.user.id, { type: 'system', title: 'B', message: 'msg' });

    const res = await request(app).patch('/api/notifications/read-all').set(bearer(student.token));
    expect(res.status).toBe(200);
    expect(res.body.data.updated).toBe(true);

    const count = await request(app).get('/api/notifications/unread-count').set(bearer(student.token));
    expect(count.body.data.count).toBe(0);
  });

  it('validates the notification id param', async () => {
    const res = await request(app)
      .patch('/api/notifications/not-an-id/read')
      .set(bearer(student.token));
    expect(res.status).toBe(400);
  });
});

describe('Notifications - course approval flow', () => {
  let admin;
  let instructor;
  let category;

  beforeEach(async () => {
    admin = await register({ role: 'admin', email: 'admin@example.com' });
    instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    category = await categoryService.create({ name: 'Development' });
  });

  it('creates a course_approved notification when the admin approves', async () => {
    const course = await buildPendingCourse(instructor.user.id, category.id, 'Approve Me');

    const res = await request(app)
      .patch(`/api/admin/courses/${course.id}/approval`)
      .set(bearer(admin.token))
      .send({ approved: true });
    expect(res.status).toBe(200);

    const notification = await Notification.findOne({ user: instructor.user.id, type: 'course_approved' });
    expect(notification).not.toBeNull();
    expect(notification.title).toBe('Course approved');
    expect(notification.message).toContain('Approve Me');
    expect(notification.link).toBe(`/instructor/courses/${course.id}`);
  });

  it('creates a course_rejected notification including the reason', async () => {
    const course = await buildPendingCourse(instructor.user.id, category.id, 'Reject Me');
    await request(app)
      .patch(`/api/admin/courses/${course.id}/approval`)
      .set(bearer(admin.token))
      .send({ approved: true });

    const res = await request(app)
      .patch(`/api/admin/courses/${course.id}/approval`)
      .set(bearer(admin.token))
      .send({ approved: false, note: 'Missing outcomes' });
    expect(res.status).toBe(200);

    const notification = await Notification.findOne({ user: instructor.user.id, type: 'course_rejected' });
    expect(notification).not.toBeNull();
    expect(notification.message).toContain('Missing outcomes');
  });

  it('does not re-notify when approval state does not change', async () => {
    const course = await buildPendingCourse(instructor.user.id, category.id, 'Once Only');
    await request(app)
      .patch(`/api/admin/courses/${course.id}/approval`)
      .set(bearer(admin.token))
      .send({ approved: true });
    await request(app)
      .patch(`/api/admin/courses/${course.id}/approval`)
      .set(bearer(admin.token))
      .send({ approved: true });

    const notifications = await Notification.find({ user: instructor.user.id, type: 'course_approved' });
    expect(notifications).toHaveLength(1);
  });
});
