import { Router } from 'express';
import { AbsencesController } from '../controllers/absences.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireRole } from '../middlewares/requireRole.js';

const router = Router();

router.use(authenticate);

router.get('/', requireRole('Admin', 'RH', 'Manager'), AbsencesController.list);
router.post('/', requireRole('Admin', 'RH', 'Manager'), AbsencesController.create);
router.patch('/:id/validate', requireRole('Admin', 'RH', 'Manager'), AbsencesController.validate);
router.get('/me', AbsencesController.listMine);

export default router;
