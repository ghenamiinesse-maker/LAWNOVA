import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { validate, Schemas } from '../middlewares/validate.js';
import { authLimiter } from '../middlewares/security.js';

const router = Router();

router.post('/login', authLimiter, validate(Schemas.auth.login), AuthController.login);
router.get('/me', authenticate, AuthController.me);

export default router;
