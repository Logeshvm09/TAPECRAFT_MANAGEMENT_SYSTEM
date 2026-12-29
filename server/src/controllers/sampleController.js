import SampleRequest, { SAMPLE_STATUSES } from '../models/SampleRequest.js';
import Product from '../models/Product.js';
import ProductCategory from '../models/ProductCategory.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createHttpError } from '../utils/httpError.js';
import { escapeRegex, isValidEmail, isValidObjectId, parsePagination } from '../utils/validators.js';

function normalizeDeliveryAddress(input) {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed.length < 5) {
      throw createHttpError(400, 'Delivery address (min 5 characters) is required');
    }
    return {
      line1: trimmed.slice(0, 300),
      city: '',
      state: '',
      postalCode: '',
      country: 'India'
    };
  }
  if (!input || typeof input !== 'object') {
    throw createHttpError(400, 'Delivery address is required');
  }
  const line1 = typeof input.line1 === 'string' ? input.line1.trim() : '';
  if (line1.length < 5) {
    throw createHttpError(400, 'Delivery street/facility address (min 5 characters) is required');
  }
  return {
    line1: line1.slice(0, 300),
    city: typeof input.city === 'string' ? input.city.trim().slice(0, 80) : '',
    state: typeof input.state === 'string' ? input.state.trim().slice(0, 80) : '',
    postalCode: typeof input.postalCode === 'string' ? input.postalCode.trim().slice(0, 20) : '',
    country: typeof input.country === 'string' && input.country.trim() ? input.country.trim().slice(0, 80) : 'India'
  };
}

/**
 * POST /api/samples (Public)
 * Create a B2B product sample request with status forced to 'pending'.
 */
export const createSampleRequest = asyncHandler(async (req, res) => {
  const {
    customerName,
    contactName,
    companyName,
    email,
    phone,
    product,
    category,
    productLabel,
    sampleQuantity,
    tapeSize,
    deliveryAddress,
    additionalRequirements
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
  if (!phone || typeof phone !== 'string' || phone.trim().length < 7) {
    throw createHttpError(400, 'Valid phone number (min 7 characters) is required for sample dispatch');
  }
  if (!sampleQuantity || typeof sampleQuantity !== 'string' || !sampleQuantity.trim()) {
    throw createHttpError(400, 'Required sample quantity is required');
  }

  const normalizedAddress = normalizeDeliveryAddress(deliveryAddress);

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
  if (category) {
    if (!isValidObjectId(String(category))) {
      throw createHttpError(400, 'Invalid category reference ID');
    }
    const exists = await ProductCategory.exists({ _id: category, isActive: true });
    if (!exists) throw createHttpError(404, 'Referenced category not found');
    verifiedCategoryId = category;
  }

  const doc = await SampleRequest.create({
    customerName: resolvedName.trim(),
    companyName: companyName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    product: verifiedProductId,
    category: verifiedCategoryId,
    productLabel: typeof productLabel === 'string' ? productLabel.trim() : '',
    sampleQuantity: sampleQuantity.trim(),
    tapeSize: typeof tapeSize === 'string' ? tapeSize.trim() : '',
    deliveryAddress: normalizedAddress,
    additionalRequirements:
      typeof additionalRequirements === 'string' ? additionalRequirements.trim() : '',
    status: 'pending',
    statusHistory: [{ status: 'pending', note: 'Sample request submitted', changedAt: new Date() }],
    adminNotes: '',
    trackingInfo: '',
    isTestRecord: false
  });

  res.status(201).json({
    status: 'ok',
    message: 'Sample request submitted successfully',
    data: {
      id: doc._id,
      companyName: doc.companyName,
      status: doc.status,
      createdAt: doc.createdAt
    }
  });
});

/**
 * GET /api/samples (Admin)
 */
export const listSampleRequests = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) {
    const status = String(req.query.status).trim();
    if (!SAMPLE_STATUSES.includes(status)) {
      throw createHttpError(400, `Invalid status filter. Allowed: ${SAMPLE_STATUSES.join(', ')}`);
    }
    filter.status = status;
  }

  if (req.query.search && String(req.query.search).trim()) {
    const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [
      { companyName: regex },
      { customerName: regex },
      { email: regex },
      { productLabel: regex }
    ];
  }

  const { page, limit, skip } = parsePagination(req.query);

  const [samples, total, groupedCounts] = await Promise.all([
    SampleRequest.find(filter)
      .populate('product', 'name slug sku')
      .populate('category', 'name slug')
      .populate('updatedBy', 'name email')
      .populate('statusHistory.changedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    SampleRequest.countDocuments(filter),
    SampleRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
  ]);

  const countsByStatus = SAMPLE_STATUSES.reduce((acc, s) => ({ ...acc, [s]: 0 }), {});
  for (const row of groupedCounts) {
    countsByStatus[row._id] = row.count;
  }

  res.json({
    status: 'ok',
    data: samples,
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
 * GET /api/samples/:id (Admin)
 */
export const getSampleRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid sample request ID');
  }

  const doc = await SampleRequest.findById(id)
    .populate('product', 'name slug sku')
    .populate('category', 'name slug')
    .populate('updatedBy', 'name email')
    .populate('statusHistory.changedBy', 'name email')
    .lean();

  if (!doc) {
    throw createHttpError(404, 'Sample request not found');
  }

  res.json({ status: 'ok', data: doc });
});

/**
 * PATCH /api/samples/:id (Admin / Super Admin)
 */
export const updateSampleRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid sample request ID');
  }

  const doc = await SampleRequest.findById(id);
  if (!doc) {
    throw createHttpError(404, 'Sample request not found');
  }

  const { status, adminNotes, trackingInfo, statusNote } = req.body || {};
  if (status === undefined && adminNotes === undefined && trackingInfo === undefined) {
    throw createHttpError(400, 'Provide status, adminNotes, or trackingInfo to update');
  }

  const previousStatus = doc.status;

  if (status !== undefined) {
    if (!SAMPLE_STATUSES.includes(status)) {
      throw createHttpError(400, `Status must be one of: ${SAMPLE_STATUSES.join(', ')}`);
    }
    doc.status = status;
  }
  if (adminNotes !== undefined) {
    if (typeof adminNotes !== 'string') throw createHttpError(400, 'adminNotes must be a string');
    doc.adminNotes = adminNotes.trim();
  }
  if (trackingInfo !== undefined) {
    if (typeof trackingInfo !== 'string') throw createHttpError(400, 'trackingInfo must be a string');
    doc.trackingInfo = trackingInfo.trim();
  }

  if ((status !== undefined && status !== previousStatus) || (typeof statusNote === 'string' && statusNote.trim())) {
    doc.statusHistory.push({
      status: doc.status,
      note:
        typeof statusNote === 'string' && statusNote.trim()
          ? statusNote.trim()
          : `Sample status updated from ${previousStatus} to ${doc.status}`,
      changedBy: req.admin._id,
      changedAt: new Date()
    });
  }

  doc.updatedBy = req.admin._id;
  await doc.save();

  const populated = await SampleRequest.findById(doc._id)
    .populate('product', 'name slug sku')
    .populate('category', 'name slug')
    .populate('updatedBy', 'name email')
    .populate('statusHistory.changedBy', 'name email')
    .lean();

  res.json({ status: 'ok', data: populated });
});

/**
 * DELETE /api/samples/:id (Admin / Super Admin)
 */
export const deleteSampleRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid sample request ID');
  }

  const deleted = await SampleRequest.findByIdAndDelete(id);
  if (!deleted) {
    throw createHttpError(404, 'Sample request not found');
  }

  res.json({ status: 'ok', message: 'Sample request deleted' });
});
