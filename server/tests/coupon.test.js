import request from 'supertest';
import crypto from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { authService } from '../src/features/auth/auth.service.js';
import { categoryService } from '../src/features/categories/category.service.js';
import { courseService } from '../src/features/courses/course.service.js';
import { getStripe } from '../src/features/payments/payment.service.js';
import Category from '../src/features/categories/category.model.js';
import Course from '../src/features/courses/course.model.js';
import Enrollment from '../src/features/enrollments/enrollment.model.js';
import Order from '../src/features/payments/order.model.js';
import Coupon from '../src/features/coupons/coupon.model.js';
import User from '../src/models/user.model.js';

jest.mock('stripe', () => {
  const RealStripe = jest.requireActual('stripe');
  return jest.fn().mockImplementation((apiKey) => {
    const client = new RealStripe(apiKey);
    client.checkout.sessions.create = jest.fn();
    return client;
  });
});

let mongoServer;
let sessionCounter = 0;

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

const buildPaidCourse = async (instructorId, categoryId, { title = 'Paid Course', price = 19.99 } = {}) => {
  const course = await courseService.createCourse(instructorId, {
    title,
    category: categoryId,
    shortDescription: 'A short description of the course.',
    description: 'A longer description of the course.',
    thumbnail: 'https://example.com/thumb.jpg',
    isFree: false,
    price,
  });
  const module = await courseService.addModule(instructorId, course.id, { title: 'Module 1' });
  await courseService.addLesson(instructorId, course.id, module.id, {
    title: 'Lesson 1',
    type: 'video',
    duration: 100,
  });
  const published = await courseService.publishCourse(instructorId, course.id);
  await Course.findByIdAndUpdate(published.id, { isApproved: true });
  return published;
};

const stripeSignature = (payload) => {
  const timestamp = Math.floor(Date.now() / 1000);
  const signed = `${timestamp}.${payload}`;
  const digest = crypto.createHmac('sha256', process.env.STRIPE_WEBHOOK_SECRET).update(signed).digest('hex');
  return `t=${timestamp},v1=${digest}`;
};

const checkoutPayload = (overrides = {}) => JSON.stringify({
  id: 'evt_test_1',
  object: 'event',
  type: 'checkout.session.completed',
  data: {
    object: {
      id: 'cs_test_1',
      object: 'checkout.session',
      payment_status: 'paid',
      payment_intent: 'pi_test_1',
      ...overrides,
    },
  },
});

const postWebhook = (payload, signature) =>
  request(app)
    .post('/api/payments/webhook')
    .set('stripe-signature', signature)
    .set('Content-Type', 'application/json')
    .send(payload);

const createCoupon = async (adminToken, overrides = {}) => {
  const res = await request(app)
    .post('/api/admin/coupons')
    .set(bearer(adminToken))
    .send({ code: 'SAVE10', discountType: 'percent', discountValue: 10, ...overrides });
  return res;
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
    Coupon.deleteMany({}),
  ]);
  sessionCounter = 0;
  getStripe().checkout.sessions.create.mockReset();
  getStripe().checkout.sessions.create.mockImplementation(async () => {
    sessionCounter += 1;
    return {
      id: `cs_test_${sessionCounter}`,
      url: `https://checkout.stripe.com/pay/cs_test_${sessionCounter}`,
    };
  });
});

describe('Coupons - admin CRUD', () => {
  let admin;
  let student;

  beforeEach(async () => {
    admin = await register({ role: 'admin', email: 'admin@example.com' });
    student = await register({ email: 'student@example.com' });
  });

  it('blocks non-admins from coupon routes', async () => {
    const res = await request(app).get('/api/admin/coupons').set(bearer(student.token));
    expect(res.status).toBe(403);
  });

  it('creates, lists, updates and deletes a coupon', async () => {
    const created = await createCoupon(admin.token);
    expect(created.status).toBe(201);
    expect(created.body.data.coupon.code).toBe('SAVE10');
    expect(created.body.data.coupon.usedCount).toBe(0);

    const list = await request(app).get('/api/admin/coupons').set(bearer(admin.token));
    expect(list.status).toBe(200);
    expect(list.body.data.coupons).toHaveLength(1);
    expect(list.body.data.pagination.total).toBe(1);

    const updated = await request(app)
      .patch(`/api/admin/coupons/${created.body.data.coupon.id}`)
      .set(bearer(admin.token))
      .send({ discountValue: 20 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.coupon.discountValue).toBe(20);

    const removed = await request(app)
      .delete(`/api/admin/coupons/${created.body.data.coupon.id}`)
      .set(bearer(admin.token));
    expect(removed.status).toBe(200);

    const afterDelete = await request(app).get('/api/admin/coupons').set(bearer(admin.token));
    expect(afterDelete.body.data.coupons).toHaveLength(0);
  });

  it('rejects duplicate codes with 409', async () => {
    await createCoupon(admin.token);
    const dup = await createCoupon(admin.token);
    expect(dup.status).toBe(409);
    expect(dup.body.message).toMatch(/already exists/i);
  });

  it('validates discount value bounds and type', async () => {
    const badPercent = await createCoupon(admin.token, { discountValue: 150 });
    expect(badPercent.status).toBe(400);

    const badType = await createCoupon(admin.token, { discountType: 'half' });
    expect(badType.status).toBe(400);

    const zeroValue = await createCoupon(admin.token, { discountValue: 0 });
    expect(zeroValue.status).toBe(400);
  });

  it('filters by status and search term', async () => {
    await createCoupon(admin.token, { code: 'ACTIVE1', discountValue: 5 });
    await createCoupon(admin.token, { code: 'OFF100', discountValue: 10, isActive: false });

    const active = await request(app)
      .get('/api/admin/coupons?status=false')
      .set(bearer(admin.token));
    expect(active.body.data.coupons).toHaveLength(1);
    expect(active.body.data.coupons[0].code).toBe('OFF100');

    const search = await request(app)
      .get('/api/admin/coupons?q=active')
      .set(bearer(admin.token));
    expect(search.body.data.coupons).toHaveLength(1);
    expect(search.body.data.coupons[0].code).toBe('ACTIVE1');
  });
});

describe('Coupons - checkout application', () => {
  let admin;
  let instructor;
  let student;
  let category;
  let course;

  beforeEach(async () => {
    admin = await register({ role: 'admin', email: 'admin@example.com' });
    instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    student = await register({ email: 'student@example.com' });
    category = await categoryService.create({ name: 'Development' });
    course = await buildPaidCourse(instructor.user.id, category.id, { title: 'Discounted Course', price: 100 });
  });

  it('applies a percent coupon and records it on the order', async () => {
    await createCoupon(admin.token, { code: 'SAVE25', discountValue: 25 });

    const res = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id, couponCode: 'save25' });

    expect(res.status).toBe(200);
    const createMock = getStripe().checkout.sessions.create;
    expect(createMock.mock.calls[0][0].line_items[0].price_data.unit_amount).toBe(7500);

    const order = await Order.findOne({ student: student.user.id, course: course.id });
    expect(order).not.toBeNull();
    expect(order.amount).toBe(75);
    expect(order.couponCode).toBe('SAVE25');
    expect(order.discountAmount).toBe(25);
  });

  it('applies a fixed coupon and records the discounted amount', async () => {
    await createCoupon(admin.token, { code: 'FLAT30', discountType: 'fixed', discountValue: 30 });

    const res = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id, couponCode: 'FLAT30' });

    expect(res.status).toBe(200);
    const createMock = getStripe().checkout.sessions.create;
    expect(createMock.mock.calls[0][0].line_items[0].price_data.unit_amount).toBe(7000);

    const order = await Order.findOne({ student: student.user.id, course: course.id });
    expect(order.amount).toBe(70);
    expect(order.discountAmount).toBe(30);
  });

  it('rejects a fixed coupon that exceeds the course price', async () => {
    await createCoupon(admin.token, { code: 'TOOBIG', discountType: 'fixed', discountValue: 500 });

    const res = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id, couponCode: 'TOOBIG' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/exceeds course price/i);

    const order = await Order.findOne({ student: student.user.id, course: course.id });
    expect(order).toBeNull();
  });

  it('rejects invalid, expired, inactive and maxed-out coupons with 400', async () => {
    const invalid = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id, couponCode: 'NOPE' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.message).toMatch(/invalid coupon code/i);

    await createCoupon(admin.token, {
      code: 'EXPIRED',
      discountValue: 10,
      validUntil: new Date(Date.now() - 1000).toISOString(),
    });
    const expired = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id, couponCode: 'EXPIRED' });
    expect(expired.status).toBe(400);
    expect(expired.body.message).toMatch(/expired/i);

    await createCoupon(admin.token, { code: 'INACTIVE', discountValue: 10, isActive: false });
    const inactive = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id, couponCode: 'INACTIVE' });
    expect(inactive.status).toBe(400);
    expect(inactive.body.message).toMatch(/no longer active/i);

    await createCoupon(admin.token, { code: 'MAXED', discountValue: 10, maxUses: 1 });
    await Coupon.updateOne({ code: 'MAXED' }, { $set: { usedCount: 1 } });
    const maxed = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id, couponCode: 'MAXED' });
    expect(maxed.status).toBe(400);
    expect(maxed.body.message).toMatch(/usage limit/i);
  });

  it('increments usedCount exactly once on webhook completion', async () => {
    await createCoupon(admin.token, { code: 'ONCE', discountValue: 10 });

    await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id, couponCode: 'ONCE' });

    const payload = checkoutPayload();
    const signature = stripeSignature(payload);
    const first = await postWebhook(payload, signature);
    const second = await postWebhook(payload, signature);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);

    const stored = await Coupon.findOne({ code: 'ONCE' });
    expect(stored.usedCount).toBe(1);
  });

  it('respects the usage limit on a second checkout', async () => {
    await createCoupon(admin.token, { code: 'LIMITED', discountValue: 10, maxUses: 1 });

    const first = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id, couponCode: 'LIMITED' });
    expect(first.status).toBe(200);

    await postWebhook(checkoutPayload(), stripeSignature(checkoutPayload()));

    const other = await register({ email: 'other@example.com' });
    const second = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(other.token))
      .send({ courseId: course.id, couponCode: 'LIMITED' });
    expect(second.status).toBe(400);
    expect(second.body.message).toMatch(/usage limit/i);
  });

  it('serializes couponCode and discountAmount on the orders list', async () => {
    await createCoupon(admin.token, { code: 'SHOWN', discountValue: 10 });
    await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id, couponCode: 'SHOWN' });

    const list = await request(app).get('/api/payments/orders').set(bearer(student.token));
    expect(list.status).toBe(200);
    expect(list.body.data.orders[0].couponCode).toBe('SHOWN');
    expect(list.body.data.orders[0].discountAmount).toBe(10);
    expect(list.body.data.orders[0].amount).toBe(90);
  });
});
