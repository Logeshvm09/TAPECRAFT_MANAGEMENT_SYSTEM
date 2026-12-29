import env from '../config/env.js';

/**
 * Handle unmatched routes with a 404 JSON response.
 */
export function notFoundHandler(req, _res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

/**
 * Centralized Express error handler normalizing Mongoose, Multer, JWT, and HTTP errors.
 */
export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let details = err.details || undefined;

  if (err.name === 'MulterError') {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded file exceeds the maximum allowed size limit';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'Exceeded the maximum number of files allowed per upload';
    } else {
      message = err.message || 'File upload failed';
    }
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((fieldErr) => ({
      field: fieldErr.path,
      message: fieldErr.message
    }));
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for field "${err.path}"`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = err.keyPattern ? Object.keys(err.keyPattern) : ['record'];
    message = `Duplicate value for ${duplicateFields.join(', ')}`;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired authentication token';
  }

  if (statusCode >= 500) {
    console.error('[API Error]', err.message);
  }

  res.status(statusCode).json({
    status: 'error',
    message,
    ...(details && { details }),
    ...(env.nodeEnv === 'development' && statusCode >= 500 && { stack: err.stack })
  });
}
