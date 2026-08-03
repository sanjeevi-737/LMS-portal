import AuditLog from './audit-log.model.js';

export const auditLogRepository = {
  async create(data) {
    return AuditLog.create(data);
  },

  async list(filter, sort, skip, limit) {
    return AuditLog.find(filter).sort(sort).skip(skip).limit(limit).populate('admin', 'name email').lean();
  },

  async count(filter) {
    return AuditLog.countDocuments(filter);
  },

  serialize(log) {
    return {
      id: log._id.toString(),
      admin: log.admin
        ? { id: String(log.admin._id ?? log.admin), name: log.admin.name, email: log.admin.email }
        : null,
      action: log.action,
      targetType: log.targetType,
      targetId: log.targetId ?? null,
      details: log.details ?? null,
      createdAt: log.createdAt,
    };
  },
};
