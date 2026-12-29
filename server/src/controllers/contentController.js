import SiteContent, { CONTENT_CATEGORIES } from '../models/SiteContent.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createHttpError } from '../utils/httpError.js';
import { cleanStringArray, sanitizeStringMap } from '../utils/validators.js';

const SECTION_KEY_REGEX = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;

/**
 * GET /api/content
 * Public sees published sections; authenticated admin with ?includeUnpublished=true sees all.
 * Optional ?category=blog|faq|industry|... filter.
 */
export const listContent = asyncHandler(async (req, res) => {
  const includeUnpublished = Boolean(req.admin) && req.query.includeUnpublished === 'true';
  const filter = includeUnpublished ? {} : { isPublished: true };

  if (req.query.category) {
    const cat = String(req.query.category).trim().toLowerCase();
    if (!CONTENT_CATEGORIES.includes(cat)) {
      throw createHttpError(400, `Invalid category filter. Allowed: ${CONTENT_CATEGORIES.join(', ')}`);
    }
    filter.category = cat;
  }

  const sections = await SiteContent.find(filter)
    .sort({ displayOrder: 1, sectionKey: 1 })
    .lean();

  res.json({
    status: 'ok',
    data: sections
  });
});

/**
 * GET /api/content/:sectionKey
 */
export const getContentBySection = asyncHandler(async (req, res) => {
  const sectionKey = String(req.params.sectionKey || '').trim().toLowerCase();
  if (!SECTION_KEY_REGEX.test(sectionKey)) {
    throw createHttpError(400, 'Invalid sectionKey format');
  }

  const section = await SiteContent.findOne({ sectionKey }).lean();
  if (!section || (!section.isPublished && !req.admin)) {
    throw createHttpError(404, 'Content section not found');
  }

  res.json({
    status: 'ok',
    data: section
  });
});

/**
 * PUT /api/content/:sectionKey (Admin)
 * Create or update a CMS content section.
 */
export const upsertContentBySection = asyncHandler(async (req, res) => {
  const sectionKey = String(req.params.sectionKey || '').trim().toLowerCase();
  if (!SECTION_KEY_REGEX.test(sectionKey)) {
    throw createHttpError(
      400,
      'sectionKey must contain lowercase letters, numbers, and underscores only'
    );
  }

  const {
    title,
    subtitle,
    body,
    items,
    metadata,
    category,
    tags,
    displayOrder,
    publishedAt,
    isPublished,
    isTestRecord
  } = req.body || {};

  if (items !== undefined && !Array.isArray(items)) {
    throw createHttpError(400, 'items must be an array of { label, value, description, imageUrl, link }');
  }

  if (category !== undefined && !CONTENT_CATEGORIES.includes(String(category).trim().toLowerCase())) {
    throw createHttpError(400, `category must be one of: ${CONTENT_CATEGORIES.join(', ')}`);
  }

  const existing = await SiteContent.findOne({ sectionKey });
  const isNew = !existing;
  const doc = existing || new SiteContent({ sectionKey });

  if (title !== undefined) doc.title = typeof title === 'string' ? title.trim() : '';
  if (subtitle !== undefined) doc.subtitle = typeof subtitle === 'string' ? subtitle.trim() : '';
  if (body !== undefined) doc.body = typeof body === 'string' ? body.trim() : '';
  if (items !== undefined) doc.items = items;
  if (metadata !== undefined) doc.metadata = sanitizeStringMap(metadata);
  if (category !== undefined) doc.category = String(category).trim().toLowerCase();
  if (tags !== undefined) doc.tags = cleanStringArray(tags, 20, 50);
  if (displayOrder !== undefined) doc.displayOrder = Number(displayOrder) || 0;
  if (publishedAt !== undefined) doc.publishedAt = publishedAt ? new Date(publishedAt) : null;
  if (isPublished !== undefined) doc.isPublished = Boolean(isPublished);
  if (isTestRecord !== undefined) doc.isTestRecord = Boolean(isTestRecord);
  doc.updatedBy = req.admin._id;

  await doc.save();

  res.status(isNew ? 201 : 200).json({
    status: 'ok',
    data: doc
  });
});

/**
 * DELETE /api/content/:sectionKey (Admin)
 */
export const deleteContentBySection = asyncHandler(async (req, res) => {
  const sectionKey = String(req.params.sectionKey || '').trim().toLowerCase();
  if (!SECTION_KEY_REGEX.test(sectionKey)) {
    throw createHttpError(400, 'Invalid sectionKey format');
  }

  const deleted = await SiteContent.findOneAndDelete({ sectionKey });
  if (!deleted) {
    throw createHttpError(404, 'Content section not found');
  }

  res.json({
    status: 'ok',
    message: 'Content section deleted'
  });
});
