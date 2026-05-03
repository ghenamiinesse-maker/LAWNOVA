import { Router } from 'express';
import { SettingsController } from '../controllers/settings.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireRole } from '../middlewares/requireRole.js';

const router = Router();

router.use(authenticate);

router.get('/company', SettingsController.getCompany);
router.post('/company', requireRole('Admin'), SettingsController.updateCompany);

export default router;
