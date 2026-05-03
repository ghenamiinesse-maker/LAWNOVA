import { Router } from 'express';
import { MeController } from '../controllers/me.controller.js';
import { authenticate } from '../middlewares/authenticate.js';

const router = Router();

router.use(authenticate);

router.get('/employee', MeController.getEmployee);
router.get('/absences', MeController.getAbsences);
router.post('/absences', MeController.postAbsence);
router.get('/payroll', MeController.getPayrolls);
router.get('/documents', MeController.getDocuments);
router.get('/requests', MeController.getRequests);
router.post('/requests', MeController.postRequest);

export default router;
