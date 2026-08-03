import mongoose from 'mongoose';
import multer from 'multer';
import { logger } from '../utils/logger.js';
import { AppError } from '../utils/AppError.js';

const isDev = () => process.env.NODE_ENV === 'development';

export const notFoundHandler = (req, res, next) => {
  next(new AppError(`Route ${req.method} ${req.originalUrl} not found`, 404));
};

export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let error = err;

  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    error = new AppError('Invalid resource identifier', 400);
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    error = new AppError('Validation failed', 400, details);
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    error = new AppError(`${field} already in use`, 409);
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    error = new AppError(`File upload failed: ${err.message}`, 400);
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    error = new AppError('Invalid token', 401);
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    error = new AppError('Token has expired', 401);
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    error = new AppError('Invalid JSON payload', 400);
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    error = new AppError('Payload too large', 413);
  } else if (!err.isOperational) {
    statusCode = 500;
    error = new AppError(
      process.env.NODE_ENV === 'production'
        ? 'Something went wrong on our end'
        : err.message || 'Internal server error',
      500
    );
    logger.error(err);
  }

  res.status(statusCode).json({
    success: false,
    message: error.message,
    ...(error.details ? { errors: error.details } : {}),
    ...(isDev() ? { stack: error.stack } : {}),
  });
};
