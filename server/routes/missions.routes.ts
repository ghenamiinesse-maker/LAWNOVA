import { Router } from 'express';
import { MissionsController } from '../controllers/missions.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireRole } from '../middlewares/requireRole.js';

const router = Router();

router.use(authenticate);

router.get('/', MissionsController.list);
router.post('/', requireRole('Manager', 'Admin', 'RH'), MissionsController.create);
router.get('/:id', MissionsController.getById);
router.patch('/:id/statut', MissionsController.updateStatut);
router.post('/calcul-frais', MissionsController.calculFrais);

export default router;
