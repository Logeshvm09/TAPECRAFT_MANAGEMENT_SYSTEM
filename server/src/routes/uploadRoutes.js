import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  deleteDatasheet,
  deleteMediaFile,
  deleteProductImage,
  listMediaFiles,
  uploadArtworkFiles,
  uploadDatasheet,
  uploadMediaFiles,
  uploadProductImages
} from '../controllers/uploadController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import {
  uploadArtworkMiddleware,
  uploadDatasheetMiddleware,
  uploadMediaFilesMiddleware,
  uploadProductImagesMiddleware
} from '../middleware/uploadMiddleware.js';

const router = Router();

const publicArtworkLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many artwork upload requests, please try again shortly.'
  }
});

// Public customer artwork upload (strict MIME + magic bytes verified)
router.post('/artwork', publicArtworkLimiter, uploadArtworkMiddleware, uploadArtworkFiles);

// Product images (Admin / Super Admin / Editor)
router.post(
  '/products',
  requireAuth,
  requireRole('super_admin', 'admin', 'editor'),
  uploadProductImagesMiddleware,
  uploadProductImages
);
router.delete(
  '/products/:filename',
  requireAuth,
  requireRole('super_admin', 'admin'),
  deleteProductImage
);

// Product datasheets (PDF)
router.post(
  '/datasheets',
  requireAuth,
  requireRole('super_admin', 'admin', 'editor'),
  uploadDatasheetMiddleware,
  uploadDatasheet
);
router.delete(
  '/datasheets/:filename',
  requireAuth,
  requireRole('super_admin', 'admin'),
  deleteDatasheet
);

// General media management
router.get('/media', requireAuth, listMediaFiles);
router.post(
  '/media',
  requireAuth,
  requireRole('super_admin', 'admin', 'editor'),
  uploadMediaFilesMiddleware,
  uploadMediaFiles
);
router.delete(
  '/media/:folder/:filename',
  requireAuth,
  requireRole('super_admin', 'admin'),
  deleteMediaFile
);

export default router;
