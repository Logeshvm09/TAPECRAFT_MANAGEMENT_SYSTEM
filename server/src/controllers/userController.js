import AdminUser, { ADMIN_ROLES } from '../models/AdminUser.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createHttpError } from '../utils/httpError.js';
import { isValidEmail, isValidObjectId, validateStrongPassword } from '../utils/validators.js';

function serializeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

async function ensureAnotherActiveSuperAdminExists(excludeUserId) {
  const count = await AdminUser.countDocuments({
    _id: { $ne: excludeUserId },
    role: 'super_admin',
    isActive: true
  });
  return count > 0;
}

/**
 * GET /api/users (Super Admin only)
 */
export const listAdminUsers = asyncHandler(async (_req, res) => {
  const users = await AdminUser.find({}).sort({ createdAt: 1 }).lean();
  res.json({
    status: 'ok',
    data: users.map(serializeUser)
  });
});

/**
 * POST /api/users (Super Admin only)
 */
export const createAdminUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, isActive } = req.body || {};

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    throw createHttpError(400, 'Admin name (min 2 characters) is required');
  }
  if (!isValidEmail(email)) {
    throw createHttpError(400, 'Valid email address is required');
  }

  const passwordCheck = validateStrongPassword(password);
  if (!passwordCheck.valid) {
    throw createHttpError(400, passwordCheck.message);
  }

  const assignedRole = role !== undefined ? String(role).trim() : 'admin';
  if (!ADMIN_ROLES.includes(assignedRole)) {
    throw createHttpError(400, `Role must be one of: ${ADMIN_ROLES.join(', ')}`);
  }

  const passwordHash = await AdminUser.hashPassword(password);
  const created = await AdminUser.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash,
    role: assignedRole,
    isActive: isActive !== undefined ? Boolean(isActive) : true
  });

  res.status(201).json({
    status: 'ok',
    data: serializeUser(created)
  });
});

/**
 * PATCH /api/users/:id (Super Admin only)
 */
export const updateAdminUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid admin user ID');
  }

  const target = await AdminUser.findById(id);
  if (!target) {
    throw createHttpError(404, 'Admin user not found');
  }

  const { name, email, role, isActive, newPassword } = req.body || {};

  const nextRole = role !== undefined ? String(role).trim() : target.role;
  const nextActive = isActive !== undefined ? Boolean(isActive) : target.isActive;

  if (role !== undefined && !ADMIN_ROLES.includes(nextRole)) {
    throw createHttpError(400, `Role must be one of: ${ADMIN_ROLES.join(', ')}`);
  }

  if (target.role === 'super_admin' && (nextRole !== 'super_admin' || !nextActive)) {
    const hasBackup = await ensureAnotherActiveSuperAdminExists(target._id);
    if (!hasBackup) {
      throw createHttpError(
        409,
        'Cannot demote or deactivate the only active super_admin account'
      );
    }
  }

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2) {
      throw createHttpError(400, 'Admin name (min 2 characters) cannot be empty');
    }
    target.name = name.trim();
  }
  if (email !== undefined) {
    if (!isValidEmail(email)) {
      throw createHttpError(400, 'Valid email address is required');
    }
    target.email = email.trim().toLowerCase();
  }
  if (newPassword !== undefined && newPassword !== '') {
    const pwCheck = validateStrongPassword(newPassword);
    if (!pwCheck.valid) {
      throw createHttpError(400, pwCheck.message);
    }
    target.passwordHash = await AdminUser.hashPassword(newPassword);
  }

  target.role = nextRole;
  target.isActive = nextActive;
  await target.save();

  res.json({
    status: 'ok',
    data: serializeUser(target)
  });
});

/**
 * DELETE /api/users/:id (Super Admin only)
 */
export const deleteAdminUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid admin user ID');
  }

  if (req.admin._id.toString() === id) {
    throw createHttpError(409, 'You cannot delete your own currently signed-in account');
  }

  const target = await AdminUser.findById(id);
  if (!target) {
    throw createHttpError(404, 'Admin user not found');
  }

  if (target.role === 'super_admin') {
    const hasBackup = await ensureAnotherActiveSuperAdminExists(target._id);
    if (!hasBackup) {
      throw createHttpError(409, 'Cannot delete the only active super_admin account');
    }
  }

  await AdminUser.findByIdAndDelete(id);

  res.json({
    status: 'ok',
    message: 'Admin user deleted'
  });
});
