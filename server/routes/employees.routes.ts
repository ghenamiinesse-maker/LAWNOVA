import { Router } from 'express';
import { EmployeesController } from '../controllers/employees.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireRole } from '../middlewares/requireRole.js';
import { paginate } from '../middlewares/paginate.js';
import { validate, Schemas } from '../middlewares/validate.js';

const router = Router();

router.use(authenticate);

router.get('/', paginate, EmployeesController.list);
router.get('/all', EmployeesController.listAll);
router.get('/:id', EmployeesController.getById);
router.post('/full', requireRole('Admin', 'RH'), validate(Schemas.employees.full), EmployeesController.create);
router.put('/:id/full', requireRole('Admin', 'RH'), validate(Schemas.employees.full), EmployeesController.update);
router.get('/:id/absences-injustifiees', EmployeesController.getUnjustifiedAbsences);

export default router;
