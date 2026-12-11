import { NextFunction, Request, Response } from 'express';
import { MemberRole } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from './error.middleware';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  studentCode: string | null;
  avatarUrl: string | null;
}

export interface ProjectMembershipContext {
  projectId: string;
  role: MemberRole;
}

// Mo rong kieu Request cua Express de gan user & quyen trong du an
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      projectMember?: ProjectMembershipContext;
    }
  }
}

interface JwtPayload {
  sub: string;
  email: string;
}

/**
 * Middleware 1: Xac thuc JWT tu header Authorization: Bearer <token>
 */
export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Vui lòng đăng nhập để tiếp tục (thiếu Bearer token).', 401);
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Token xác thực không hợp lệ.', 401);
    }

    let payload: JwtPayload;
    try {
      payload = jwt.verify(token, env.jwtSecret) as JwtPayload;
    } catch {
      throw new AppError('Phiên đăng nhập đã hết hạn hoặc token không hợp lệ.', 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        fullName: true,
        studentCode: true,
        avatarUrl: true,
      },
    });

    if (!user) {
      throw new AppError('Tài khoản không tồn tại hoặc đã bị xóa.', 401);
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Middleware 2: Kiem tra quyen RBAC trong dung du an (chong lo hong IDOR).
 * - Chan nguoi ngoai khong nam trong bang ProjectMember cua projectId.
 * - Neu truyen allowedRoles (VD: ['LEADER']), chan cac vai tro khac bang loi 403 Forbidden.
 */
export function requireProjectRole(
  allowedRoles?: MemberRole[],
  projectIdParam = 'projectId',
) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Chưa xác thực người dùng.', 401);
      }

      const projectId = req.params[projectIdParam];
      if (!projectId) {
        throw new AppError(`Thiếu tham số ${projectIdParam}.`, 400);
      }

      const membership = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId,
            userId: req.user.id,
          },
        },
        select: {
          projectId: true,
          role: true,
        },
      });

      if (!membership) {
        throw new AppError(
          'Bạn không phải thành viên của dự án này (bị chặn truy cập trái phép).',
          403,
        );
      }

      if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
        throw new AppError(
          `Vai trò ${membership.role} không có quyền thực hiện thao tác này.`,
          403,
        );
      }

      req.projectMember = membership;
      next();
    } catch (error) {
      next(error);
    }
  };
}
