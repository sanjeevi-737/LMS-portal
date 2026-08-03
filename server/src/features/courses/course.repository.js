import Course from './course.model.js';

const courseListSelect =
  '-modules -requirements -outcomes -promoVideoUrl -description';

export const courseRepository = {
  async create(data) {
    return Course.create(data);
  },

  async findById(id) {
    return Course.findById(id);
  },

  async findByIdDetailed(id) {
    return Course.findById(id)
      .populate('instructor', 'name avatar role')
      .populate('category', 'name slug');
  },

  async findBySlug(slug) {
    return Course.findOne({ slug });
  },

  async findBySlugDetailed(slug) {
    return Course.findOne({ slug })
      .populate('instructor', 'name avatar role')
      .populate('category', 'name slug');
  },

  async listPublic(query, sort, skip, limit) {
    return Course.find(query)
      .sort(sort)
      .select(courseListSelect)
      .populate('instructor', 'name avatar')
      .populate('category', 'name slug')
      .skip(skip)
      .limit(limit)
      .lean();
  },

  async countPublic(query) {
    return Course.countDocuments(query);
  },

  async listFiltered(query, sort, skip, limit) {
    return Course.find(query)
      .sort(sort)
      .select(courseListSelect)
      .populate('instructor', 'name avatar')
      .populate('category', 'name slug')
      .skip(skip)
      .limit(limit)
      .lean();
  },

  async countAll(query = {}) {
    return Course.countDocuments(query);
  },

  async listByInstructor(instructorId) {
    return Course.find({ instructor: instructorId })
      .sort({ updatedAt: -1 })
      .select(courseListSelect)
      .populate('category', 'name slug');
  },

  async listAll() {
    return Course.find()
      .sort({ updatedAt: -1 })
      .select(courseListSelect)
      .populate('instructor', 'name avatar')
      .populate('category', 'name slug');
  },

  async listByIds(ids) {
    return Course.find({ _id: { $in: ids } })
      .select(courseListSelect)
      .populate('instructor', 'name avatar')
      .populate('category', 'name slug');
  },

  async updateById(id, data) {
    return Course.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  },

  async deleteById(id) {
    return Course.findByIdAndDelete(id);
  },

  async updateAverageRating(courseId, average, count) {
    return Course.findByIdAndUpdate(
      courseId,
      { averageRating: Math.round(average * 10) / 10, ratingCount: count },
      { new: true }
    );
  },

  async incrementEnrollment(id) {
    return Course.findByIdAndUpdate(id, { $inc: { enrollmentCount: 1 } }, { new: true });
  },

  async decrementEnrollment(id) {
    return Course.findByIdAndUpdate(id, { $inc: { enrollmentCount: -1 } }, { new: true });
  },
};
