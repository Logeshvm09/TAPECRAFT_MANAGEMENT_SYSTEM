import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createEnquiry,
  deleteEnquiry,
  getEnquiry,
  listEnquiries,
  updateEnquiry
} from '../controllers/enquiryController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many enquiry submissions, please try again shortly.'
  }
});

router.post('/', enquiryLimiter, createEnquiry);
router.get('/', requireAuth, listEnquiries);
router.get('/:id', requireAuth, getEnquiry);
router.patch('/:id', requireAuth, requireRole('super_admin', 'admin'), updateEnquiry);
router.delete('/:id', requireAuth, requireRole('super_admin', 'admin'), deleteEnquiry);

export default router;
