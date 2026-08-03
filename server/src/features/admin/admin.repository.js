import User from '../../models/user.model.js';
import Course from '../courses/course.model.js';
import Order from '../payments/order.model.js';

export const adminRepository = {
  async listUsers(query, sort, skip, limit) {
    return User.find(query).sort(sort).skip(skip).limit(limit).lean();
  },

  async countUsers(query) {
    return User.countDocuments(query);
  },

  async listAllUsers() {
    return User.find().sort({ createdAt: -1 }).lean();
  },

  async findUserById(id) {
    return User.findById(id);
  },

  async updateUser(id, data) {
    return User.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean();
  },

  async countUsersByRole() {
    return User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]);
  },

  async recentUsers(limit) {
    return User.find().sort({ createdAt: -1 }).limit(limit).lean();
  },

  async findCourseById(id) {
    return Course.findById(id);
  },

  async countCourses(query = {}) {
    return Course.countDocuments(query);
  },

  async listAllCoursesForExport() {
    return Course.find()
      .sort({ createdAt: -1 })
      .populate('instructor', 'name email')
      .populate('category', 'name slug')
      .lean();
  },

  async revenueByDay(days = 30) {
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - (days - 1));
    return Order.aggregate([
      { $match: { status: 'paid', createdAt: { $gte: start } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$amount' },
        },
      },
    ]);
  },

  async topCourses(limit = 5) {
    return Order.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: '$course', revenue: { $sum: '$amount' } } },
      { $sort: { revenue: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'courses',
          localField: '_id',
          foreignField: '_id',
          as: 'course',
        },
      },
      { $unwind: { path: '$course', preserveNullAndEmptyArrays: true } },
    ]);
  },
};
