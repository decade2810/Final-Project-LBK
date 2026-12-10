import { Router } from 'express';
import { addActivityLog, db, DEMO_PROJECT_ID } from '../data/mockDb';
import { authenticate, requireRoles } from '../middlewares/auth.middleware';

const router = Router();

/**
 * GET /api/milestones
 * Lấy danh sách các mốc tiến độ kèm tỷ lệ % hoàn thành tính tự động từ các Task gắn vào mốc đó.
 */
router.get('/', authenticate, (_req, res) => {
  const doneColIds = new Set(db.columns.filter((c) => c.isDoneColumn).map((c) => c.id));

  const result = db.milestones.map((ms) => {
    const msTasks = db.tasks.filter((t) => t.milestoneId === ms.id);
    const doneCount = msTasks.filter((t) => doneColIds.has(t.columnId)).length;
    const progressPercent = msTasks.length ? Math.round((doneCount / msTasks.length) * 100) : 0;

    return {
      ...ms,
      totalTasks: msTasks.length,
      doneTasks: doneCount,
      progressPercent
    };
  });

  res.json({ milestones: result });
});

/**
 * PATCH /api/milestones/:id/submit
 * CHỈ TRƯỞNG NHÓM (LEADER) được nộp mốc tiến độ lên chờ Giảng viên duyệt.
 */
router.patch('/:id/submit', authenticate, requireRoles('LEADER'), (req, res) => {
  const ms = db.milestones.find((m) => m.id === req.params.id);
  if (!ms) {
    res.status(404).json({ error: 'Không tìm thấy mốc tiến độ.' });
    return;
  }

  ms.status = 'SUBMITTED';
  addActivityLog(DEMO_PROJECT_ID, req.user!.userId, `Trưởng nhóm đã nộp "${ms.title}" chờ Giảng viên duyệt`);

  res.json({ message: 'Đã nộp mốc tiến độ thành công', milestone: ms });
});

/**
 * PATCH /api/milestones/:id/review
 * CHỈ GIẢNG VIÊN (MENTOR) được phê duyệt (APPROVED) hoặc yêu cầu sửa (REVISION_NEEDED).
 * Body: { "status": "APPROVED", "mentorFeedback": "Nhóm làm tốt, đạt yêu cầu!" }
 */
router.patch('/:id/review', authenticate, requireRoles('MENTOR'), (req, res) => {
  const ms = db.milestones.find((m) => m.id === req.params.id);
  if (!ms) {
    res.status(404).json({ error: 'Không tìm thấy mốc tiến độ.' });
    return;
  }

  const { status, mentorFeedback } = req.body ?? {};
  if (!['APPROVED', 'REVISION_NEEDED'].includes(status)) {
    res.status(400).json({ error: 'Trạng thái duyệt chỉ nhận APPROVED hoặc REVISION_NEEDED.' });
    return;
  }

  ms.status = status;
  ms.mentorFeedback = mentorFeedback || null;
  addActivityLog(DEMO_PROJECT_ID, req.user!.userId, `Giảng viên đánh giá "${ms.title}": ${status}`);

  res.json({ message: 'Giảng viên đã cập nhật đánh giá mốc tiến độ', milestone: ms });
});

export default router;
