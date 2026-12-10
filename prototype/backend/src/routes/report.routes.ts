import { Router } from 'express';
import { db, DEMO_PROJECT_ID } from '../data/mockDb';
import { authenticate, requireRoles } from '../middlewares/auth.middleware';
import { WeeklyReport } from '../types/models';

const router = Router();

/**
 * GET /api/reports
 * Xem danh sách các Báo cáo tiến độ tuần của dự án.
 */
router.get('/', authenticate, (_req, res) => {
  res.json({ reports: db.reports });
});

/**
 * POST /api/reports/generate
 * CHỈ TRƯỞNG NHÓM (LEADER): Tự động gom các thẻ Done / In Progress / Quá hạn trên bảng Kanban thành Báo cáo tuần mới.
 */
router.post('/generate', authenticate, requireRoles('LEADER'), (_req, res) => {
  const nextWeek = db.reports.length ? Math.max(...db.reports.map((r) => r.weekNumber)) + 1 : 1;
  const doneColIds = new Set(db.columns.filter((c) => c.isDoneColumn).map((c) => c.id));
  const today = new Date().toISOString().slice(0, 10);

  const getUserName = (id: string | null) => db.users.find((u) => u.id === id)?.fullName || 'Chưa giao';

  const doneItems = db.tasks
    .filter((t) => doneColIds.has(t.columnId))
    .map((t) => `${t.id}: ${t.title} (${getUserName(t.assigneeId)}${t.isVerified ? ' - Đã Verify' : ' - Chờ Verify'})`);

  const inProgressItems = db.tasks
    .filter((t) => !doneColIds.has(t.columnId) && t.columnId !== 'todo')
    .map((t) => `${t.id}: ${t.title} (${getUserName(t.assigneeId)})`);

  const overdueTasks = db.tasks.filter(
    (t) => !doneColIds.has(t.columnId) && t.dueDate && t.dueDate < today
  );

  const report: WeeklyReport = {
    id: `r${nextWeek}`,
    projectId: DEMO_PROJECT_ID,
    weekNumber: nextWeek,
    summary: `Báo cáo tổng hợp tự động Tuần ${nextWeek}: Hoàn thành ${doneItems.length}/${db.tasks.length} công việc, đang triển khai ${inProgressItems.length} đầu việc.`,
    doneItems,
    inProgressItems,
    risks:
      overdueTasks.length > 0
        ? `Có ${overdueTasks.length} công việc đang quá hạn (${overdueTasks.map((t) => t.id).join(', ')}).`
        : 'Không có công việc quá hạn, tiến độ ổn định.',
    status: 'SUBMITTED',
    mentorFeedback: null,
    createdAt: new Date().toISOString()
  };

  db.reports.unshift(report);
  res.status(201).json({ message: `Đã tự động tổng hợp Báo cáo Tuần ${nextWeek}`, report });
});

/**
 * PATCH /api/reports/:id/review
 * CHỈ GIẢNG VIÊN (MENTOR): Ghi nhận xét vào Báo cáo tuần.
 */
router.patch('/:id/review', authenticate, requireRoles('MENTOR'), (req, res) => {
  const report = db.reports.find((r) => r.id === req.params.id);
  if (!report) {
    res.status(404).json({ error: 'Không tìm thấy báo cáo tuần.' });
    return;
  }

  const { mentorFeedback } = req.body ?? {};
  report.status = 'REVIEWED';
  report.mentorFeedback = mentorFeedback || 'Đã xem báo cáo tuần này.';

  res.json({ message: 'Giảng viên đã phản hồi báo cáo tuần', report });
});

export default router;
