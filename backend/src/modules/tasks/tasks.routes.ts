import { MemberRole } from '@prisma/client';
import { Router } from 'express';
import {
  requireAuth,
  requireProjectRole,
} from '../../middlewares/auth.middleware';
import {
  createAttachmentController,
  createCommentController,
  createSubtaskController,
  createTaskController,
  deleteAttachmentController,
  deleteCommentController,
  deleteSubtaskController,
  deleteTaskController,
  getTaskDetailController,
  listTasksController,
  moveTaskController,
  updateSubtaskController,
  updateTaskController,
  verifyTaskController,
} from './tasks.controller';

export const tasksRouter = Router({ mergeParams: true });

tasksRouter.use(requireAuth);

// Ca 3 vai tro (LEADER, MEMBER, MENTOR) deu duoc xem & loc the
tasksRouter.get('/', requireProjectRole(), listTasksController);
tasksRouter.get('/:taskId', requireProjectRole(), getTaskDetailController);

// Chi LEADER va MEMBER duoc tao / sua / xoa / keo tha the (khoa MENTOR tranh sua nham)
const EDIT_ROLES: MemberRole[] = [MemberRole.LEADER, MemberRole.MEMBER];

tasksRouter.post('/', requireProjectRole(EDIT_ROLES), createTaskController);
tasksRouter.patch('/:taskId', requireProjectRole(EDIT_ROLES), updateTaskController);
tasksRouter.delete('/:taskId', requireProjectRole(EDIT_ROLES), deleteTaskController);
tasksRouter.patch(
  '/:taskId/move',
  requireProjectRole(EDIT_ROLES),
  moveTaskController,
);

// CHI LEADER duoc xac nhan hoan thanh (Verify) de cong Contribution Score
tasksRouter.patch(
  '/:taskId/verify',
  requireProjectRole([MemberRole.LEADER]),
  verifyTaskController,
);

// Subtasks (Checklist)
tasksRouter.post(
  '/:taskId/subtasks',
  requireProjectRole(EDIT_ROLES),
  createSubtaskController,
);
tasksRouter.patch(
  '/:taskId/subtasks/:subtaskId',
  requireProjectRole(EDIT_ROLES),
  updateSubtaskController,
);
tasksRouter.delete(
  '/:taskId/subtasks/:subtaskId',
  requireProjectRole(EDIT_ROLES),
  deleteSubtaskController,
);

// Comments (ca MENTOR cung duoc binh luan gop y!)
tasksRouter.post(
  '/:taskId/comments',
  requireProjectRole(),
  createCommentController,
);
tasksRouter.delete(
  '/:taskId/comments/:commentId',
  requireProjectRole(),
  deleteCommentController,
);

// Attachments (Minh chung cong viec)
tasksRouter.post(
  '/:taskId/attachments',
  requireProjectRole(EDIT_ROLES),
  createAttachmentController,
);
tasksRouter.delete(
  '/:taskId/attachments/:attachmentId',
  requireProjectRole(EDIT_ROLES),
  deleteAttachmentController,
);
