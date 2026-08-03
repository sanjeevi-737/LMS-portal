import { AppError } from '../../utils/AppError.js';
import { getPagination, paginateResult } from '../../utils/pagination.js';
import { auditLog } from '../admin/audit-log.service.js';
import { couponRepository } from './coupon.repository.js';

const COUPON_SORT = { createdAt: -1 };

const parseBoolean = (value) => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
};

const normalizeInput = (data) => {
  const payload = {};
  if (data.code !== undefined) payload.code = String(data.code).trim().toUpperCase();
  if (data.description !== undefined) payload.description = String(data.description).trim();
  if (data.discountType !== undefined) payload.discountType = data.discountType;
  if (data.discountValue !== undefined) payload.discountValue = Number(data.discountValue);
  if (data.currency !== undefined) payload.currency = String(data.currency).trim().toLowerCase();
  if (data.isActive !== undefined) payload.isActive = Boolean(data.isActive);
  if (data.validFrom !== undefined) payload.validFrom = data.validFrom ? new Date(data.validFrom) : null;
  if (data.validUntil !== undefined) payload.validUntil = data.validUntil ? new Date(data.validUntil) : null;
  if (data.maxUses !== undefined) payload.maxUses = data.maxUses === null || data.maxUses === '' ? null : Number(data.maxUses);
  return payload;
};

const validateBounds = (payload) => {
  if (payload.discountType === 'percent' && payload.discountValue > 100) {
    throw new AppError('Percent discount cannot exceed 100', 400);
  }
  if (
    payload.validFrom &&
    payload.validUntil &&
    new Date(payload.validUntil) < new Date(payload.validFrom)
  ) {
    throw new AppError('validUntil must be after validFrom', 400);
  }
};

export const couponService = {
  async listCoupons(query) {
    const { page, limit, skip } = getPagination(query, { page: 1, limit: 20, maxLimit: 100 });
    const filter = {};
    const active = parseBoolean(query.status);
    if (active !== undefined) filter.isActive = active;
    if (query.q) {
      const term = String(query.q).trim();
      if (term) filter.code = { $regex: term, $options: 'i' };
    }
    const [items, total] = await Promise.all([
      couponRepository.list(filter, COUPON_SORT, skip, limit),
      couponRepository.count(filter),
    ]);
    const { data, pagination } = paginateResult(items.map(couponRepository.serialize), total, page, limit);
    return { coupons: data, pagination };
  },

  async createCoupon(adminId, data) {
    const payload = normalizeInput(data);
    validateBounds(payload);
    if (!payload.code || payload.code.length < 2) {
      throw new AppError('Coupon code must be at least 2 characters', 400);
    }
    const existing = await couponRepository.findByCode(payload.code);
    if (existing) throw new AppError('Coupon code already exists', 409);
    const coupon = await couponRepository.create(payload);
    await auditLog(adminId, 'coupon.created', {
      targetType: 'Coupon',
      targetId: coupon._id.toString(),
      details: { code: coupon.code, discountType: coupon.discountType, discountValue: coupon.discountValue },
    });
    return couponRepository.serialize(coupon);
  },

  async updateCoupon(adminId, couponId, data) {
    const coupon = await couponRepository.findById(couponId);
    if (!coupon) throw new AppError('Coupon not found', 404);
    const payload = normalizeInput(data);
    validateBounds(payload);
    if (payload.code) {
      const existing = await couponRepository.findByCode(payload.code);
      if (existing && String(existing._id) !== couponId) {
        throw new AppError('Coupon code already exists', 409);
      }
    }
    const updated = await couponRepository.updateById(couponId, payload);
    await auditLog(adminId, 'coupon.updated', {
      targetType: 'Coupon',
      targetId: couponId,
      details: { code: updated.code, discountType: updated.discountType, discountValue: updated.discountValue, isActive: updated.isActive },
    });
    return couponRepository.serialize(updated);
  },

  async deleteCoupon(adminId, couponId) {
    const coupon = await couponRepository.findById(couponId);
    if (!coupon) throw new AppError('Coupon not found', 404);
    await couponRepository.deleteById(couponId);
    await auditLog(adminId, 'coupon.deleted', {
      targetType: 'Coupon',
      targetId: couponId,
      details: { code: coupon.code },
    });
    return { deleted: true };
  },

  async validateAndApply(code, price) {
    const coupon = await couponRepository.findByCode(code);
    if (!coupon) throw new AppError('Invalid coupon code', 400);
    if (!coupon.isActive) throw new AppError('Coupon is no longer active', 400);
    const now = new Date();
    if (coupon.validFrom && now < coupon.validFrom) throw new AppError('Coupon is not valid yet', 400);
    if (coupon.validUntil && now > coupon.validUntil) throw new AppError('Coupon expired', 400);
    if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
      throw new AppError('Coupon has reached its usage limit', 400);
    }
    const priceCents = Math.round((Number(price) || 0) * 100);
    let unitAmount;
    if (coupon.discountType === 'percent') {
      unitAmount = Math.round(priceCents * (1 - coupon.discountValue / 100));
    } else {
      const discountCents = Math.round(coupon.discountValue * 100);
      if (discountCents >= priceCents) {
        throw new AppError('Coupon exceeds course price', 400);
      }
      unitAmount = Math.max(0, priceCents - discountCents);
    }
    const discountAmount = (priceCents - unitAmount) / 100;
    return { coupon, unitAmount, discountAmount };
  },
};
