import ProductCategory from '../models/ProductCategory.js';
import Product from '../models/Product.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createHttpError } from '../utils/httpError.js';
import { isValidObjectId, toSlug } from '../utils/validators.js';

/**
 * GET /api/categories
 * Public callers see active categories; authenticated admins may pass ?includeInactive=true.
 */
export const listCategories = asyncHandler(async (req, res) => {
  const includeInactive = Boolean(req.admin) && req.query.includeInactive === 'true';
  const filter = includeInactive ? {} : { isActive: true };

  const categories = await ProductCategory.find(filter).sort({ displayOrder: 1, name: 1 }).lean();

  res.json({
    status: 'ok',
    data: categories
  });
});

/**
 * GET /api/categories/:idOrSlug
 */
export const getCategory = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: String(idOrSlug).trim().toLowerCase() };

  const category = await ProductCategory.findOne(query).lean();
  if (!category || (!category.isActive && !req.admin)) {
    throw createHttpError(404, 'Product category not found');
  }

  res.json({
    status: 'ok',
    data: category
  });
});

/**
 * POST /api/categories (Admin)
 */
export const createCategory = asyncHandler(async (req, res) => {
  const { name, slug, description, image, displayOrder, isActive, isTestRecord } = req.body || {};

  if (!name || typeof name !== 'string' || !name.trim()) {
    throw createHttpError(400, 'Category name is required');
  }

  const normalizedSlug = slug ? toSlug(slug) : toSlug(name);
  if (!normalizedSlug) {
    throw createHttpError(400, 'A valid category slug could not be generated');
  }

  const cleanImage =
    image && typeof image === 'object'
      ? {
          url: typeof image.url === 'string' ? image.url.trim() : '',
          alt: typeof image.alt === 'string' ? image.alt.trim() : ''
        }
      : { url: '', alt: '' };

  const category = await ProductCategory.create({
    name: name.trim(),
    slug: normalizedSlug,
    description: typeof description === 'string' ? description.trim() : '',
    image: cleanImage,
    displayOrder: displayOrder !== undefined ? Number(displayOrder) : 0,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
    isTestRecord: Boolean(isTestRecord)
  });

  res.status(201).json({
    status: 'ok',
    data: category
  });
});

/**
 * PUT /api/categories/:id (Admin)
 */
export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid category ID');
  }

  const category = await ProductCategory.findById(id);
  if (!category) {
    throw createHttpError(404, 'Product category not found');
  }

  const { name, slug, description, image, displayOrder, isActive, isTestRecord } = req.body || {};

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      throw createHttpError(400, 'Category name cannot be empty');
    }
    category.name = name.trim();
  }
  if (slug !== undefined) {
    const nextSlug = toSlug(slug);
    if (!nextSlug) throw createHttpError(400, 'Invalid category slug');
    category.slug = nextSlug;
  }
  if (description !== undefined) {
    category.description = typeof description === 'string' ? description.trim() : '';
  }
  if (image !== undefined) {
    category.image =
      image && typeof image === 'object'
        ? {
            url: typeof image.url === 'string' ? image.url.trim() : '',
            alt: typeof image.alt === 'string' ? image.alt.trim() : ''
          }
        : { url: '', alt: '' };
  }
  if (displayOrder !== undefined) {
    category.displayOrder = Number(displayOrder);
  }
  if (isActive !== undefined) {
    category.isActive = Boolean(isActive);
  }
  if (isTestRecord !== undefined) {
    category.isTestRecord = Boolean(isTestRecord);
  }

  await category.save();

  res.json({
    status: 'ok',
    data: category
  });
});

/**
 * DELETE /api/categories/:id (Admin)
 * Prevents deleting a category that still has linked products.
 */
export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw createHttpError(400, 'Invalid category ID');
  }

  const linkedProductsCount = await Product.countDocuments({ category: id });
  if (linkedProductsCount > 0) {
    throw createHttpError(
      409,
      `Cannot delete category while ${linkedProductsCount} product(s) reference it`
    );
  }

  const deleted = await ProductCategory.findByIdAndDelete(id);
  if (!deleted) {
    throw createHttpError(404, 'Product category not found');
  }

  res.json({
    status: 'ok',
    message: 'Product category deleted'
  });
});
