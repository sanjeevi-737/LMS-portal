import Notification from './notification.model.js';

export const notificationRepository = {
  async create(data) {
    return Notification.create(data);
  },

  async listForUser(userId, filter, sort, skip, limit) {
    return Notification.find({ user: userId, ...filter }).sort(sort).skip(skip).limit(limit).lean();
  },

  async countForUser(userId, filter = {}) {
    return Notification.countDocuments({ user: userId, ...filter });
  },

  async findOwned(userId, id) {
    return Notification.findOne({ _id: id, user: userId });
  },

  async markRead(userId, id) {
    return Notification.findOneAndUpdate(
      { _id: id, user: userId, readAt: null },
      { $set: { readAt: new Date() } },
      { new: true }
    );
  },

  async markAllRead(userId) {
    return Notification.updateMany({ user: userId, readAt: null }, { $set: { readAt: new Date() } });
  },

  serialize(notification) {
    return {
      id: notification._id.toString(),
      type: notification.type,
      title: notification.title,
      message: notification.message,
      link: notification.link ?? null,
      readAt: notification.readAt ?? null,
      createdAt: notification.createdAt,
    };
  },
};
