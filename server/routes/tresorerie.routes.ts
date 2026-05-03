import { Router } from 'express';
import { TresorerieController } from '../controllers/tresorerie.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireRole } from '../middlewares/requireRole.js';

const router = Router();

router.use(authenticate);

router.get('/reports', TresorerieController.getReports);
router.post('/recalculate', requireRole('Trésorier', 'Admin'), TresorerieController.recalculate);
router.post('/avis/verify-and-send', requireRole('Trésorier', 'Admin'), TresorerieController.verifyAndSend);
router.get('/journal', TresorerieController.getJournal);
router.get('/avis', requireRole('Trésorier', 'Admin'), TresorerieController.getAvis);

export default router;
