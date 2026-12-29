import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { createHttpError } from '../utils/httpError.js';

export const UPLOADS_ROOT_DIR = path.resolve(process.cwd(), 'uploads');
export const PRODUCTS_UPLOAD_DIR = path.resolve(UPLOADS_ROOT_DIR, 'products');
export const DATASHEETS_UPLOAD_DIR = path.resolve(UPLOADS_ROOT_DIR, 'datasheets');
export const MEDIA_UPLOAD_DIR = path.resolve(UPLOADS_ROOT_DIR, 'media');
export const ARTWORK_UPLOAD_DIR = path.resolve(UPLOADS_ROOT_DIR, 'artwork');

for (const dir of [
  PRODUCTS_UPLOAD_DIR,
  DATASHEETS_UPLOAD_DIR,
  MEDIA_UPLOAD_DIR,
  ARTWORK_UPLOAD_DIR
]) {
  fs.mkdirSync(dir, { recursive: true });
}

export const ALLOWED_IMAGE_MIME_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

export const ALLOWED_PDF_MIME_TYPES = {
  'application/pdf': '.pdf'
};

export const ALLOWED_ARTWORK_MIME_TYPES = {
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_PDF_MIME_TYPES
};

export const ALLOWED_MEDIA_MIME_TYPES = {
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_PDF_MIME_TYPES
};

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_FILES = 6;
export const MAX_ARTWORK_FILES = 3;

function createUploadMiddleware({
  directory,
  allowedMimeTypes,
  fieldName,
  maxFileSize,
  maxFiles,
  unsupportedMessage
}) {
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(directory, { recursive: true });
      cb(null, directory);
    },
    filename: (_req, file, cb) => {
      const ext = allowedMimeTypes[file.mimetype];
      if (!ext) {
        return cb(createHttpError(400, unsupportedMessage));
      }
      return cb(null, `${crypto.randomUUID()}${ext}`);
    }
  });

  const fileFilter = (_req, file, cb) => {
    if (!allowedMimeTypes[file.mimetype]) {
      return cb(createHttpError(400, unsupportedMessage));
    }
    return cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: maxFileSize,
      files: maxFiles
    }
  }).array(fieldName, maxFiles);
}

export const uploadProductImagesMiddleware = createUploadMiddleware({
  directory: PRODUCTS_UPLOAD_DIR,
  allowedMimeTypes: ALLOWED_IMAGE_MIME_TYPES,
  fieldName: 'images',
  maxFileSize: MAX_IMAGE_SIZE_BYTES,
  maxFiles: MAX_IMAGE_FILES,
  unsupportedMessage: 'Unsupported file type. Allowed: JPEG, PNG, WebP'
});

export const uploadArtworkMiddleware = createUploadMiddleware({
  directory: ARTWORK_UPLOAD_DIR,
  allowedMimeTypes: ALLOWED_ARTWORK_MIME_TYPES,
  fieldName: 'artwork',
  maxFileSize: MAX_IMAGE_SIZE_BYTES,
  maxFiles: MAX_ARTWORK_FILES,
  unsupportedMessage: 'Unsupported artwork file type. Allowed: JPEG, PNG, WebP, PDF'
});

export const uploadDatasheetMiddleware = createUploadMiddleware({
  directory: DATASHEETS_UPLOAD_DIR,
  allowedMimeTypes: ALLOWED_PDF_MIME_TYPES,
  fieldName: 'datasheet',
  maxFileSize: MAX_PDF_SIZE_BYTES,
  maxFiles: 1,
  unsupportedMessage: 'Only PDF datasheets are allowed'
});

export const uploadMediaFilesMiddleware = createUploadMiddleware({
  directory: MEDIA_UPLOAD_DIR,
  allowedMimeTypes: ALLOWED_MEDIA_MIME_TYPES,
  fieldName: 'files',
  maxFileSize: MAX_PDF_SIZE_BYTES,
  maxFiles: MAX_IMAGE_FILES,
  unsupportedMessage: 'Unsupported media file type. Allowed: JPEG, PNG, WebP, PDF'
});
