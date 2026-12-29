import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory
} from '../controllers/categoryController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', optionalAuth, listCategories);
router.get('/:idOrSlug', optionalAuth, getCategory);
router.post('/', requireAuth, requireRole('super_admin', 'admin', 'editor'), createCategory);
router.put('/:id', requireAuth, requireRole('super_admin', 'admin', 'editor'), updateCategory);
router.delete('/:id', requireAuth, requireRole('super_admin', 'admin'), deleteCategory);

export default router;
