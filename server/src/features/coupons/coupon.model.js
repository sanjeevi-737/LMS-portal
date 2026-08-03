import mongoose from 'mongoose';

export const DISCOUNT_TYPES = Object.freeze(['percent', 'fixed']);

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Coupon code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 40,
    },
    description: { type: String, trim: true, default: '', maxlength: 500 },
    discountType: {
      type: String,
      enum: { values: DISCOUNT_TYPES, message: 'Invalid discount type' },
      required: true,
    },
    discountValue: {
      type: Number,
      required: [true, 'Discount value is required'],
      min: [1, 'Discount value must be greater than 0'],
    },
    currency: { type: String, trim: true, lowercase: true, default: 'usd', maxlength: 3 },
    isActive: { type: Boolean, default: true, index: true },
    validFrom: { type: Date, default: null },
    validUntil: { type: Date, default: null },
    maxUses: { type: Number, default: null, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

const Coupon = mongoose.model('Coupon', couponSchema);
export default Coupon;
