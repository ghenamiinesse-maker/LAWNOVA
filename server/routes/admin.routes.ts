import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireRole } from '../middlewares/requireRole.js';

const router = Router();

router.use(authenticate);
// Permet l'accès aux déclarations G50/DAS pour les rôles administratifs
router.use(requireRole('Admin', 'RH', 'Comptable', 'Manager', 'Trésorier', 'Auditeur', 'Inspecteur'));

router.get('/das/aggregation/:year', AdminController.getDAS);
router.get('/analytics/summary', AdminController.getAnalytics);

export default router;

router.get('/g50/aggregation/:year/:month', AdminController.getG50);
router.get('/das/monthly-aggregation/:year', AdminController.getDASMonthly);

router.get('/g50/aggregation/:year/:month', AdminController.getG50);
router.get('/das/monthly-aggregation/:year', AdminController.getDASMonthly);
router.get('/accounting/synced-docs', AdminController.getSyncedDocs);
router.post('/accounting/sync', AdminController.syncAccounting);
