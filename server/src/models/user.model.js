import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const ROLES = Object.freeze(['student', 'instructor', 'admin']);
export const OAUTH_PROVIDERS = Object.freeze(['google', 'github']);

const PRIVATE_FIELDS = Object.freeze([
  'password',
  'emailVerificationToken',
  'emailVerificationTokenExpires',
  'passwordResetToken',
  'passwordResetTokenExpires',
  'passwordChangedAt',
  'refreshTokenVersion',
]);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: { values: ROLES, message: 'Invalid role' },
      default: 'student',
      index: true,
    },
    avatar: { type: String, default: null },
    isVerified: { type: Boolean, default: false },
    isInstructorApproved: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    twoFactorEnabled: { type: Boolean, default: false },
    oauth: {
      provider: {
        type: String,
        enum: { values: OAUTH_PROVIDERS, message: 'Invalid OAuth provider' },
      },
      providerId: { type: String },
    },
    emailVerificationToken: { type: String, select: false },
    emailVerificationTokenExpires: { type: Date, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetTokenExpires: { type: Date, select: false },
    passwordChangedAt: { type: Date, select: false },
    refreshTokenVersion: { type: Number, default: 0, select: false },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  this.passwordChangedAt = new Date();
  return next();
});

userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    avatar: this.avatar,
    isVerified: this.isVerified,
    isInstructorApproved: this.isInstructorApproved,
    isActive: this.isActive,
    twoFactorEnabled: this.twoFactorEnabled,
    createdAt: this.createdAt,
  };
};

userSchema.statics.secretFields = () => PRIVATE_FIELDS.map((field) => `+${field}`).join(' ');

const User = mongoose.model('User', userSchema);
export default User;
