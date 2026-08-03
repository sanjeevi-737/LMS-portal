import { AppError } from '../../utils/AppError.js';
import { getPagination, paginateResult } from '../../utils/pagination.js';
import { notificationRepository } from './notification.repository.js';

const NOTIFICATION_SORT = { createdAt: -1 };

export const notificationService = {
  async create(userId, { type = 'system', title, message, link = null }) {
    const notification = await notificationRepository.create({ user: userId, type, title, message, link });
    return notificationRepository.serialize(notification);
  },

  async listForUser(userId, query) {
    const { page, limit, skip } = getPagination(query, { page: 1, limit: 20, maxLimit: 100 });
    const unreadOnly = query.unreadOnly === 'true' || query.unreadOnly === true;
    const filter = unreadOnly ? { readAt: null } : {};
    const [items, total] = await Promise.all([
      notificationRepository.listForUser(userId, filter, NOTIFICATION_SORT, skip, limit),
      notificationRepository.countForUser(userId, filter),
    ]);
    const { data, pagination } = paginateResult(items.map(notificationRepository.serialize), total, page, limit);
    return { notifications: data, pagination };
  },

  async unreadCount(userId) {
    return notificationRepository.countForUser(userId, { readAt: null });
  },

  async markRead(userId, id) {
    const notification = await notificationRepository.findOwned(userId, id);
    if (!notification) throw new AppError('Notification not found', 404);
    if (!notification.readAt) {
      notification.readAt = new Date();
      await notification.save();
    }
    return notificationRepository.serialize(notification);
  },

  async markAllRead(userId) {
    await notificationRepository.markAllRead(userId);
    return { updated: true };
  },
};
