import fs from 'node:fs/promises';
import path from 'node:path';
import CustomizationRequest, { CUSTOMIZATION_STATUSES } from '../models/CustomizationRequest.js';
import Product from '../models/Product.js';
import ProductCategory from '../models/ProductCategory.js';
import { ARTWORK_UPLOAD_DIR } from '../middleware/uploadMiddleware.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createHttpError } from '../utils/httpError.js';
import {
  escapeRegex,
  isValidEmail,
  isValidObjectId,
  parsePagination,
  SAFE_ARTWORK_URL_REGEX
} from '../utils/validators.js';

const LOCAL_ARTWORK_PREFIX = '/uploads/artwork/';

async function cleanupOrphanArtwork(files) {
  for (const file of files || []) {
    const url = file?.url || '';
    if (!url.startsWith(LOCAL_ARTWORK_PREFIX) || !SAFE_ARTWORK_URL_REGEX.test(url)) continue;
    const stillUsed = await CustomizationRequest.exists({ 'artworkFiles.url': url });
    if (stillUsed) continue;
    const filename = url.slice(LOCAL_ARTWORK_PREFIX.length);
    const resolved = path.resolve(ARTWORK_UPLOAD_DIR, filename);
    if (resolved.startsWith(ARTWORK_UPLOAD_DIR + path.sep)) {
      await fs.unlink(resolved).catch(() => {});
    }
  }
}

/**
 * POST /api/customizations (Public)
 * Create a custom tape printing / specification request with validated artwork metadata.
 */
export const createCustomizationRequest = asyncHandler(async (req, res) => {
  const {
    customerName,
    contactName,
    companyName,
    email,
    phone,
    category,
    product,
    tapeSize,
    baseColor,
    printingOption,
    printColorsCount,
    requiredQuantity,
    logoText,
    artworkFiles,
    requirements
  } = req.body || {};

  const resolvedName = customerName || contactName;
  if (!resolvedName || typeof resolvedName !== 'string' || resolvedName.trim().length < 2) {
    throw createHttpError(400, 'Customer name (min 2 characters) is required');
  }
  if (!companyName || typeof companyName !== 'string' || companyName.trim().length < 2) {
    throw createHttpError(400, 'Company name (min 2 characters) is required');
  }
  if (!isValidEmail(email)) {
    throw createHttpError(400, 'Valid email address is required');
  }
  if (!tapeSize || typeof tapeSize !== 'string' || !tapeSize.trim()) {
    throw createHttpError(400, 'Tape size is required');
  }
  if (!requiredQuantity || typeof requiredQuantity !== 'string' || !requiredQuantity.trim()) {
    throw createHttpError(400, 'Required order quantity is required');
  }

  let verifiedCategoryId = null;
  if (category) {
    if (!isValidObjectId(String(category))) throw createHttpError(400, 'Invalid category reference ID');
    const exists = await ProductCategory.exists({ _id: category, isActive: true });
    if (!exists) throw createHttpError(404, 'Referenced category not found');
    verifiedCategoryId = category;
  }

  let verifiedProductId = null;
  if (product) {
    if (!isValidObjectId(String(product))) throw createHttpError(400, 'Invalid product reference ID');
    const exists = await Product.exists({ _id: product, isActive: true });
    if (!exists) throw createHttpError(404, 'Referenced product not found');
    verifiedProductId = product;
  }

  const sanitizedArtwork = [];
  if (artworkFiles !== undefined) {
    if (!Array.isArray(artworkFiles)) {
      throw createHttpError(400, 'artworkFiles must be an array');
    }
    for (const file of artworkFiles.slice(0, 3)) {
      if (!file || typeof file.url !== 'string' || !SAFE_ARTWORK_URL_REGEX.test(file.url.trim())) {
        throw createHttpError(400, 'Artwork files must reference valid uploaded artwork URLs');
      }
      sanitizedArtwork.push({
        url: file.url.trim(),
        filename: typeof file.filename === 'string' ? file.filename.trim() : '',
        originalName: typeof file.originalName === 'string' ? file.originalName.trim() : '',
        mimeType: typeof file.mimeType === 'string' ? file.mimeType.trim() : '',
        size: Number.isFinite(Number(file.size)) ? Math.max(0, Number(file.size)) : 0
      });
    }
  }

  const doc = await CustomizationRequest.create({
    customerName: resolvedName.trim(),
    companyName: companyName.trim(),
    email: email.trim().toLowerCase(),
    phone: typeof phone === 'string' ? phone.trim() : '',
    category: verifiedCategoryId,
    product: verifiedProductId,
    tapeSize: tapeSize.trim(),
    baseColor: typeof baseColor === 'string' ? baseColor.trim() : '',
    printingOption: typeof printingOption === 'string' ? printingOption.trim() : '',
    printColorsCount: typeof printColorsCount === 'string' ? printColorsCount.trim() : '',
    requiredQuantity: requiredQuantity.trim(),
    logoText: typeof logoText === 'string' ? logoText.trim() : '',
    artworkFiles: sanitizedArtwork,
    requirements: typeof requirements === 'string' ? requirements.trim() : '',
    status: 'new',
    statusHistory: [{ status: 'new', note: 'Customization request submitted', changedAt: new Date() }],
    adminNotes: '',
    isTestRecord: false
  });

  res.status(201).json({
    status: 'ok',
    message: 'Customization request submitted successfully',
    data: {
      id: doc._id,
      companyName: doc.companyName,
      status: doc.status,
      createdAt: doc.createdAt
    }
  });
});

/**
 * GET /api/customizations (Admin)
 */
export const listCustomizationRequests = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) {
    const status = String(req.query.status).trim();
    if (!CUSTOMIZATION_STATUSES.includes(status)) {
      throw createHttpError(400, `Invalid status filter. Allowed: ${CUSTOMIZATION_STATUSES.join(', ')}`);
    }
    filter.status = status;
  }
  if (req.query.search && String(req.query.search).trim()) {
    const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [
      { companyName: regex },
      { customerName: regex },
      { email: regex },
      { logoText: regex }
    ];
  }

  const { page, limit, skip } = parsePagination(req.query);

  const [items, total, groupedCounts] = await Promise.all([
    CustomizationRequest.find(filter)
      .populate('category', 'name slug')
      .populate('product', 'name slug sku')
      .populate('updatedBy', 'name email')
      .populate('statusHistory.changedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    CustomizationRequest.countDocuments(filter),
    CustomizationRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
  ]);

  const countsByStatus = CUSTOMIZATION_STATUSES.reduce((acc, s) => ({ ...acc, [s]: 0 }), {});
  for (const row of groupedCounts) {
    countsByStatus[row._id] = row.count;
  }

  res.json({
    status: 'ok',
    data: items,
    countsByStatus,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  });
});

/**
 * GET /api/customizations/:id (Admin)
 */
export const getCustomizationRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw createHttpError(400, 'Invalid customization request ID');

  const doc = await CustomizationRequest.findById(id)
    .populate('category', 'name slug')
    .populate('product', 'name slug sku')
    .populate('updatedBy', 'name email')
    .populate('statusHistory.changedBy', 'name email')
    .lean();

  if (!doc) throw createHttpError(404, 'Customization request not found');
  res.json({ status: 'ok', data: doc });
});

/**
 * PATCH /api/customizations/:id (Admin / Super Admin)
 */
export const updateCustomizationRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw createHttpError(400, 'Invalid customization request ID');

  const doc = await CustomizationRequest.findById(id);
  if (!doc) throw createHttpError(404, 'Customization request not found');

  const { status, adminNotes, statusNote } = req.body || {};
  if (status === undefined && adminNotes === undefined) {
    throw createHttpError(400, 'Provide status and/or adminNotes to update');
  }

  const previousStatus = doc.status;
  if (status !== undefined) {
    if (!CUSTOMIZATION_STATUSES.includes(status)) {
      throw createHttpError(400, `Status must be one of: ${CUSTOMIZATION_STATUSES.join(', ')}`);
    }
    doc.status = status;
  }
  if (adminNotes !== undefined) {
    if (typeof adminNotes !== 'string') throw createHttpError(400, 'adminNotes must be a string');
    doc.adminNotes = adminNotes.trim();
  }

  if ((status !== undefined && status !== previousStatus) || (typeof statusNote === 'string' && statusNote.trim())) {
    doc.statusHistory.push({
      status: doc.status,
      note:
        typeof statusNote === 'string' && statusNote.trim()
          ? statusNote.trim()
          : `Status updated from ${previousStatus} to ${doc.status}`,
      changedBy: req.admin._id,
      changedAt: new Date()
    });
  }

  doc.updatedBy = req.admin._id;
  await doc.save();

  const populated = await CustomizationRequest.findById(doc._id)
    .populate('category', 'name slug')
    .populate('product', 'name slug sku')
    .populate('updatedBy', 'name email')
    .populate('statusHistory.changedBy', 'name email')
    .lean();

  res.json({ status: 'ok', data: populated });
});

/**
 * DELETE /api/customizations/:id (Admin / Super Admin)
 */
export const deleteCustomizationRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) throw createHttpError(400, 'Invalid customization request ID');

  const deleted = await CustomizationRequest.findByIdAndDelete(id);
  if (!deleted) throw createHttpError(404, 'Customization request not found');

  await cleanupOrphanArtwork(deleted.artworkFiles);
  res.json({ status: 'ok', message: 'Customization request deleted' });
});
