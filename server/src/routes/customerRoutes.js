import { Router } from 'express';
import { getCustomerHistory, listCustomers } from '../controllers/customerController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', requireAuth, listCustomers);
router.get('/:email', requireAuth, getCustomerHistory);

export default router;
