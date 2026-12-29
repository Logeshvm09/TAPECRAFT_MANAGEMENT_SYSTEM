import Enquiry, { ENQUIRY_STATUSES, ENQUIRY_TYPES } from '../models/Enquiry.js';
import Product from '../models/Product.js';
import ProductCategory from '../models/ProductCategory.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createHttpError } from '../utils/httpError.js';
import { escapeRegex, isValidEmail, isValidObjectId, parsePagination } from '../utils/validators.js';

/**
 * POST /api/enquiries (Public)
 * Always forces initial status='new' and strips admin-only fields.
 */
export const createEnquiry = asyncHandler(async (req, res) => {
  const {
    companyName,
    contactName,
    customerName,
    email,
    phone,
    location,
    product,
    category,
    productCategory,
    subject,
    estimatedQuantity,
    requiredQuantity,
    tapeSize,
    enquiryType,
    customizationRequirements,
    printingOptions,
    artworkFiles,
    message
  } = req.body || {};

  const resolvedContactName = contactName || customerName;

  if (!companyName || typeof companyName !== 'string' || companyName.trim().length < 2) {
    throw createHttpError(400, 'Company name (min 2 characters) is required');
  }
  if (!resolvedContactName || typeof resolvedContactName !== 'string' || resolvedContactName.trim().length < 2) {
    throw createHttpError(400, 'Contact name (min 2 characters) is required');
  }
  if (!isValidEmail(email)) {
    throw createHttpError(400, 'Valid email address is required');
  }
  if (!message || typeof message !== 'string' || message.trim().length < 10) {
    throw createHttpError(400, 'Enquiry message (min 10 characters) is required');
  }

  let verifiedProductId = null;
  if (product) {
    if (!isValidObjectId(String(product))) {
      throw createHttpError(400, 'Invalid product reference ID');
    }
    const exists = await Product.exists({ _id: product, isActive: true });
    if (!exists) throw createHttpError(404, 'Referenced product not found');
    verifiedProductId = product;
  }

  let verifiedCategoryId = null;
  const rawCategory = category || productCategory;
  if (rawCategory) {
    if (!isValidObjectId(String(rawCategory))) {
      throw createHttpError(400, 'Invalid category reference ID');
    }
    const exists = await ProductCategory.exists({ _id: rawCategory, isActive: true });
    if (!exists) throw createHttpError(404, 'Referenced category not found');
    verifiedCategoryId = rawCategory;
  }

  const normalizedType =
    typeof enquiryType === 'string' && ENQUIRY_TYPES.includes(enquiryType.trim())
      ? enquiryType.trim()
      : 'quote';

  const qtyText =
    typeof requiredQuantity === 'string' && requiredQuantity.trim()
      ? requiredQuantity.trim()
      : typeof estimatedQuantity === 'string'
        ? estimatedQuantity.trim()
        : '';

  const sanitizedArtwork = Array.isArray(artworkFiles)
    ? artworkFiles
        .filter((f) => f && typeof f.url === 'string' && f.url.trim())
        .slice(0, 3)
        .map((f) => ({
          url: f.url.trim(),
          filename: typeof f.filename === 'string' ? f.filename.trim() : '',
          originalName: typeof f.originalName === 'string' ? f.originalName.trim() : '',
          mimeType: typeof f.mimeType === 'string' ? f.mimeType.trim() : '',
          size: Number.isFinite(Number(f.size)) ? Math.max(0, Number(f.size)) : 0
        }))
    : [];

  const enquiry = await Enquiry.create({
    companyName: companyName.trim(),
    contactName: resolvedContactName.trim(),
    email: email.trim().toLowerCase(),
    phone: typeof phone === 'string' ? phone.trim() : '',
    location: typeof location === 'string' ? location.trim() : '',
    product: verifiedProductId,
    category: verifiedCategoryId,
    subject: typeof subject === 'string' ? subject.trim() : '',
    estimatedQuantity: qtyText,
    requiredQuantity: qtyText,
    tapeSize: typeof tapeSize === 'string' ? tapeSize.trim() : '',
    enquiryType: normalizedType,
    customizationRequirements:
      typeof customizationRequirements === 'string' ? customizationRequirements.trim() : '',
    printingOptions: typeof printingOptions === 'string' ? printingOptions.trim() : '',
    artworkFiles: sanitizedArtwork,
    message: message.trim(),
    status: 'new',
    statusHistory: [{ status: 'new', note: 'Enquiry submitted', changedAt: new Date() }],
    adminNotes: '',
    isTestRecord: false
  });

  res.status(201).json({
    status: 'ok',
    message: 'Enquiry submitted successfully',
    data: {
      id: enquiry._id,
      companyName: enquiry.companyName,
      status: enquiry.status,
      createdAt: enquiry.createdAt
    }
  });
});

/**
 * GET /api/enquiries (Admin)
 */
export const listEnquiries = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.query.status) {
    const status = String(req.query.status).trim();
    if (!ENQUIRY_STATUSES.includes(status)) {
      throw createHttpError(400, `Invalid status filter. Allowed: ${ENQUIRY_STATUSES.join(', ')}`);
    }
    filter.status = status;
  }

  if (req.query.search && String(req.query.search).trim()) {
    const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [
      { companyName: regex },
      { contactName: regex },
      { email: regex },
      { subject: regex }
    ];
  }

  const { page, limit, skip } = parsePagination(req.query);

  const [enquiries, total, groupedCounts] = await Promise.all([
    Enquiry.find(filter)
      .populate('product', 'name slug sku')
      .populate('category', 'name slug')
      .populate('updatedBy', 'name email')
      .populate('statusHistory.changedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Enquiry.countDocuments(filter),
    Enquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
  ]);

  const countsByStatus = ENQUIRY_STATUSES.reduce((acc, s) => ({ ...acc, [s]: 0 }), {});
  for (const row of groupedCounts) {
    countsByStatus[row._id] = row.count;
  }

  res.json({
    status: 'ok',
    data: enquiries,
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
 * GET /api/enquiries/:id (Admin)
 */
export const getEnquiry = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid enquiry ID');
  }

  const enquiry = await Enquiry.findById(id)
    .populate('product', 'name slug sku')
    .populate('category', 'name slug')
    .populate('updatedBy', 'name email')
    .populate('statusHistory.changedBy', 'name email')
    .lean();

  if (!enquiry) {
    throw createHttpError(404, 'Enquiry not found');
  }

  res.json({
    status: 'ok',
    data: enquiry
  });
});

/**
 * PATCH /api/enquiries/:id (Admin)
 * Update enquiry status and/or internal adminNotes, appending statusHistory audit trail.
 */
export const updateEnquiry = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid enquiry ID');
  }

  const enquiry = await Enquiry.findById(id);
  if (!enquiry) {
    throw createHttpError(404, 'Enquiry not found');
  }

  const { status, adminNotes, statusNote } = req.body || {};

  if (status === undefined && adminNotes === undefined) {
    throw createHttpError(400, 'Provide status and/or adminNotes to update');
  }

  const previousStatus = enquiry.status;

  if (status !== undefined) {
    if (!ENQUIRY_STATUSES.includes(status)) {
      throw createHttpError(400, `Status must be one of: ${ENQUIRY_STATUSES.join(', ')}`);
    }
    enquiry.status = status;
  }

  if (adminNotes !== undefined) {
    if (typeof adminNotes !== 'string') {
      throw createHttpError(400, 'adminNotes must be a string');
    }
    enquiry.adminNotes = adminNotes.trim();
  }

  if ((status !== undefined && status !== previousStatus) || (typeof statusNote === 'string' && statusNote.trim())) {
    if (!Array.isArray(enquiry.statusHistory)) {
      enquiry.statusHistory = [];
    }
    enquiry.statusHistory.push({
      status: enquiry.status,
      note: typeof statusNote === 'string' ? statusNote.trim() : `Status changed from ${previousStatus} to ${enquiry.status}`,
      changedBy: req.admin._id,
      changedAt: new Date()
    });
  }

  enquiry.updatedBy = req.admin._id;
  await enquiry.save();

  const populated = await Enquiry.findById(enquiry._id)
    .populate('product', 'name slug sku')
    .populate('category', 'name slug')
    .populate('updatedBy', 'name email')
    .populate('statusHistory.changedBy', 'name email')
    .lean();

  res.json({
    status: 'ok',
    data: populated
  });
});

/**
 * DELETE /api/enquiries/:id (Admin)
 */
export const deleteEnquiry = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid enquiry ID');
  }

  const deleted = await Enquiry.findByIdAndDelete(id);
  if (!deleted) {
    throw createHttpError(404, 'Enquiry not found');
  }

  res.json({
    status: 'ok',
    message: 'Enquiry deleted'
  });
});
