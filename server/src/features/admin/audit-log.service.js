import { auditLogRepository } from './audit-log.repository.js';

export const auditLog = async (adminId, action, { targetType, targetId = null, details = null } = {}) => {
  await auditLogRepository.create({ admin: adminId, action, targetType, targetId, details });
};
