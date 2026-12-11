import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middlewares/error.middleware';
import { loginSchema, registerSchema, updateProfileSchema } from './auth.schema';
import {
  getCurrentUserProfile,
  loginUser,
  registerUser,
  updateCurrentUserProfile,
} from './auth.service';

export async function registerController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = registerSchema.parse(req.body);
    const result = await registerUser(input);
    res.status(201).json({
      message: 'Đăng ký tài khoản thành công.',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function loginController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = loginSchema.parse(req.body);
    const result = await loginUser(input);
    res.status(200).json({
      message: 'Đăng nhập thành công.',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMeController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Chưa xác thực người dùng.', 401);
    }

    const user = await getCurrentUserProfile(req.user.id);
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
}

export async function updateMeController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Chưa xác thực người dùng.', 401);
    }

    const input = updateProfileSchema.parse(req.body);
    const user = await updateCurrentUserProfile(req.user.id, input);
    res.status(200).json({
      message: 'Cập nhật hồ sơ thành công.',
      user,
    });
  } catch (error) {
    next(error);
  }
}
