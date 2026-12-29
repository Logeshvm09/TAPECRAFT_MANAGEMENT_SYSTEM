import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import AdminUser from '../models/AdminUser.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createHttpError } from '../utils/httpError.js';

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

/**
 * Require a valid JWT belonging to an active AdminUser.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  if (!env.jwtSecret) {
    throw createHttpError(500, 'Server authentication is not configured (missing JWT_SECRET)');
  }

  const token = extractBearerToken(req);
  if (!token) {
    throw createHttpError(401, 'Authentication required');
  }

  const payload = jwt.verify(token, env.jwtSecret);
  const admin = await AdminUser.findById(payload.sub);

  if (!admin || !admin.isActive) {
    throw createHttpError(401, 'Authentication failed: account inactive or not found');
  }

  req.admin = admin;
  next();
});

/**
 * Attach req.admin if a valid Bearer token is provided; otherwise treat request as public.
 */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token || !env.jwtSecret) {
    return next();
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const admin = await AdminUser.findById(payload.sub);
    if (admin && admin.isActive) {
      req.admin = admin;
    }
  } catch {
    // Public routes proceed unauthenticated if optional token is invalid/expired
  }

  next();
});

/**
 * Restrict access to specified admin roles.
 * @param  {...string} allowedRoles
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.admin || !allowedRoles.includes(req.admin.role)) {
      return next(createHttpError(403, 'Insufficient permissions for this operation'));
    }
    return next();
  };
}
