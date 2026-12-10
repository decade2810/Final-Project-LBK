import { Router } from 'express';
import { db, DEMO_PROJECT_ID } from '../data/mockDb';
import { authenticate } from '../middlewares/auth.middleware';
import { comparePosition } from '../services/ordering.service';

const router = Router();

/**
 * GET /api/projects/:projectId/board
 * Lấy toàn bộ dữ liệu bảng Kanban: thông tin dự án, thành viên, các cột kèm danh sách thẻ đã sắp xếp theo position.
 * Có hỗ trợ query filter: ?assigneeId=u2&milestoneId=m2&q=Socket
 */
router.get('/:projectId/board', authenticate, (req, res) => {
  const projectId = req.params.projectId === 'demo' ? DEMO_PROJECT_ID : req.params.projectId;
  const project = db.projects.find((p) => p.id === projectId);

  if (!project) {
    res.status(404).json({ error: 'Không tìm thấy dự án.' });
    return;
  }

  const { assigneeId, milestoneId, q } = req.query;

  const projectColumns = db.columns
    .filter((c) => c.projectId === project.id)
    .sort((a, b) => comparePosition(a.position, b.position));

  const columnsWithTasks = projectColumns.map((col) => {
    const allInCol = db.tasks.filter((t) => t.projectId === project.id && t.columnId === col.id);

    const filteredTasks = allInCol
      .filter((t) => {
        if (assigneeId && t.assigneeId !== assigneeId) return false;
        if (milestoneId && t.milestoneId !== milestoneId) return false;
        if (q && typeof q === 'string') {
          const keyword = q.toLowerCase();
          if (!t.title.toLowerCase().includes(keyword) && !t.id.toLowerCase().includes(keyword)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => comparePosition(a.position, b.position));

    return {
      ...col,
      taskCount: allInCol.length,
      isWipExceeded: col.wipLimit !== null && allInCol.length > col.wipLimit,
      tasks: filteredTasks
    };
  });

  res.json({
    project,
    currentUser: req.user,
    members: db.users.map(({ password: _pw, ...safeUser }) => safeUser),
    columns: columnsWithTasks
  });
});

export default router;
