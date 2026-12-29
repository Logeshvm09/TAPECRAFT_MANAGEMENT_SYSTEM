import mongoose from 'mongoose';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SAFE_MEDIA_IMAGE_REGEX =
  /^(\/uploads\/(products|categories|media)\/[0-9a-f-]{36}\.(jpg|png|webp)|\/assets\/media\/[a-z0-9/_-]+\.(jpg|jpeg|png|webp|svg)|https?:\/\/.+)$/i;

export const SAFE_PDF_URL_REGEX =
  /^(\/uploads\/(datasheets|media)\/[0-9a-f-]{36}\.pdf|https?:\/\/.+)$/i;

export const SAFE_ARTWORK_URL_REGEX =
  /^\/uploads\/artwork\/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/i;

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function cleanStringArray(arr, maxItems = 40, maxLen = 80) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
    .slice(0, maxItems)
    .map((item) => item.slice(0, maxLen));
}

/**
 * Sanitize flat key-value string maps while blocking prototype/NoSQL $-prefixed keys.
 */
export function sanitizeStringMap(input, maxEntries = 30, maxKeyLen = 80, maxValLen = 500) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const result = {};
  let count = 0;
  for (const [rawKey, rawVal] of Object.entries(input)) {
    if (count >= maxEntries) break;
    const key = String(rawKey).trim().slice(0, maxKeyLen);
    if (!key || key.startsWith('$') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue;
    }
    if (typeof rawVal === 'string' || typeof rawVal === 'number' || typeof rawVal === 'boolean') {
      const val = String(rawVal).trim().slice(0, maxValLen);
      if (val) {
        result[key] = val;
        count += 1;
      }
    }
  }
  return result;
}

export function isValidObjectId(value) {
  return typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);
}

export function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

/**
 * Convert an arbitrary title or name into a URL-safe lowercase slug.
 * @param {string} value
 */
export function toSlug(value) {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Enforce strong admin password complexity.
 * @param {string} password
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateStrongPassword(password) {
  if (typeof password !== 'string' || password.length < 10) {
    return { valid: false, message: 'Password must be at least 10 characters long' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must include at least one uppercase letter' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must include at least one lowercase letter' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must include at least one digit' };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { valid: false, message: 'Password must include at least one special character' };
  }
  return { valid: true };
}

/**
 * Parse bounded pagination parameters from Express query strings.
 */
export function parsePagination(query, defaultLimit = 20, maxLimit = 100) {
  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, maxLimit) : defaultLimit;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}
