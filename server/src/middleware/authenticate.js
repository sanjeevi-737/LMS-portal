import { ACCESS_TOKEN_COOKIE } from '../utils/cookies.js';
import { verifyAccessToken } from '../utils/JWT.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from './asyncHandler.js';
import { authRepository } from '../features/auth/auth.repository.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.split(' ')[1]
    : null;
  const token = req.cookies?.[ACCESS_TOKEN_COOKIE] || bearer;

  if (!token) {
    throw new AppError('Not authenticated. Please log in.', 401);
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new AppError('Session expired. Please log in again.', 401);
  }

  const user = await authRepository.findById(payload.sub);
  if (!user) {
    throw new AppError('The account associated with this session no longer exists', 401);
  }
  if (user.isActive === false) {
    throw new AppError('Account has been deactivated. Please contact support.', 401);
  }

  req.user = {
    id: user._id.toString(),
    role: user.role,
    email: user.email,
    isVerified: user.isVerified,
    isActive: user.isActive,
    isInstructorApproved: user.isInstructorApproved,
  };

  next();
});
