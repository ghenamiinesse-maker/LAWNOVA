import { Router } from 'express';
import { NotificationsController } from '../controllers/notifications.controller.js';
import { authenticate } from '../middlewares/authenticate.js';

const router = Router();

router.use(authenticate);

router.get('/', NotificationsController.list);
router.post('/', NotificationsController.create);
router.patch('/:id/read', NotificationsController.markAsRead);

export default router;
