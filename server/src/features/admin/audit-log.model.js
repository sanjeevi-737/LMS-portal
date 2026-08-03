import mongoose from 'mongoose';

export const AUDIT_TARGET_TYPES = Object.freeze(['Course', 'User', 'Coupon']);

const auditLogSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, required: true, trim: true, maxlength: 100 },
    targetType: {
      type: String,
      enum: { values: AUDIT_TARGET_TYPES, message: 'Invalid audit target type' },
      required: true,
    },
    targetId: { type: String, default: null },
    details: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

auditLogSchema.index({ admin: 1, createdAt: -1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export default AuditLog;
