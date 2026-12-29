import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import AdminUser from '../models/AdminUser.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createHttpError } from '../utils/httpError.js';
import { isValidEmail, validateStrongPassword } from '../utils/validators.js';

// Precomputed dummy hash to equalize login timing when email is not found
const DUMMY_PASSWORD_HASH = '$2b$12$CwTycUXWue0Thq9StjUM0uJ8u1q2b3c4d5e6f7g8h9i0j1k2l3m4n';
let setupInFlight = false;

function signAdminToken(admin) {
  if (!env.jwtSecret) {
    throw createHttpError(500, 'Server authentication is not configured (missing JWT_SECRET)');
  }
  return jwt.sign(
    {
      sub: admin._id.toString(),
      role: admin.role
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function serializeAdmin(admin) {
  return {
    id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    isActive: admin.isActive,
    lastLoginAt: admin.lastLoginAt,
    createdAt: admin.createdAt
  };
}

/**
 * GET /api/auth/setup-status
 * Reports whether at least one admin account has been initialized.
 */
export const getSetupStatus = asyncHandler(async (_req, res) => {
  const adminCount = await AdminUser.countDocuments();
  res.json({
    status: 'ok',
    isInitialized: adminCount > 0
  });
});

/**
 * POST /api/auth/setup
 * One-time initial admin creation when zero AdminUser records exist.
 * Guarded by an in-memory mutex and a unique database index (`initialSetupLock`).
 */
export const setupInitialAdmin = asyncHandler(async (req, res) => {
  if (setupInFlight) {
    throw createHttpError(409, 'Initial admin setup is already in progress');
  }
  setupInFlight = true;

  try {
    const existingCount = await AdminUser.countDocuments();
    if (existingCount > 0) {
      throw createHttpError(403, 'Initial admin setup has already been completed');
    }

    if (env.adminSetupToken) {
      const providedToken = req.headers['x-setup-token'] || req.body?.setupToken || '';
      if (providedToken !== env.adminSetupToken) {
        throw createHttpError(403, 'Invalid or missing setup token');
      }
    }

    const { name, email, password } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      throw createHttpError(400, 'Valid admin name (min 2 characters) is required');
    }
    if (!isValidEmail(email)) {
      throw createHttpError(400, 'Valid admin email address is required');
    }

    const passwordCheck = validateStrongPassword(password);
    if (!passwordCheck.valid) {
      throw createHttpError(400, passwordCheck.message);
    }

    const passwordHash = await AdminUser.hashPassword(password);

    let admin;
    try {
      admin = await AdminUser.create({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        passwordHash,
        role: 'super_admin',
        initialSetupLock: 'INITIAL_SUPER_ADMIN',
        lastLoginAt: new Date()
      });
    } catch (err) {
      if (err.code === 11000) {
        throw createHttpError(403, 'Initial admin setup has already been completed');
      }
      throw err;
    }

    const token = signAdminToken(admin);

    res.status(201).json({
      status: 'ok',
      token,
      admin: serializeAdmin(admin)
    });
  } finally {
    setupInFlight = false;
  }
});

/**
 * POST /api/auth/login
 * Authenticate an active AdminUser and return a signed JWT.
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (!isValidEmail(email) || typeof password !== 'string' || !password) {
    throw createHttpError(400, 'Email and password are required');
  }

  const admin = await AdminUser.findOne({ email: email.trim().toLowerCase() }).select(
    '+passwordHash'
  );

  if (!admin) {
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
    throw createHttpError(401, 'Invalid email or password');
  }

  const isPasswordMatch = await admin.comparePassword(password);
  if (!admin.isActive || !isPasswordMatch) {
    throw createHttpError(401, 'Invalid email or password');
  }

  admin.lastLoginAt = new Date();
  await admin.save();

  const token = signAdminToken(admin);

  res.json({
    status: 'ok',
    token,
    admin: serializeAdmin(admin)
  });
});

/**
 * GET /api/auth/me
 * Return authenticated admin profile.
 */
export const getCurrentAdmin = asyncHandler(async (req, res) => {
  res.json({
    status: 'ok',
    admin: serializeAdmin(req.admin)
  });
});

/**
 * POST /api/auth/change-password (Authenticated Admin)
 * Verifies current password before updating with strong password policy.
 */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};

  if (typeof currentPassword !== 'string' || !currentPassword) {
    throw createHttpError(400, 'Current password is required');
  }

  const passwordCheck = validateStrongPassword(newPassword);
  if (!passwordCheck.valid) {
    throw createHttpError(400, passwordCheck.message);
  }

  if (currentPassword === newPassword) {
    throw createHttpError(400, 'New password must differ from current password');
  }

  const admin = await AdminUser.findById(req.admin._id).select('+passwordHash');
  if (!admin || !admin.isActive) {
    throw createHttpError(401, 'Authenticated admin account is inactive or unavailable');
  }

  const isMatch = await admin.comparePassword(currentPassword);
  if (!isMatch) {
    throw createHttpError(401, 'Current password is incorrect');
  }

  admin.passwordHash = await AdminUser.hashPassword(newPassword);
  await admin.save();

  res.json({
    status: 'ok',
    message: 'Password updated successfully'
  });
});
