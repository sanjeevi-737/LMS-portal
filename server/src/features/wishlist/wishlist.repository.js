import Wishlist from './wishlist.model.js';

export const wishlistRepository = {
  async add(userId, courseId) {
    const item = await Wishlist.findOneAndUpdate(
      { user: userId, course: courseId },
      { $setOnInsert: { user: userId, course: courseId } },
      { new: true, upsert: true }
    );
    return item;
  },

  async remove(userId, courseId) {
    return Wishlist.findOneAndDelete({ user: userId, course: courseId });
  },

  async findByUser(userId) {
    return Wishlist.find({ user: userId })
      .sort({ createdAt: -1 })
      .populate('course', 'title slug thumbnail price isFree level language averageRating enrollmentCount totalLessons totalDuration shortDescription')
      .populate({ path: 'course', populate: { path: 'instructor', select: 'name avatar' } })
      .populate('course.category', 'name slug');
  },

  async isWishlisted(userId, courseId) {
    return Wishlist.exists({ user: userId, course: courseId });
  },
};
