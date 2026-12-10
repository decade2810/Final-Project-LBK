import { Router } from 'express';
import { db } from '../data/mockDb';
import { authenticate } from '../middlewares/auth.middleware';
import { calculateProjectAnalytics } from '../services/contribution.service';

const router = Router();

/**
 * GET /api/analytics/contribution
 * Tính toán động bảng Điểm đóng góp thành viên (Contribution Score), % tỷ trọng,
 * Workload, và chỉ số Lead Time / Cycle Time chuẩn Kanban.
 */
router.get('/contribution', authenticate, (_req, res) => {
  const analytics = calculateProjectAnalytics(db.tasks, db.columns, db.users);
  res.json(analytics);
});

export default router;
