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

describe('Payments - checkout', () => {
  let instructor;
  let student;
  let category;
  let course;

  beforeEach(async () => {
    instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    student = await register({ email: 'student@example.com' });
    category = await categoryService.create({ name: 'Development' });
    course = await buildPaidCourse(instructor.user.id, category.id);
  });

  it('requires authentication', async () => {
    const res = await request(app)
      .post('/api/payments/checkout')
      .send({ courseId: course.id });
    expect(res.status).toBe(401);
  });

  it('rejects free courses with 400', async () => {
    const freeCourse = await courseService.createCourse(instructor.user.id, {
      title: 'Free Course',
      category: category.id,
      shortDescription: 'Desc',
      thumbnail: 'https://example.com/thumb.jpg',
      isFree: true,
    });
    await Course.findByIdAndUpdate(freeCourse.id, { status: 'published', isApproved: true });

    const res = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: freeCourse.id });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Free courses do not need payment/);
  });

  it('rejects courses that are not published and approved', async () => {
    const draft = await courseService.createCourse(instructor.user.id, {
      title: 'Draft Course',
      category: category.id,
      shortDescription: 'Desc',
      isFree: false,
      price: 9.99,
    });

    const res = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: draft.id });
    expect(res.status).toBe(400);
  });

  it('creates a Stripe Checkout session and a pending order', async () => {
    const res = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id });

    expect(res.status).toBe(200);
    expect(res.body.data.checkoutUrl).toBe('https://checkout.stripe.com/pay/cs_test_1');
    expect(res.body.data.orderId).toBeDefined();

    const createMock = getStripe().checkout.sessions.create;
    expect(createMock).toHaveBeenCalledTimes(1);
    const sessionParams = createMock.mock.calls[0][0];
    expect(sessionParams.mode).toBe('payment');
    expect(sessionParams.line_items[0].quantity).toBe(1);
    expect(sessionParams.line_items[0].price_data.currency).toBe('usd');
    expect(sessionParams.line_items[0].price_data.unit_amount).toBe(1999);
    expect(sessionParams.line_items[0].price_data.product_data.name).toBe('Paid Course');
    expect(sessionParams.success_url).toContain('/payment/success?courseSlug=');
    expect(sessionParams.metadata.courseId).toBe(course.id);
    expect(sessionParams.metadata.studentId).toBe(student.user.id);
    expect(sessionParams.client_reference_id).toBe(student.user.id);

    const order = await Order.findOne({ student: student.user.id, course: course.id });
    expect(order).not.toBeNull();
    expect(order.status).toBe('pending');
    expect(order.stripeSessionId).toBe('cs_test_1');
    expect(order.amount).toBe(19.99);
    expect(order.provider).toBe('stripe');
  });

  it('rejects students who are already enrolled', async () => {
    await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id });
    const payload = checkoutPayload();
    await postWebhook(payload, stripeSignature(payload));

    const res = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already enrolled/);
  });
});

describe('Payments - webhook', () => {
  let instructor;
  let student;
  let category;
  let course;

  beforeEach(async () => {
    instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    student = await register({ email: 'student@example.com' });
    category = await categoryService.create({ name: 'Development' });
    course = await buildPaidCourse(instructor.user.id, category.id);
  });

  const createPendingOrder = async () => {
    const res = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: course.id });
    expect(res.status).toBe(200);
  };

  it('marks the order paid and enrolls the student on checkout.session.completed', async () => {
    await createPendingOrder();

    const payload = checkoutPayload();
    const res = await postWebhook(payload, stripeSignature(payload));

    expect(res.status).toBe(200);

    const order = await Order.findOne({ student: student.user.id, course: course.id });
    expect(order.status).toBe('paid');
    expect(order.stripePaymentIntentId).toBe('pi_test_1');

    const enrollment = await Enrollment.findOne({ student: student.user.id, course: course.id });
    expect(enrollment).not.toBeNull();
    expect(enrollment.paymentStatus).toBe('paid');
    expect(enrollment.paymentProvider).toBe('stripe');

    const stored = await Course.findById(course.id);
    expect(stored.enrollmentCount).toBe(1);
  });

  it('does not double-enroll on duplicate webhooks', async () => {
    await createPendingOrder();

    const payload = checkoutPayload();
    const signature = stripeSignature(payload);
    const first = await postWebhook(payload, signature);
    const second = await postWebhook(payload, signature);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);

    const enrollments = await Enrollment.find({ student: student.user.id, course: course.id });
    expect(enrollments).toHaveLength(1);

    const stored = await Course.findById(course.id);
    expect(stored.enrollmentCount).toBe(1);
  });

  it('does not enroll when the session was not paid', async () => {
    await createPendingOrder();

    const payload = checkoutPayload({ payment_status: 'unpaid' });
    const res = await postWebhook(payload, stripeSignature(payload));

    expect(res.status).toBe(200);

    const order = await Order.findOne({ student: student.user.id, course: course.id });
    expect(order.status).toBe('pending');
    const enrollment = await Enrollment.findOne({ student: student.user.id, course: course.id });
    expect(enrollment).toBeNull();
  });

  it('marks the order refunded on charge.refunded and keeps enrollment access', async () => {
    await createPendingOrder();
    await postWebhook(checkoutPayload(), stripeSignature(checkoutPayload()));

    const payload = JSON.stringify({
      id: 'evt_test_refund_1',
      object: 'event',
      type: 'charge.refunded',
      data: {
        object: { id: 'ch_test_1', object: 'charge', payment_intent: 'pi_test_1' },
      },
    });
    const res = await postWebhook(payload, stripeSignature(payload));
    expect(res.status).toBe(200);

    const order = await Order.findOne({ student: student.user.id, course: course.id });
    expect(order.status).toBe('refunded');

    const enrollment = await Enrollment.findOne({ student: student.user.id, course: course.id });
    expect(enrollment).not.toBeNull();
  });

  it('marks the order refunded on charge.refunded.updated', async () => {
    await createPendingOrder();
    await postWebhook(checkoutPayload(), stripeSignature(checkoutPayload()));

    const payload = JSON.stringify({
      id: 'evt_test_refund_2',
      object: 'event',
      type: 'charge.refunded.updated',
      data: {
        object: { id: 'ch_test_2', object: 'charge', payment_intent: 'pi_test_1' },
      },
    });
    const res = await postWebhook(payload, stripeSignature(payload));
    expect(res.status).toBe(200);

    const order = await Order.findOne({ student: student.user.id, course: course.id });
    expect(order.status).toBe('refunded');
  });

  it('persists the stripe customer id on checkout.session.completed', async () => {
    await createPendingOrder();

    const payload = checkoutPayload({ customer: 'cus_test_1' });
    const res = await postWebhook(payload, stripeSignature(payload));
    expect(res.status).toBe(200);

    const order = await Order.findOne({ student: student.user.id, course: course.id });
    expect(order.status).toBe('paid');
    expect(order.customerId).toBe('cus_test_1');
  });
  it('marks the order failed on checkout.session.expired', async () => {
    await createPendingOrder();

    const payload = JSON.stringify({
      id: 'evt_test_2',
      object: 'event',
      type: 'checkout.session.expired',
      data: {
        object: { id: 'cs_test_1', object: 'checkout.session' },
      },
    });
    const res = await postWebhook(payload, stripeSignature(payload));

    expect(res.status).toBe(200);

    const order = await Order.findOne({ student: student.user.id, course: course.id });
    expect(order.status).toBe('failed');
    const enrollment = await Enrollment.findOne({ student: student.user.id, course: course.id });
    expect(enrollment).toBeNull();
    const stored = await Course.findById(course.id);
    expect(stored.enrollmentCount).toBe(0);
  });

  it('returns 400 for an invalid signature', async () => {
    const payload = checkoutPayload();
    const res = await request(app)
      .post('/api/payments/webhook')
      .set('stripe-signature', 't=123,v1=deadbeef')
      .set('Content-Type', 'application/json')
      .send(payload);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Invalid webhook signature/);
  });

  it('acknowledges unhandled events with 200', async () => {
    await createPendingOrder();

    const payload = JSON.stringify({
      id: 'evt_test_3',
      object: 'event',
      type: 'checkout.session.async_payment_succeeded',
      data: {
        object: { id: 'cs_test_1', object: 'checkout.session' },
      },
    });
    const res = await postWebhook(payload, stripeSignature(payload));

    expect(res.status).toBe(200);
    expect(res.body.received).toBe(true);
  });
});

describe('Payments - orders', () => {
  let instructor;
  let student;
  let category;
  let firstCourse;
  let secondCourse;

  beforeEach(async () => {
    instructor = await register({ role: 'instructor', email: 'instructor@example.com' });
    student = await register({ email: 'student@example.com' });
    category = await categoryService.create({ name: 'Development' });
    firstCourse = await buildPaidCourse(instructor.user.id, category.id, { title: 'Alpha Course', price: 9.99 });
    secondCourse = await buildPaidCourse(instructor.user.id, category.id, { title: 'Beta Course', price: 14.5 });
  });

  it('lists the student order history with course details, newest first', async () => {
    const first = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: firstCourse.id });
    const second = await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: secondCourse.id });
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);

    const payload = checkoutPayload();
    const webhookRes = await postWebhook(payload, stripeSignature(payload));
    expect(webhookRes.status).toBe(200);

    const list = await request(app)
      .get('/api/payments/orders')
      .set(bearer(student.token));

    expect(list.status).toBe(200);
    expect(list.body.data.orders).toHaveLength(2);
    expect(list.body.data.orders[0].course.title).toBe('Beta Course');
    expect(list.body.data.orders[1].course.title).toBe('Alpha Course');
    expect(list.body.data.orders[0].course.slug).toBe('beta-course');
    expect(list.body.data.orders[0].amount).toBe(14.5);
    expect(list.body.data.orders[0].status).toBe('pending');
    expect(list.body.data.orders[1].status).toBe('paid');
  });

  it('returns the order for a specific course', async () => {
    await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: firstCourse.id });

    const res = await request(app)
      .get(`/api/payments/orders/${firstCourse.id}`)
      .set(bearer(student.token));

    expect(res.status).toBe(200);
    expect(res.body.data.order.course.id).toBe(firstCourse.id);
    expect(res.body.data.order.status).toBe('pending');
  });

  it('returns 404 when the student has no order for the course', async () => {
    const res = await request(app)
      .get(`/api/payments/orders/${secondCourse.id}`)
      .set(bearer(student.token));

    expect(res.status).toBe(404);
  });

  it('fails stale pending orders lazily on read', async () => {
    const stale = await Order.create({
      student: student.user.id,
      course: firstCourse.id,
      amount: 9.99,
      currency: 'usd',
      status: 'pending',
      provider: 'stripe',
      stripeSessionId: 'cs_stale_1',
    });
    await Order.collection.updateOne(
      { _id: stale._id },
      { $set: { createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) } }
    );

    const res = await request(app)
      .get('/api/payments/orders')
      .set(bearer(student.token));

    expect(res.status).toBe(200);
    const returned = res.body.data.orders.find((o) => o.id === stale._id.toString());
    expect(returned).toBeDefined();
    expect(returned.status).toBe('failed');

    const stored = await Order.findById(stale._id);
    expect(stored.status).toBe('failed');
  });
  it('does not leak another student orders', async () => {
    const other = await register({ email: 'other@example.com' });
    await request(app)
      .post('/api/payments/checkout')
      .set(bearer(student.token))
      .send({ courseId: firstCourse.id });

    const res = await request(app)
      .get(`/api/payments/orders/${firstCourse.id}`)
      .set(bearer(other.token));

    expect(res.status).toBe(404);
  });
});
