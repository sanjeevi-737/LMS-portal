import Coupon from './coupon.model.js';

export const couponRepository = {
  async create(data) {
    return Coupon.create(data);
  },

  async findById(id) {
    return Coupon.findById(id);
  },

  async findByCode(code) {
    return Coupon.findOne({ code: String(code).trim().toUpperCase() });
  },

  async list(filter, sort, skip, limit) {
    return Coupon.find(filter).sort(sort).skip(skip).limit(limit).lean();
  },

  async count(filter) {
    return Coupon.countDocuments(filter);
  },

  async updateById(id, data) {
    return Coupon.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean();
  },

  async deleteById(id) {
    return Coupon.findByIdAndDelete(id);
  },

  async incrementUsedCount(id) {
    return Coupon.findByIdAndUpdate(id, { $inc: { usedCount: 1 } }, { new: true });
  },

  serialize(coupon) {
    return {
      id: coupon._id.toString(),
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      currency: coupon.currency,
      isActive: coupon.isActive,
      validFrom: coupon.validFrom ?? null,
      validUntil: coupon.validUntil ?? null,
      maxUses: coupon.maxUses ?? null,
      usedCount: coupon.usedCount,
      createdAt: coupon.createdAt,
      updatedAt: coupon.updatedAt,
    };
  },
};
