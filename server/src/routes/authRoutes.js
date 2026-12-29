import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  changePassword,
  getCurrentAdmin,
  getSetupStatus,
  login,
  setupInitialAdmin
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many authentication attempts, please try again later.'
  }
});

router.get('/setup-status', getSetupStatus);
router.post('/setup', authLimiter, setupInitialAdmin);
router.post('/login', authLimiter, login);
router.get('/me', requireAuth, getCurrentAdmin);
router.post('/change-password', requireAuth, authLimiter, changePassword);

export default router;
