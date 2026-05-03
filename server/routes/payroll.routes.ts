import { Router } from 'express';
import { PayrollController } from '../controllers/payroll.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireRole } from '../middlewares/requireRole.js';
import { validate, Schemas } from '../middlewares/validate.js';

const router = Router();

router.use(authenticate);

router.get('/reports', PayrollController.getReports);
router.post('/calculate', requireRole('Admin', 'RH', 'Comptable'), validate(Schemas.payroll.calculate), PayrollController.calculate);
router.patch('/status', requireRole('Admin', 'RH', 'Comptable'), PayrollController.updateStatus);

export default router;
