import Stripe from 'stripe';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { courseRepository } from '../courses/course.repository.js';
import { enrollmentRepository } from '../enrollments/enrollment.repository.js';
import { enrollmentService } from '../enrollments/enrollment.service.js';
import { couponService } from '../coupons/coupon.service.js';
import { couponRepository } from '../coupons/coupon.repository.js';
import { orderRepository } from './order.repository.js';

let stripeClient = null;

const isStripeConfigured = () => {
  const key = env.STRIPE_SECRET_KEY || '';
  return key.startsWith('sk_') && key.length >= 8 && !key.includes('...');
};

const assertStripeConfigured = () => {
  if (!isStripeConfigured()) {
    throw new AppError(
      'Payments are not configured yet. Set STRIPE_SECRET_KEY to enable paid courses.',
      503
    );
  }
};

export const getStripe = () => {
  if (!stripeClient) stripeClient = new Stripe(env.STRIPE_SECRET_KEY);
  return stripeClient;
};

export const paymentService = {
  async createCheckoutSession(studentId, courseId, couponCode = null) {
    const course = await courseRepository.findById(courseId);
    if (!course) throw new AppError('Course not found', 404);
    if (course.status !== 'published' || !course.isApproved) {
      throw new AppError('This course is not available for purchase', 400);
    }
    if (course.isFree) {
      throw new AppError('Free courses do not need payment', 400);
    }
    const existing = await enrollmentRepository.exists(studentId, courseId);
    if (existing) {
      throw new AppError('You are already enrolled in this course', 400);
    }

    const price = Number(course.price) || 0;
    const amount = Math.round(price * 100);
    if (amount <= 0) {
      throw new AppError('This course is not available for purchase', 400);
    }

    let coupon = null;
    let unitAmount = amount;
    let discountAmount = 0;
    if (couponCode) {
      const applied = await couponService.validateAndApply(couponCode, price);
      coupon = applied.coupon;
      unitAmount = applied.unitAmount;
      discountAmount = applied.discountAmount;
    }

    assertStripeConfigured();
    const session = await getStripe().checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: env.STRIPE_CURRENCY,
            product_data: {
              name: course.title,
              ...(course.thumbnail ? { images: [course.thumbnail] } : {}),
            },
            unit_amount: unitAmount,
          },
          quantity: 1,
        },
      ],
      success_url: `${env.CLIENT_URL}/payment/success?courseSlug=${course.slug}`,
      cancel_url: `${env.CLIENT_URL}/payment/cancel?courseSlug=${course.slug}`,
      metadata: { courseId: course._id.toString(), studentId, courseSlug: course.slug },
      client_reference_id: studentId,
    });

    const order = await orderRepository.create({
      student: studentId,
      course: course._id,
      amount: unitAmount / 100,
      currency: env.STRIPE_CURRENCY,
      status: 'pending',
      provider: 'stripe',
      stripeSessionId: session.id,
      customerId: session.customer ?? null,
      coupon: coupon ? coupon._id : null,
      couponCode: coupon ? coupon.code : null,
      discountAmount,
    });

    return { checkoutUrl: session.url, orderId: order._id.toString() };
  },

  async handleWebhook(rawBody, signature) {
    assertStripeConfigured();
    let event;
    try {
      event = getStripe().webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      throw new AppError('Invalid webhook signature', 400);
    }

    switch (event.type) {
      case 'checkout.session.completed':
        await this.handleCheckoutCompleted(event.data.object);
        break;
      case 'checkout.session.expired':
        await this.handleCheckoutExpired(event.data.object);
        break;
      case 'charge.refunded':
      case 'charge.refunded.updated':
        await this.handleChargeRefunded(event.data.object);
        break;
      case 'refund.created':
        await this.handleRefundCreated(event.data.object);
        break;
      default:
        break;
    }

    return { received: true };
  },

  async handleCheckoutCompleted(session) {
    if (session.payment_status !== 'paid') return;
    const order = await orderRepository.findBySessionId(session.id);
    if (!order || order.status === 'paid') return;

    order.status = 'paid';
    order.stripePaymentIntentId = session.payment_intent || null;
    if (session.customer) order.customerId = session.customer;
    await order.save();

    if (order.coupon) {
      await couponRepository.incrementUsedCount(order.coupon);
    }

    const alreadyEnrolled = await enrollmentRepository.exists(order.student, order.course);
    if (!alreadyEnrolled) {
      await enrollmentService.enrollPaid(order.student.toString(), order.course.toString(), {
        orderId: order._id.toString(),
        provider: order.provider,
      });
    }
  },

  async handleCheckoutExpired(session) {
    const order = await orderRepository.findBySessionId(session.id);
    if (!order || order.status !== 'pending') return;
    order.status = 'failed';
    await order.save();
  },

  async handleChargeRefunded(charge) {
    if (!charge.payment_intent) return;
    await this.markOrderRefunded(charge.payment_intent);
  },

  async handleRefundCreated(refund) {
    if (!refund.payment_intent) return;
    await this.markOrderRefunded(refund.payment_intent);
  },

  async markOrderRefunded(paymentIntentId) {
    const order = await orderRepository.findByPaymentIntentId(paymentIntentId);
    if (!order || order.status !== 'paid') return;
    order.status = 'refunded';
    await order.save();
  },

  async myOrders(studentId) {
    await orderRepository.expireStalePending();
    const orders = await orderRepository.findByStudent(studentId);
    return orders.map((order) => orderRepository.serialize(order));
  },

  async myOrderForCourse(studentId, courseId) {
    const order = await orderRepository.findByStudentAndCourse(studentId, courseId);
    if (!order) throw new AppError('No order found for this course', 404);
    return orderRepository.serialize(order);
  },
};
