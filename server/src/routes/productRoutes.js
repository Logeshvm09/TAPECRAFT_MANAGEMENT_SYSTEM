import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct
} from '../controllers/productController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', optionalAuth, listProducts);
router.get('/:idOrSlug', optionalAuth, getProduct);
router.post('/', requireAuth, requireRole('super_admin', 'admin', 'editor'), createProduct);
router.put('/:id', requireAuth, requireRole('super_admin', 'admin', 'editor'), updateProduct);
router.delete('/:id', requireAuth, requireRole('super_admin', 'admin'), deleteProduct);

export default router;
