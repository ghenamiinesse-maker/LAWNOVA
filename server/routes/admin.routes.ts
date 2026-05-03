import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireRole } from '../middlewares/requireRole.js';

const router = Router();

router.use(authenticate);
router.use(requireRole('Admin'));

router.get('/das/aggregation/:year', AdminController.getDAS);
router.get('/analytics/summary', AdminController.getAnalytics);

export default router;
