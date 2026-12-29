import { Router } from 'express';
import {
  deleteContentBySection,
  getContentBySection,
  listContent,
  upsertContentBySection
} from '../controllers/contentController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', optionalAuth, listContent);
router.get('/:sectionKey', optionalAuth, getContentBySection);
router.put('/:sectionKey', requireAuth, requireRole('super_admin', 'admin', 'editor'), upsertContentBySection);
router.delete('/:sectionKey', requireAuth, requireRole('super_admin', 'admin'), deleteContentBySection);

export default router;
