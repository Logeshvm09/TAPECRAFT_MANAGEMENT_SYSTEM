import fs from 'node:fs/promises';
import path from 'node:path';
import Product from '../models/Product.js';
import ProductCategory from '../models/ProductCategory.js';
import SiteContent from '../models/SiteContent.js';
import CustomizationRequest from '../models/CustomizationRequest.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createHttpError } from '../utils/httpError.js';
import {
  ARTWORK_UPLOAD_DIR,
  DATASHEETS_UPLOAD_DIR,
  MEDIA_UPLOAD_DIR,
  PRODUCTS_UPLOAD_DIR
} from '../middleware/uploadMiddleware.js';

const FOLDER_DIRS = {
  products: PRODUCTS_UPLOAD_DIR,
  datasheets: DATASHEETS_UPLOAD_DIR,
  media: MEDIA_UPLOAD_DIR,
  artwork: ARTWORK_UPLOAD_DIR
};

const SAFE_IMAGE_NAME_REGEX = /^[0-9a-f-]{36}\.(jpg|png|webp)$/i;
const SAFE_PDF_NAME_REGEX = /^[0-9a-f-]{36}\.pdf$/i;
const SAFE_ANY_UPLOAD_REGEX = /^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/i;

/**
 * Verify file header magic bytes match the declared image or PDF MIME type.
 */
async function hasValidFileSignature(filePath, mimetype) {
  const handle = await fs.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(12);
    const { bytesRead } = await handle.read(buffer, 0, 12, 0);
    if (bytesRead < 5) return false;

    if (mimetype === 'image/jpeg') {
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (mimetype === 'image/png') {
      return (
        bytesRead >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    }
    if (mimetype === 'image/webp') {
      return (
        bytesRead >= 12 &&
        buffer.toString('ascii', 0, 4) === 'RIFF' &&
        buffer.toString('ascii', 8, 12) === 'WEBP'
      );
    }
    if (mimetype === 'application/pdf') {
      return buffer.toString('ascii', 0, 5) === '%PDF-';
    }
    return false;
  } finally {
    await handle.close();
  }
}

async function validateAndSerializeBatch(files, publicPrefix, errorLabel) {
  if (!files || files.length === 0) {
    throw createHttpError(400, 'Please select at least one file to upload');
  }

  for (const file of files) {
    const validSignature = await hasValidFileSignature(file.path, file.mimetype);
    if (!validSignature) {
      await Promise.all(files.map((f) => fs.unlink(f.path).catch(() => {})));
      throw createHttpError(400, errorLabel);
    }
  }

  return files.map((file) => ({
    url: `${publicPrefix}${file.filename}`,
    filename: file.filename,
    originalName: String(file.originalname || '').slice(0, 160),
    mimeType: file.mimetype,
    size: file.size,
    alt: ''
  }));
}

async function safeUnlinkInFolder(folderDir, filename, regex, notFoundMessage) {
  if (!regex.test(filename)) {
    throw createHttpError(400, 'Invalid filename format');
  }
  const resolvedPath = path.resolve(folderDir, filename);
  if (!resolvedPath.startsWith(folderDir + path.sep)) {
    throw createHttpError(400, 'Invalid file path');
  }
  try {
    await fs.unlink(resolvedPath);
  } catch (err) {
    if (err.code === 'ENOENT') {
      throw createHttpError(404, notFoundMessage);
    }
    throw err;
  }
}

/**
 * POST /api/uploads/products (Admin/Editor)
 */
export const uploadProductImages = asyncHandler(async (req, res) => {
  const uploaded = await validateAndSerializeBatch(
    req.files,
    '/uploads/products/',
    'Uploaded file content does not match a valid JPEG, PNG, or WebP image'
  );
  res.status(201).json({ status: 'ok', data: uploaded });
});

/**
 * DELETE /api/uploads/products/:filename (Admin)
 */
export const deleteProductImage = asyncHandler(async (req, res) => {
  await safeUnlinkInFolder(
    PRODUCTS_UPLOAD_DIR,
    req.params.filename,
    SAFE_IMAGE_NAME_REGEX,
    'Image file not found'
  );
  res.json({ status: 'ok', message: 'Image deleted' });
});

/**
 * POST /api/uploads/artwork (Public rate-limited customization artwork upload)
 */
export const uploadArtworkFiles = asyncHandler(async (req, res) => {
  const uploaded = await validateAndSerializeBatch(
    req.files,
    '/uploads/artwork/',
    'Uploaded artwork does not match a valid JPEG, PNG, WebP, or PDF file'
  );
  res.status(201).json({ status: 'ok', data: uploaded });
});

/**
 * POST /api/uploads/datasheets (Admin/Editor)
 */
export const uploadDatasheet = asyncHandler(async (req, res) => {
  const uploaded = await validateAndSerializeBatch(
    req.files,
    '/uploads/datasheets/',
    'Uploaded datasheet content does not match a valid PDF document'
  );
  res.status(201).json({ status: 'ok', data: uploaded[0] });
});

/**
 * DELETE /api/uploads/datasheets/:filename (Admin)
 */
export const deleteDatasheet = asyncHandler(async (req, res) => {
  await safeUnlinkInFolder(
    DATASHEETS_UPLOAD_DIR,
    req.params.filename,
    SAFE_PDF_NAME_REGEX,
    'Datasheet file not found'
  );
  res.json({ status: 'ok', message: 'Datasheet deleted' });
});

/**
 * POST /api/uploads/media (Admin/Editor general image/PDF upload)
 */
export const uploadMediaFiles = asyncHandler(async (req, res) => {
  const uploaded = await validateAndSerializeBatch(
    req.files,
    '/uploads/media/',
    'Uploaded media does not match a valid JPEG, PNG, WebP, or PDF file'
  );
  res.status(201).json({ status: 'ok', data: uploaded });
});

/**
 * GET /api/uploads/media (Admin)
 * Lists uploaded files across managed folders with metadata.
 */
export const listMediaFiles = asyncHandler(async (req, res) => {
  const requestedFolder = req.query.folder ? String(req.query.folder).trim().toLowerCase() : '';
  const targetFolders = requestedFolder
    ? FOLDER_DIRS[requestedFolder]
      ? [requestedFolder]
      : (() => {
          throw createHttpError(
            400,
            `Invalid folder filter. Allowed: ${Object.keys(FOLDER_DIRS).join(', ')}`
          );
        })()
    : Object.keys(FOLDER_DIRS);

  const [productsRef, categoriesRef, contentRef, customRef] = await Promise.all([
    Product.find({}, 'name images.url datasheet.url').lean(),
    ProductCategory.find({}, 'name image.url').lean(),
    SiteContent.find({}, 'sectionKey items.imageUrl items.link').lean(),
    CustomizationRequest.find({}, 'companyName artworkFiles.url').lean()
  ]);

  const refMap = new Map();
  const addRef = (url, label) => {
    if (!url || !url.startsWith('/uploads/')) return;
    if (!refMap.has(url)) refMap.set(url, []);
    refMap.get(url).push(label);
  };

  for (const p of productsRef) {
    for (const img of p.images || []) addRef(img.url, `Product: ${p.name}`);
    if (p.datasheet?.url) addRef(p.datasheet.url, `Datasheet: ${p.name}`);
  }
  for (const c of categoriesRef) {
    if (c.image?.url) addRef(c.image.url, `Category: ${c.name}`);
  }
  for (const s of contentRef) {
    for (const it of s.items || []) {
      addRef(it.imageUrl, `CMS: ${s.sectionKey}`);
      addRef(it.link, `CMS Link: ${s.sectionKey}`);
    }
  }
  for (const cr of customRef) {
    for (const f of cr.artworkFiles || []) addRef(f.url, `Custom Request: ${cr.companyName}`);
  }

  const items = [];
  for (const folder of targetFolders) {
    const dir = FOLDER_DIRS[folder];
    const entries = await fs.readdir(dir).catch(() => []);
    for (const filename of entries) {
      if (!SAFE_ANY_UPLOAD_REGEX.test(filename)) continue;
      const fullPath = path.resolve(dir, filename);
      const stat = await fs.stat(fullPath).catch(() => null);
      if (!stat || !stat.isFile()) continue;
      const url = `/uploads/${folder}/${filename}`;
      items.push({
        folder,
        filename,
        url,
        size: stat.size,
        kind: filename.toLowerCase().endsWith('.pdf') ? 'pdf' : 'image',
        references: refMap.get(url) || [],
        createdAt: stat.birthtime || stat.mtime
      });
    }
  }

  items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({
    status: 'ok',
    data: items
  });
});

/**
 * DELETE /api/uploads/media/:folder/:filename (Admin/SuperAdmin)
 * Prevents deleting files referenced by products, categories, CMS content, or custom requests.
 */
export const deleteMediaFile = asyncHandler(async (req, res) => {
  const folder = String(req.params.folder || '').trim().toLowerCase();
  const filename = String(req.params.filename || '').trim();
  const dir = FOLDER_DIRS[folder];

  if (!dir) {
    throw createHttpError(400, 'Invalid media folder');
  }

  const publicUrl = `/uploads/${folder}/${filename}`;
  const [usedInProduct, usedInCategory, usedInContent, usedInCustom] = await Promise.all([
    Product.exists({ $or: [{ 'images.url': publicUrl }, { 'datasheet.url': publicUrl }] }),
    ProductCategory.exists({ 'image.url': publicUrl }),
    SiteContent.exists({ $or: [{ 'items.imageUrl': publicUrl }, { 'items.link': publicUrl }] }),
    CustomizationRequest.exists({ 'artworkFiles.url': publicUrl })
  ]);

  if (usedInProduct || usedInCategory || usedInContent || usedInCustom) {
    throw createHttpError(
      409,
      'Cannot delete media file while it is referenced by a product, category, CMS content, or custom request'
    );
  }

  await safeUnlinkInFolder(dir, filename, SAFE_ANY_UPLOAD_REGEX, 'Media file not found');
  res.json({ status: 'ok', message: 'Media file deleted' });
});
