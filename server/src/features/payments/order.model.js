import mongoose from 'mongoose';

export const ORDER_STATUSES = Object.freeze(['pending', 'paid', 'failed', 'refunded']);

const orderSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, trim: true, lowercase: true, default: 'usd' },
    status: {
      type: String,
      enum: { values: ORDER_STATUSES, message: 'Invalid order status' },
      default: 'pending',
      index: true,
    },
    provider: { type: String, default: 'stripe' },
    stripeSessionId: { type: String, unique: true, sparse: true },
    stripePaymentIntentId: { type: String, default: null },
    customerId: { type: String, default: null },
    coupon: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon', default: null },
    couponCode: { type: String, default: null },
    discountAmount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

orderSchema.index({ student: 1, createdAt: -1 });

const Order = mongoose.model('Order', orderSchema);
export default Order;
