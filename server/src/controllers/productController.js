import fs from 'node:fs/promises';
import path from 'node:path';
import Product from '../models/Product.js';
import ProductCategory from '../models/ProductCategory.js';
import { DATASHEETS_UPLOAD_DIR, PRODUCTS_UPLOAD_DIR } from '../middleware/uploadMiddleware.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createHttpError } from '../utils/httpError.js';
import {
  cleanStringArray,
  escapeRegex,
  isValidObjectId,
  parsePagination,
  sanitizeStringMap,
  toSlug
} from '../utils/validators.js';

const LOCAL_UPLOAD_PREFIX = '/uploads/products/';
const LOCAL_DATASHEET_PREFIX = '/uploads/datasheets/';
const SAFE_UPLOAD_FILE_REGEX = /^[0-9a-f-]{36}\.(jpg|png|webp)$/i;
const SAFE_DATASHEET_FILE_REGEX = /^[0-9a-f-]{36}\.pdf$/i;

async function cleanupOrphanProductImages(deletedProduct) {
  const images = Array.isArray(deletedProduct?.images) ? deletedProduct.images : [];
  for (const img of images) {
    const url = img?.url || '';
    if (!url.startsWith(LOCAL_UPLOAD_PREFIX)) continue;
    const filename = url.slice(LOCAL_UPLOAD_PREFIX.length);
    if (!SAFE_UPLOAD_FILE_REGEX.test(filename)) continue;

    const stillReferenced = await Product.exists({ 'images.url': url });
    if (stillReferenced) continue;

    const resolvedPath = path.resolve(PRODUCTS_UPLOAD_DIR, filename);
    if (resolvedPath.startsWith(PRODUCTS_UPLOAD_DIR + path.sep)) {
      await fs.unlink(resolvedPath).catch(() => {});
    }
  }

  const dsUrl = deletedProduct?.datasheet?.url || '';
  if (dsUrl.startsWith(LOCAL_DATASHEET_PREFIX)) {
    const filename = dsUrl.slice(LOCAL_DATASHEET_PREFIX.length);
    if (SAFE_DATASHEET_FILE_REGEX.test(filename)) {
      const stillReferenced = await Product.exists({ 'datasheet.url': dsUrl });
      if (!stillReferenced) {
        const resolvedPath = path.resolve(DATASHEETS_UPLOAD_DIR, filename);
        if (resolvedPath.startsWith(DATASHEETS_UPLOAD_DIR + path.sep)) {
          await fs.unlink(resolvedPath).catch(() => {});
        }
      }
    }
  }
}

function normalizeDatasheet(datasheet) {
  if (!datasheet || typeof datasheet !== 'object') {
    return { url: '', filename: '', title: '', uploadedAt: null };
  }
  const url = typeof datasheet.url === 'string' ? datasheet.url.trim() : '';
  return {
    url,
    filename: typeof datasheet.filename === 'string' ? datasheet.filename.trim() : '',
    title: typeof datasheet.title === 'string' ? datasheet.title.trim() : '',
    uploadedAt: url ? datasheet.uploadedAt || new Date() : null
  };
}

async function resolveCategoryReference(categoryInput) {
  if (!categoryInput || !isValidObjectId(String(categoryInput))) {
    throw createHttpError(400, 'Valid category ObjectId is required');
  }
  const category = await ProductCategory.findById(categoryInput).lean();
  if (!category) {
    throw createHttpError(404, 'Referenced product category not found');
  }
  return category._id;
}

/**
 * GET /api/products
 * Supports filtering by category (ID or slug), search query, featured flag, and pagination.
 */
export const listProducts = asyncHandler(async (req, res) => {
  const includeInactive = Boolean(req.admin) && req.query.includeInactive === 'true';
  const filter = includeInactive ? {} : { isActive: true };

  if (req.query.featured === 'true') {
    filter.isFeatured = true;
  }

  let activeCategoryIds = null;
  if (!includeInactive) {
    activeCategoryIds = await ProductCategory.find({ isActive: true }).distinct('_id');
  }

  if (req.query.category) {
    const rawCat = String(req.query.category).trim();
    if (isValidObjectId(rawCat)) {
      if (!includeInactive && !activeCategoryIds.some((id) => id.toString() === rawCat)) {
        return res.json({
          status: 'ok',
          data: [],
          pagination: { total: 0, page: 1, limit: 20, totalPages: 0 }
        });
      }
      filter.category = rawCat;
    } else {
      const catQuery = includeInactive
        ? { slug: rawCat.toLowerCase() }
        : { slug: rawCat.toLowerCase(), isActive: true };
      const catDoc = await ProductCategory.findOne(catQuery).lean();
      if (!catDoc) {
        return res.json({
          status: 'ok',
          data: [],
          pagination: { total: 0, page: 1, limit: 20, totalPages: 0 }
        });
      }
      filter.category = catDoc._id;
    }
  } else if (!includeInactive) {
    filter.category = { $in: activeCategoryIds };
  }

  if (req.query.search && String(req.query.search).trim()) {
    const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [{ name: regex }, { sku: regex }, { shortDescription: regex }];
  }

  const { page, limit, skip } = parsePagination(req.query);

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug isActive')
      .sort({ isFeatured: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter)
  ]);

  res.json({
    status: 'ok',
    data: products,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  });
});

/**
 * GET /api/products/:idOrSlug
 */
export const getProduct = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: String(idOrSlug).trim().toLowerCase() };

  const product = await Product.findOne(query)
    .populate('category', 'name slug description isActive')
    .lean();

  if (!product || ((!product.isActive || !product.category?.isActive) && !req.admin)) {
    throw createHttpError(404, 'Product not found');
  }

  res.json({
    status: 'ok',
    data: product
  });
});

/**
 * POST /api/products (Admin)
 */
export const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    slug,
    sku,
    category,
    shortDescription,
    description,
    specifications,
    customAttributes,
    applications,
    availableSizes,
    availableColours,
    moq,
    datasheet,
    images,
    viewerConfig,
    isFeatured,
    isActive,
    isTestRecord
  } = req.body || {};

  if (!name || typeof name !== 'string' || !name.trim()) {
    throw createHttpError(400, 'Product name is required');
  }

  const categoryId = await resolveCategoryReference(category);
  const normalizedSlug = slug ? toSlug(slug) : toSlug(name);
  if (!normalizedSlug) {
    throw createHttpError(400, 'A valid product slug could not be generated');
  }

  if (specifications !== undefined && !Array.isArray(specifications)) {
    throw createHttpError(400, 'specifications must be an array of { label, value, unit }');
  }

  const payload = {
    name: name.trim(),
    slug: normalizedSlug,
    category: categoryId,
    shortDescription: typeof shortDescription === 'string' ? shortDescription.trim() : '',
    description: typeof description === 'string' ? description.trim() : '',
    specifications: specifications || [],
    customAttributes: sanitizeStringMap(customAttributes),
    applications: cleanStringArray(applications, 30, 120),
    availableSizes: cleanStringArray(availableSizes, 40, 80),
    availableColours: cleanStringArray(availableColours, 40, 60),
    moq: typeof moq === 'string' ? moq.trim() : '',
    datasheet: normalizeDatasheet(datasheet),
    images: Array.isArray(images) ? images : [],
    ...(viewerConfig && { viewerConfig }),
    isFeatured: Boolean(isFeatured),
    isActive: isActive !== undefined ? Boolean(isActive) : true,
    isTestRecord: Boolean(isTestRecord)
  };

  if (typeof sku === 'string' && sku.trim()) {
    payload.sku = sku.trim().toUpperCase();
  }

  const created = await Product.create(payload);
  const populated = await Product.findById(created._id)
    .populate('category', 'name slug isActive')
    .lean();

  res.status(201).json({
    status: 'ok',
    data: populated
  });
});

/**
 * PUT /api/products/:id (Admin)
 */
export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid product ID');
  }

  const product = await Product.findById(id);
  if (!product) {
    throw createHttpError(404, 'Product not found');
  }

  const body = req.body || {};

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim()) {
      throw createHttpError(400, 'Product name cannot be empty');
    }
    product.name = body.name.trim();
  }
  if (body.slug !== undefined) {
    const nextSlug = toSlug(body.slug);
    if (!nextSlug) throw createHttpError(400, 'Invalid product slug');
    product.slug = nextSlug;
  }
  if (body.sku !== undefined) {
    product.sku = typeof body.sku === 'string' && body.sku.trim() ? body.sku.trim().toUpperCase() : undefined;
  }
  if (body.category !== undefined) {
    product.category = await resolveCategoryReference(body.category);
  }
  if (body.shortDescription !== undefined) {
    product.shortDescription = typeof body.shortDescription === 'string' ? body.shortDescription.trim() : '';
  }
  if (body.description !== undefined) {
    product.description = typeof body.description === 'string' ? body.description.trim() : '';
  }
  if (body.specifications !== undefined) {
    if (!Array.isArray(body.specifications)) {
      throw createHttpError(400, 'specifications must be an array');
    }
    product.specifications = body.specifications;
  }
  if (body.customAttributes !== undefined) {
    product.customAttributes = sanitizeStringMap(body.customAttributes);
  }
  if (body.applications !== undefined) {
    if (!Array.isArray(body.applications)) {
      throw createHttpError(400, 'applications must be an array of strings');
    }
    product.applications = cleanStringArray(body.applications, 30, 120);
  }
  if (body.availableSizes !== undefined) {
    if (!Array.isArray(body.availableSizes)) {
      throw createHttpError(400, 'availableSizes must be an array of strings');
    }
    product.availableSizes = cleanStringArray(body.availableSizes, 40, 80);
  }
  if (body.availableColours !== undefined) {
    if (!Array.isArray(body.availableColours)) {
      throw createHttpError(400, 'availableColours must be an array of strings');
    }
    product.availableColours = cleanStringArray(body.availableColours, 40, 60);
  }
  if (body.moq !== undefined) {
    product.moq = typeof body.moq === 'string' ? body.moq.trim() : '';
  }
  if (body.datasheet !== undefined) {
    product.datasheet = normalizeDatasheet(body.datasheet);
  }
  if (body.images !== undefined) {
    if (!Array.isArray(body.images)) {
      throw createHttpError(400, 'images must be an array');
    }
    product.images = body.images;
  }
  if (body.viewerConfig !== undefined) {
    product.viewerConfig = { ...product.viewerConfig.toObject?.(), ...body.viewerConfig };
  }
  if (body.isFeatured !== undefined) product.isFeatured = Boolean(body.isFeatured);
  if (body.isActive !== undefined) product.isActive = Boolean(body.isActive);
  if (body.isTestRecord !== undefined) product.isTestRecord = Boolean(body.isTestRecord);

  await product.save();
  const populated = await Product.findById(product._id)
    .populate('category', 'name slug isActive')
    .lean();

  res.json({
    status: 'ok',
    data: populated
  });
});

/**
 * DELETE /api/products/:id (Admin)
 */
export const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid product ID');
  }

  const deleted = await Product.findByIdAndDelete(id);
  if (!deleted) {
    throw createHttpError(404, 'Product not found');
  }

  await cleanupOrphanProductImages(deleted);

  res.json({
    status: 'ok',
    message: 'Product deleted'
  });
});
