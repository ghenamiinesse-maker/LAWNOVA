import { Router } from 'express';
import { LegalController } from '../controllers/legal.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireRole } from '../middlewares/requireRole.js';

const router = Router();

router.use(authenticate);

router.get('/dashboard', LegalController.getDashboard);
router.get('/texts', LegalController.listTexts);
router.post('/sync', requireRole('Admin'), LegalController.syncJORADP);

export default router;
