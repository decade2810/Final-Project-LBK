import { Router } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import { addActivityLog, db, DEMO_PROJECT_ID } from '../data/mockDb';
import { authenticate, requireRoles } from '../middlewares/auth.middleware';
import { comparePosition, computeNewPosition } from '../services/ordering.service';
import { Task, TaskPriority } from '../types/models';

export function createTaskRoutes(io: SocketIOServer): Router {
  const router = Router();

  /**
   * POST /api/tasks
   * Tạo thẻ công việc mới (chỉ LEADER hoặc MEMBER; MENTOR chỉ xem bảng Kanban).
   */
  router.post('/', authenticate, requireRoles('LEADER', 'MEMBER'), (req, res) => {
    const {
      title,
      description = '',
      columnId = 'todo',
      milestoneId = null,
      assigneeId = null,
      priority = 'MEDIUM',
      storyPoints = 3,
      dueDate = null
    } = req.body ?? {};

    if (!title || typeof title !== 'string') {
      res.status(400).json({ error: 'Thiếu tiêu đề công việc (title).' });
      return;
    }

    const column = db.columns.find((c) => c.id === columnId);
    if (!column) {
      res.status(404).json({ error: `Không tìm thấy cột '${columnId}'.` });
      return;
    }

    // Tính position nằm ở cuối cột bằng Fractional Indexing O(1)
    const colTasks = db.tasks
      .filter((t) => t.columnId === columnId)
      .sort((a, b) => comparePosition(a.position, b.position));
    const lastPos = colTasks.length > 0 ? colTasks[colTasks.length - 1].position : null;
    const newPosition = computeNewPosition(lastPos, null);

    const newTask: Task = {
      id: `EK-${String(db.tasks.length + 1).padStart(2, '0')}`,
      projectId: DEMO_PROJECT_ID,
      columnId,
      milestoneId,
      assigneeId,
      verifiedById: null,
      title: title.trim(),
      description,
      position: newPosition,
      priority: priority as TaskPriority,
      storyPoints: Number(storyPoints) || 1,
      dueDate,
      createdAt: new Date().toISOString(),
      startedAt: column.isStartColumn ? new Date().toISOString() : null,
      completedAt: column.isDoneColumn ? new Date().toISOString() : null,
      isVerified: false,
      subtasks: [],
      comments: []
    };

    db.tasks.push(newTask);
    const log = addActivityLog(DEMO_PROJECT_ID, req.user!.userId, `${req.user!.fullName} đã tạo thẻ ${newTask.id}`, newTask.id);

    // Phát sự kiện Real-time tới các thành viên đang mở bảng
    io.to(DEMO_PROJECT_ID).emit('task:created', { task: newTask, log });

    res.status(201).json({ message: 'Tạo công việc thành công', task: newTask });
  });

  /**
   * PATCH /api/tasks/:id/move
   * Kéo thả thẻ sang cột mới hoặc đổi vị trí trong cột.
   * Body: { "targetColumnId": "in_progress", "prevPosition": "a0", "nextPosition": "a1" }
   */
  router.patch('/:id/move', authenticate, requireRoles('LEADER', 'MEMBER'), (req, res) => {
    const task = db.tasks.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({ error: 'Không tìm thấy thẻ công việc.' });
      return;
    }

    const { targetColumnId, prevPosition = null, nextPosition = null } = req.body ?? {};
    const targetCol = db.columns.find((c) => c.id === targetColumnId);
    if (!targetCol) {
      res.status(404).json({ error: `Không tìm thấy cột đích '${targetColumnId}'.` });
      return;
    }

    // 1. Tính position mới O(1) nhờ Fractional Indexing
    const newPosition = computeNewPosition(prevPosition, nextPosition);
    task.columnId = targetCol.id;
    task.position = newPosition;

    // 2. Tự động ghi dấu thời gian để đo Lead Time & Cycle Time
    const nowIso = new Date().toISOString();
    if (targetCol.isStartColumn && !task.startedAt) {
      task.startedAt = nowIso;
    }
    if (targetCol.isDoneColumn) {
      task.completedAt = nowIso;
    } else {
      // Nếu kéo ngược khỏi cột Done thì reset trạng thái hoàn thành & verify
      task.completedAt = null;
      task.isVerified = false;
      task.verifiedById = null;
    }

    // 3. Kiểm tra cảnh báo vượt WIP Limit của cột đích
    const currentCount = db.tasks.filter((t) => t.columnId === targetCol.id).length;
    const wipWarning =
      targetCol.wipLimit !== null && currentCount > targetCol.wipLimit
        ? `Cảnh báo: Cột "${targetCol.title}" đã vượt giới hạn WIP (${currentCount}/${targetCol.wipLimit})!`
        : null;

    const log = addActivityLog(
      task.projectId,
      req.user!.userId,
      `${req.user!.fullName} đã chuyển thẻ ${task.id} sang "${targetCol.title}"`,
      task.id
    );

    // 4. Đồng bộ Real-time qua Socket.IO
    io.to(task.projectId).emit('task:moved', { task, wipWarning, log });

    res.json({
      message: 'Di chuyển thẻ thành công',
      task,
      wipWarning
    });
  });

  /**
   * PATCH /api/tasks/:id/verify
   * CHỈ TRƯỞNG NHÓM (LEADER) được xác nhận hoàn thành thẻ ở cột Done để cộng Contribution Score.
   */
  router.patch('/:id/verify', authenticate, requireRoles('LEADER'), (req, res) => {
    const task = db.tasks.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({ error: 'Không tìm thấy thẻ công việc.' });
      return;
    }

    const col = db.columns.find((c) => c.id === task.columnId);
    if (!col || !col.isDoneColumn) {
      res.status(400).json({ error: 'Chỉ được xác nhận (Verify) khi thẻ đang nằm ở cột Hoàn thành (Done).' });
      return;
    }

    task.isVerified = true;
    task.verifiedById = req.user!.userId;

    const log = addActivityLog(
      task.projectId,
      req.user!.userId,
      `Trưởng nhóm ${req.user!.fullName} đã xác nhận hoàn thành thẻ ${task.id} để tính điểm đóng góp`,
      task.id
    );

    io.to(task.projectId).emit('task:verified', { task, log });

    res.json({
      message: `Đã xác nhận hoàn thành ${task.id}. Điểm đóng góp đã được cập nhật!`,
      task
    });
  });

  /**
   * POST /api/tasks/:id/comments
   * Tất cả 3 vai trò (LEADER, MEMBER, MENTOR) đều có thể bình luận trao đổi trên thẻ.
   */
  router.post('/:id/comments', authenticate, requireRoles('LEADER', 'MEMBER', 'MENTOR'), (req, res) => {
    const task = db.tasks.find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({ error: 'Không tìm thấy thẻ công việc.' });
      return;
    }

    const { content } = req.body ?? {};
    if (!content || typeof content !== 'string' || !content.trim()) {
      res.status(400).json({ error: 'Nội dung bình luận không được để trống.' });
      return;
    }

    const comment = {
      id: `cmt-${Date.now()}`,
      userId: req.user!.userId,
      content: content.trim(),
      createdAt: new Date().toISOString()
    };

    task.comments.push(comment);
    io.to(task.projectId).emit('comment:added', { taskId: task.id, comment });

    res.status(201).json({ message: 'Đã thêm bình luận', comment });
  });

  return router;
}
