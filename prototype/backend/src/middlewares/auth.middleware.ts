import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../data/mockDb';
import { AuthUserPayload, MemberRole } from '../types/models';

export const JWT_SECRET = process.env.JWT_SECRET || 'edukanban-prototype-secret-key';

// Mở rộng kiểu Request của Express để gắn req.user sau khi xác thực thành công
declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
    }
  }
}

/**
 * Middleware 1: Xác thực người dùng (Authentication)
 * Hỗ trợ 2 cách:
 * 1) Chuẩn thực tế: Header `Authorization: Bearer <JWT_TOKEN>` (lấy từ POST /api/auth/login)
 * 2) Chế độ test nhanh Prototype: Header `x-demo-role: LEADER | MEMBER | MENTOR`
 *    (Khi triển khai bản thật cho đồ án, chỉ giữ lại cách 1!)
 */
export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    try {
      const payload = jwt.verify(token, JWT_SECRET) as AuthUserPayload;
      req.user = payload;
      next();
      return;
    } catch {
      res.status(401).json({ error: 'Token không hợp lệ hoặc đã hết hạn.' });
      return;
    }
  }

  // Fallback chỉ dùng cho chế độ Prototype test nhanh trên Postman/curl
  const demoRole = (req.headers['x-demo-role'] as string | undefined)?.toUpperCase() as MemberRole | undefined;
  if (demoRole && ['LEADER', 'MEMBER', 'MENTOR'].includes(demoRole)) {
    const demoUser = db.users.find((u) => u.role === demoRole);
    if (demoUser) {
      req.user = {
        userId: demoUser.id,
        email: demoUser.email,
        fullName: demoUser.fullName,
        role: demoUser.role
      };
      next();
      return;
    }
  }

  res.status(401).json({
    error: 'Chưa xác thực. Hãy đăng nhập lấy Bearer Token (POST /api/auth/login) hoặc gửi header x-demo-role: LEADER | MEMBER | MENTOR để test nhanh.'
  });
}

/**
 * Middleware 2: Kiểm tra phân quyền RBAC (Authorization)
 * Ví dụ: requireRoles('LEADER') -> chỉ Trưởng nhóm được gọi API Verify task.
 *        requireRoles('MENTOR') -> chỉ Giảng viên được duyệt Milestone / Báo cáo tuần.
 */
export function requireRoles(...allowedRoles: MemberRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Chưa xác thực người dùng.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: `Từ chối truy cập (403 Forbidden). Vai trò hiện tại là [${req.user.role}], chức năng này chỉ cho phép: [${allowedRoles.join(', ')}].`
      });
      return;
    }
    next();
  };
}
