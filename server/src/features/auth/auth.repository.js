import User from '../../models/user.model.js';

export const authRepository = {
  async create(data) {
    return User.create(data);
  },

  async findById(id, { withSecrets = false } = {}) {
    let query = User.findById(id);
    if (withSecrets) query = query.select(User.secretFields());
    return query.exec();
  },

  async findByEmail(email, { withSecrets = false } = {}) {
    let query = User.findOne({ email: email.toLowerCase() });
    if (withSecrets) query = query.select(User.secretFields());
    return query.exec();
  },

  async findByEmailVerificationToken(hash, email) {
    return User.findOne({
      email: email.toLowerCase(),
      emailVerificationToken: hash,
      emailVerificationTokenExpires: { $gt: new Date() },
    })
      .select(User.secretFields())
      .exec();
  },

  async findByPasswordResetToken(hash, email) {
    return User.findOne({
      email: email.toLowerCase(),
      passwordResetToken: hash,
      passwordResetTokenExpires: { $gt: new Date() },
    })
      .select(User.secretFields())
      .exec();
  },

  async updateById(id, data) {
    return User.findByIdAndUpdate(id, data, { new: true, runValidators: true }).exec();
  },
};
