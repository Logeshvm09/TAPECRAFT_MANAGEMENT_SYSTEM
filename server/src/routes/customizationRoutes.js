import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createCustomizationRequest,
  deleteCustomizationRequest,
  getCustomizationRequest,
  listCustomizationRequests,
  updateCustomizationRequest
} from '../controllers/customizationController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

const customizationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many customization requests, please try again shortly.'
  }
});

router.post('/', customizationLimiter, createCustomizationRequest);
router.get('/', requireAuth, listCustomizationRequests);
router.get('/:id', requireAuth, getCustomizationRequest);
router.patch('/:id', requireAuth, requireRole('super_admin', 'admin'), updateCustomizationRequest);
router.delete('/:id', requireAuth, requireRole('super_admin', 'admin'), deleteCustomizationRequest);

export default router;
