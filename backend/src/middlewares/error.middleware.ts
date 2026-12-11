import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 400, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  // 1. Loi du lieu dau vao tu Zod
  if (err instanceof ZodError) {
    res.status(400).json({
      message: 'Dữ liệu gửi lên không hợp lệ.',
      errors: err.errors.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  // 2. Loi nghiep vu chu dong (AppError)
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      message: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
    return;
  }

  // 3. Loi rang buoc Database tu Prisma
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        message: 'Dữ liệu đã tồn tại trong hệ thống (trùng giá trị duy nhất).',
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        message: 'Không tìm thấy bản ghi yêu cầu.',
      });
      return;
    }
  }

  // 4. Loi he thong khong xac dinh
  console.error('[Unhandled Error]', err);
  res.status(500).json({
    message: 'Lỗi máy chủ nội bộ. Vui lòng thử lại sau.',
  });
}
