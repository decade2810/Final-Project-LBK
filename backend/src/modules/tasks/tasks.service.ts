import { MemberRole, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { emitProjectEvent } from '../../config/socket';
import { AppError } from '../../middlewares/error.middleware';
import { getPositionBetween } from '../../utils/ordering';
import {
  CreateAttachmentInput,
  CreateCommentInput,
  CreateSubtaskInput,
  CreateTaskInput,
  ListTasksQuery,
  MoveTaskInput,
  UpdateSubtaskInput,
  UpdateTaskInput,
  VerifyTaskInput,
} from './tasks.schema';

const USER_SUMMARY_SELECT = {
  id: true,
  email: true,
  fullName: true,
  studentCode: true,
  avatarUrl: true,
} as const;

const TASK_CARD_INCLUDE = {
  column: {
    select: {
      id: true,
      title: true,
      isStartColumn: true,
      isDoneColumn: true,
      wipLimit: true,
    },
  },
  assignee: { select: USER_SUMMARY_SELECT },
  verifiedBy: { select: USER_SUMMARY_SELECT },
  milestone: {
    select: { id: true, title: true, status: true, dueDate: true },
  },
  subtasks: { orderBy: { createdAt: 'asc' as const } },
  _count: {
    select: {
      comments: true,
      attachments: true,
    },
  },
} satisfies Prisma.TaskInclude;

async function assertTaskBelongsToProject(projectId: string, taskId: string) {
  const task = await prisma.task.findFirst({
    where: {
      id: taskId,
      column: { projectId },
    },
    include: { column: true },
  });

  if (!task) {
    throw new AppError('Không tìm thấy thẻ công việc trong dự án này.', 404);
  }

  return task;
}

async function assertAssigneeInProject(projectId: string, assigneeId: string) {
  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: assigneeId } },
    select: { id: true },
  });
  if (!member) {
    throw new AppError('Người được giao việc không thuộc dự án này.', 400);
  }
}

async function assertMilestoneInProject(projectId: string, milestoneId: string) {
  const milestone = await prisma.milestone.findFirst({
    where: { id: milestoneId, projectId },
    select: { id: true },
  });
  if (!milestone) {
    throw new AppError('Mốc tiến độ không thuộc dự án này.', 400);
  }
}

export async function listProjectTasks(projectId: string, query: ListTasksQuery) {
  const now = new Date();

  const where: Prisma.TaskWhereInput = {
    column: {
      projectId,
      ...(query.overdue ? { isDoneColumn: false } : {}),
    },
    ...(query.columnId ? { columnId: query.columnId } : {}),
    ...(query.assigneeId ? { assigneeId: query.assigneeId } : {}),
    ...(query.milestoneId ? { milestoneId: query.milestoneId } : {}),
    ...(query.priority ? { priority: query.priority } : {}),
    ...(query.overdue ? { dueDate: { lt: now } } : {}),
    ...(query.search
      ? {
          OR: [
            { title: { contains: query.search, mode: 'insensitive' } },
            { description: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  return prisma.task.findMany({
    where,
    orderBy: [{ column: { position: 'asc' } }, { position: 'asc' }],
    include: TASK_CARD_INCLUDE,
  });
}

export async function getTaskDetail(projectId: string, taskId: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, column: { projectId } },
    include: {
      ...TASK_CARD_INCLUDE,
      attachments: { orderBy: { createdAt: 'desc' } },
      comments: {
        orderBy: { createdAt: 'asc' },
        include: { user: { select: USER_SUMMARY_SELECT } },
      },
      activityLogs: {
        orderBy: { createdAt: 'desc' },
        take: 30,
        include: { user: { select: USER_SUMMARY_SELECT } },
      },
    },
  });

  if (!task) {
    throw new AppError('Không tìm thấy thẻ công việc trong dự án này.', 404);
  }

  return task;
}

export async function createTask(
  projectId: string,
  actorUserId: string,
  input: CreateTaskInput,
) {
  const column = await prisma.column.findFirst({
    where: { id: input.columnId, projectId },
  });
  if (!column) {
    throw new AppError('Cột đích không thuộc dự án này.', 404);
  }

  if (input.assigneeId) {
    await assertAssigneeInProject(projectId, input.assigneeId);
  }
  if (input.milestoneId) {
    await assertMilestoneInProject(projectId, input.milestoneId);
  }

  const lastTask = await prisma.task.findFirst({
    where: { columnId: column.id },
    orderBy: { position: 'desc' },
    select: { position: true },
  });

  const position = getPositionBetween(lastTask?.position ?? null, null);
  const now = new Date();

  const task = await prisma.task.create({
    data: {
      columnId: column.id,
      title: input.title,
      description: input.description ?? null,
      position,
      priority: input.priority,
      storyPoints: input.storyPoints,
      dueDate: input.dueDate ?? null,
      assigneeId: input.assigneeId ?? null,
      milestoneId: input.milestoneId ?? null,
      startedAt: column.isStartColumn ? now : null,
      completedAt: column.isDoneColumn ? now : null,
    },
    include: TASK_CARD_INCLUDE,
  });

  await prisma.activityLog.create({
    data: {
      projectId,
      taskId: task.id,
      userId: actorUserId,
      action: `đã tạo công việc "${task.title}" tại cột "${column.title}"`,
    },
  });

  const currentCount = await prisma.task.count({ where: { columnId: column.id } });
  const wipWarning = {
    exceeded: column.wipLimit !== null && currentCount > column.wipLimit,
    currentCount,
    wipLimit: column.wipLimit,
  };

  emitProjectEvent(projectId, 'task:created', { task, wipWarning });
  return { task, wipWarning };
}

export async function updateTask(
  projectId: string,
  taskId: string,
  actorUserId: string,
  input: UpdateTaskInput,
) {
  await assertTaskBelongsToProject(projectId, taskId);

  if (input.assigneeId) {
    await assertAssigneeInProject(projectId, input.assigneeId);
  }
  if (input.milestoneId) {
    await assertMilestoneInProject(projectId, input.milestoneId);
  }

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.storyPoints !== undefined ? { storyPoints: input.storyPoints } : {}),
      ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
      ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
      ...(input.milestoneId !== undefined ? { milestoneId: input.milestoneId } : {}),
    },
    include: TASK_CARD_INCLUDE,
  });

  await prisma.activityLog.create({
    data: {
      projectId,
      taskId: updated.id,
      userId: actorUserId,
      action: `đã cập nhật thông tin thẻ "${updated.title}"`,
    },
  });

  emitProjectEvent(projectId, 'task:updated', { task: updated });
  return updated;
}

export async function deleteTask(
  projectId: string,
  taskId: string,
  actorUserId: string,
) {
  const existing = await assertTaskBelongsToProject(projectId, taskId);

  await prisma.task.delete({ where: { id: taskId } });

  await prisma.activityLog.create({
    data: {
      projectId,
      userId: actorUserId,
      action: `đã xóa thẻ "${existing.title}" khỏi cột "${existing.column.title}"`,
    },
  });

  emitProjectEvent(projectId, 'task:deleted', {
    taskId,
    columnId: existing.columnId,
  });
}

/**
 * Keo tha the (Drag-and-Drop) toi uu bang Fractional Indexing O(1):
 * - Tu ghi startedAt lan dau vao cot Start (tinh Cycle Time)
 * - Tu ghi completedAt khi vao cot Done; keo khoi Done tu huy isVerified (chong gian lan)
 * - Kiem tra nguong WIP Limit cua cot dich
 */
export async function moveTask(
  projectId: string,
  taskId: string,
  actorUserId: string,
  input: MoveTaskInput,
) {
  const existing = await assertTaskBelongsToProject(projectId, taskId);

  const targetColumn = await prisma.column.findFirst({
    where: { id: input.targetColumnId, projectId },
  });
  if (!targetColumn) {
    throw new AppError('Cột đích không thuộc dự án này.', 404);
  }

  const newPosition = getPositionBetween(
    input.prevPosition ?? null,
    input.nextPosition ?? null,
  );

  const now = new Date();
  let startedAt = existing.startedAt;
  let completedAt = existing.completedAt;
  let isVerified = existing.isVerified;
  let verifiedById = existing.verifiedById;

  if (targetColumn.isStartColumn && !startedAt) {
    startedAt = now;
  }

  if (targetColumn.isDoneColumn) {
    completedAt = completedAt ?? now;
  } else if (existing.column.isDoneColumn && !targetColumn.isDoneColumn) {
    // Keo nguoc the ra khoi cot Done -> huy xac nhan diem dong gop
    completedAt = null;
    isVerified = false;
    verifiedById = null;
  }

  const movedTask = await prisma.task.update({
    where: { id: taskId },
    data: {
      columnId: targetColumn.id,
      position: newPosition,
      startedAt,
      completedAt,
      isVerified,
      verifiedById,
    },
    include: TASK_CARD_INCLUDE,
  });

  const currentCount = await prisma.task.count({
    where: { columnId: targetColumn.id },
  });
  const wipWarning = {
    exceeded: targetColumn.wipLimit !== null && currentCount > targetColumn.wipLimit,
    currentCount,
    wipLimit: targetColumn.wipLimit,
  };

  const movedAcrossColumns = existing.columnId !== targetColumn.id;
  if (movedAcrossColumns) {
    await prisma.activityLog.create({
      data: {
        projectId,
        taskId: movedTask.id,
        userId: actorUserId,
        action: `đã chuyển thẻ "${movedTask.title}" từ "${existing.column.title}" sang "${targetColumn.title}"`,
      },
    });
  }

  emitProjectEvent(projectId, 'task:moved', {
    task: movedTask,
    fromColumnId: existing.columnId,
    toColumnId: targetColumn.id,
    wipWarning,
  });

  return { task: movedTask, wipWarning };
}

/**
 * Xac nhan hoan thanh the (Verify) de cong Contribution Score — CHI LEADER duoc goi.
 */
export async function verifyTask(
  projectId: string,
  taskId: string,
  leaderUserId: string,
  input: VerifyTaskInput,
) {
  const existing = await assertTaskBelongsToProject(projectId, taskId);

  if (!existing.column.isDoneColumn) {
    throw new AppError(
      'Chỉ có thể xác nhận (Verify) thẻ đang nằm trong cột Hoàn thành (Done).',
      400,
    );
  }

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: {
      isVerified: input.isVerified,
      verifiedById: input.isVerified ? leaderUserId : null,
      completedAt: existing.completedAt ?? new Date(),
    },
    include: TASK_CARD_INCLUDE,
  });

  await prisma.activityLog.create({
    data: {
      projectId,
      taskId: updated.id,
      userId: leaderUserId,
      action: input.isVerified
        ? `đã xác nhận hoàn thành (Verify) thẻ "${updated.title}"`
        : `đã hủy xác nhận (Unverify) thẻ "${updated.title}"`,
    },
  });

  emitProjectEvent(projectId, 'task:verified', { task: updated });
  return updated;
}

// ==================== SUBTASKS (CHECKLIST) ====================

export async function createSubtask(
  projectId: string,
  taskId: string,
  input: CreateSubtaskInput,
) {
  await assertTaskBelongsToProject(projectId, taskId);
  const subtask = await prisma.subtask.create({
    data: { taskId, title: input.title },
  });
  emitProjectEvent(projectId, 'subtask:created', { taskId, subtask });
  return subtask;
}

export async function updateSubtask(
  projectId: string,
  taskId: string,
  subtaskId: string,
  input: UpdateSubtaskInput,
) {
  await assertTaskBelongsToProject(projectId, taskId);

  const existing = await prisma.subtask.findFirst({
    where: { id: subtaskId, taskId },
  });
  if (!existing) {
    throw new AppError('Không tìm thấy việc con (subtask).', 404);
  }

  const subtask = await prisma.subtask.update({
    where: { id: subtaskId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.isCompleted !== undefined ? { isCompleted: input.isCompleted } : {}),
    },
  });

  emitProjectEvent(projectId, 'subtask:updated', { taskId, subtask });
  return subtask;
}

export async function deleteSubtask(
  projectId: string,
  taskId: string,
  subtaskId: string,
) {
  await assertTaskBelongsToProject(projectId, taskId);

  const existing = await prisma.subtask.findFirst({
    where: { id: subtaskId, taskId },
  });
  if (!existing) {
    throw new AppError('Không tìm thấy việc con (subtask).', 404);
  }

  await prisma.subtask.delete({ where: { id: subtaskId } });
  emitProjectEvent(projectId, 'subtask:deleted', { taskId, subtaskId });
}

// ==================== COMMENTS ====================

export async function createComment(
  projectId: string,
  taskId: string,
  userId: string,
  input: CreateCommentInput,
) {
  const task = await assertTaskBelongsToProject(projectId, taskId);

  const comment = await prisma.comment.create({
    data: {
      taskId,
      userId,
      content: input.content,
    },
    include: { user: { select: USER_SUMMARY_SELECT } },
  });

  await prisma.activityLog.create({
    data: {
      projectId,
      taskId,
      userId,
      action: `đã bình luận vào thẻ "${task.title}"`,
    },
  });

  emitProjectEvent(projectId, 'comment:created', { taskId, comment });
  return comment;
}

export async function deleteComment(
  projectId: string,
  taskId: string,
  commentId: string,
  actorUserId: string,
  actorRole: MemberRole,
) {
  await assertTaskBelongsToProject(projectId, taskId);

  const comment = await prisma.comment.findFirst({
    where: { id: commentId, taskId },
  });
  if (!comment) {
    throw new AppError('Không tìm thấy bình luận.', 404);
  }

  if (comment.userId !== actorUserId && actorRole !== MemberRole.LEADER) {
    throw new AppError(
      'Chỉ tác giả bình luận hoặc Trưởng nhóm mới có quyền xóa bình luận này.',
      403,
    );
  }

  await prisma.comment.delete({ where: { id: commentId } });
  emitProjectEvent(projectId, 'comment:deleted', { taskId, commentId });
}

// ==================== ATTACHMENTS (MINH CHUNG) ====================

export async function createAttachment(
  projectId: string,
  taskId: string,
  userId: string,
  input: CreateAttachmentInput,
) {
  const task = await assertTaskBelongsToProject(projectId, taskId);

  const attachment = await prisma.attachment.create({
    data: {
      taskId,
      fileName: input.fileName,
      fileUrl: input.fileUrl,
      fileType: input.fileType,
    },
  });

  await prisma.activityLog.create({
    data: {
      projectId,
      taskId,
      userId,
      action: `đã đính kèm minh chứng "${attachment.fileName}" vào thẻ "${task.title}"`,
    },
  });

  emitProjectEvent(projectId, 'attachment:created', { taskId, attachment });
  return attachment;
}

export async function deleteAttachment(
  projectId: string,
  taskId: string,
  attachmentId: string,
) {
  await assertTaskBelongsToProject(projectId, taskId);

  const existing = await prisma.attachment.findFirst({
    where: { id: attachmentId, taskId },
  });
  if (!existing) {
    throw new AppError('Không tìm thấy tệp minh chứng.', 404);
  }

  await prisma.attachment.delete({ where: { id: attachmentId } });
  emitProjectEvent(projectId, 'attachment:deleted', { taskId, attachmentId });
}
