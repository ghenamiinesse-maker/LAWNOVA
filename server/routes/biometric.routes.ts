import { Router } from 'express';
import { BiometricController } from '../controllers/biometric.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireRole } from '../middlewares/requireRole.js';

const router = Router();

router.use(authenticate);

router.post('/record', requireRole('RH', 'Admin'), BiometricController.recordManual);
router.get('/date', requireRole('RH', 'Admin'), BiometricController.getByDate);

export default router;
