import Order from './order.model.js';

const orderCourseSelect = 'title slug thumbnail price isFree';

export const orderRepository = {
  async create(data) {
    return Order.create(data);
  },

  async findBySessionId(sessionId) {
    return Order.findOne({ stripeSessionId: sessionId });
  },

  async findByPaymentIntentId(paymentIntentId) {
    return Order.findOne({ stripePaymentIntentId: paymentIntentId });
  },

  async expireStalePending(olderThanMs = 60 * 60 * 1000) {
    return Order.updateMany(
      { status: 'pending', createdAt: { $lt: new Date(Date.now() - olderThanMs) } },
      { $set: { status: 'failed' } }
    );
  },

  async revenueTotals() {
    const rows = await Order.aggregate([{ $group: { _id: '$status', total: { $sum: '$amount' } } }]);
    const paid = rows.find((row) => row._id === 'paid')?.total ?? 0;
    const refunded = rows.find((row) => row._id === 'refunded')?.total ?? 0;
    return { paid, refunded };
  },

  async revenueTotalsByCourses(courseIds) {
    if (!courseIds.length) return { paid: 0, refunded: 0 };
    const rows = await Order.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$status', total: { $sum: '$amount' } } },
    ]);
    const paid = rows.find((row) => row._id === 'paid')?.total ?? 0;
    const refunded = rows.find((row) => row._id === 'refunded')?.total ?? 0;
    return { paid, refunded };
  },

  async revenueByCourses(courseIds) {
    if (!courseIds.length) return [];
    return Order.aggregate([
      { $match: { course: { $in: courseIds }, status: 'paid' } },
      { $group: { _id: '$course', total: { $sum: '$amount' } } },
    ]);
  },

  async countByStatus(status) {
    return Order.countDocuments({ status });
  },

  async findByStudent(studentId) {
    return Order.find({ student: studentId })
      .sort({ createdAt: -1 })
      .populate('course', orderCourseSelect);
  },

  async findByStudentAndCourse(studentId, courseId) {
    return Order.findOne({ student: studentId, course: courseId })
      .sort({ createdAt: -1 })
      .populate('course', orderCourseSelect);
  },

  serialize(order) {
    return {
      id: order._id.toString(),
      amount: order.amount,
      currency: order.currency,
      status: order.status,
      provider: order.provider,
      customerId: order.customerId ?? null,
      couponCode: order.couponCode ?? null,
      discountAmount: order.discountAmount ?? 0,
      createdAt: order.createdAt,
      course: order.course
        ? {
            id: String(order.course._id ?? order.course),
            title: order.course.title,
            slug: order.course.slug,
            thumbnail: order.course.thumbnail,
            price: order.course.price,
            isFree: order.course.isFree,
          }
        : null,
    };
  },
};
