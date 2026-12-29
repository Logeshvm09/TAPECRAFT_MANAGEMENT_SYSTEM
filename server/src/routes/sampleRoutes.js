import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createSampleRequest,
  deleteSampleRequest,
  getSampleRequest,
  listSampleRequests,
  updateSampleRequest
} from '../controllers/sampleController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

const sampleLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many sample request submissions, please try again shortly.'
  }
});

router.post('/', sampleLimiter, createSampleRequest);
router.get('/', requireAuth, listSampleRequests);
router.get('/:id', requireAuth, getSampleRequest);
router.patch('/:id', requireAuth, requireRole('super_admin', 'admin'), updateSampleRequest);
router.delete('/:id', requireAuth, requireRole('super_admin', 'admin'), deleteSampleRequest);

export default router;
