import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../data/mockDb';
import { authenticate, JWT_SECRET } from '../middlewares/auth.middleware';
import { AuthUserPayload } from '../types/models';

const router = Router();

/**
 * POST /api/auth/login
 * Body: { "email": "leader@edukanban.vn", "password": "123456" }
 * Trả về JWT token để dùng trong Header: Authorization: Bearer <token>
 */
router.post('/login', (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) {
    res.status(400).json({ error: 'Vui lòng nhập đầy đủ email và mật khẩu.' });
    return;
  }

  const user = db.users.find((u) => u.email === email && u.password === password);
  if (!user) {
    res.status(401).json({ error: 'Email hoặc mật khẩu không đúng.' });
    return;
  }

  const payload: AuthUserPayload = {
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role
  };

  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

  res.json({
    message: 'Đăng nhập thành công',
    accessToken,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      studentCode: user.studentCode,
      role: user.role
    }
  });
});

/**
 * GET /api/auth/me
 * Kiểm tra thông tin tài khoản hiện đang đăng nhập từ JWT
 */
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

export default router;
