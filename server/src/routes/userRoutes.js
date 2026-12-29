import { Router } from 'express';
import {
  createAdminUser,
  deleteAdminUser,
  listAdminUsers,
  updateAdminUser
} from '../controllers/userController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth, requireRole('super_admin'));

router.get('/', listAdminUsers);
router.post('/', createAdminUser);
router.patch('/:id', updateAdminUser);
router.delete('/:id', deleteAdminUser);

export default router;
