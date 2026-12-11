import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.middleware';
import {
  getMeController,
  loginController,
  registerController,
  updateMeController,
} from './auth.controller';

export const authRouter = Router();

authRouter.post('/register', registerController);
authRouter.post('/login', loginController);
authRouter.get('/me', requireAuth, getMeController);
authRouter.patch('/me', requireAuth, updateMeController);
