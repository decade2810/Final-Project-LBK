import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middlewares/error.middleware';
import {
  createAttachmentSchema,
  createCommentSchema,
  createSubtaskSchema,
  createTaskSchema,
  listTasksQuerySchema,
  moveTaskSchema,
  updateSubtaskSchema,
  updateTaskSchema,
  verifyTaskSchema,
} from './tasks.schema';
import {
  createAttachment,
  createComment,
  createSubtask,
  createTask,
  deleteAttachment,
  deleteComment,
  deleteSubtask,
  deleteTask,
  getTaskDetail,
  listProjectTasks,
  moveTask,
  updateSubtask,
  updateTask,
  verifyTask,
} from './tasks.service';

export async function listTasksController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.projectMember) throw new AppError('Không có quyền truy cập.', 403);
    const query = listTasksQuerySchema.parse(req.query);
    const tasks = await listProjectTasks(req.projectMember.projectId, query);
    res.status(200).json({ tasks });
  } catch (error) {
    next(error);
  }
}

export async function getTaskDetailController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.projectMember) throw new AppError('Không có quyền truy cập.', 403);
    const task = await getTaskDetail(
      req.projectMember.projectId,
      req.params.taskId,
    );
    res.status(200).json({ task });
  } catch (error) {
    next(error);
  }
}

export async function createTaskController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    const input = createTaskSchema.parse(req.body);
    const result = await createTask(
      req.projectMember.projectId,
      req.user.id,
      input,
    );
    res.status(201).json({
      message: 'Tạo công việc thành công.',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateTaskController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    const input = updateTaskSchema.parse(req.body);
    const task = await updateTask(
      req.projectMember.projectId,
      req.params.taskId,
      req.user.id,
      input,
    );
    res.status(200).json({
      message: 'Cập nhật công việc thành công.',
      task,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteTaskController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    await deleteTask(
      req.projectMember.projectId,
      req.params.taskId,
      req.user.id,
    );
    res.status(200).json({ message: 'Đã xóa công việc thành công.' });
  } catch (error) {
    next(error);
  }
}

export async function moveTaskController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    const input = moveTaskSchema.parse(req.body);
    const result = await moveTask(
      req.projectMember.projectId,
      req.params.taskId,
      req.user.id,
      input,
    );
    res.status(200).json({
      message: 'Di chuyển thẻ công việc thành công.',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyTaskController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    const input = verifyTaskSchema.parse(req.body ?? {});
    const task = await verifyTask(
      req.projectMember.projectId,
      req.params.taskId,
      req.user.id,
      input,
    );
    res.status(200).json({
      message: input.isVerified
        ? 'Đã xác nhận hoàn thành (Verify) công việc.'
        : 'Đã hủy xác nhận công việc.',
      task,
    });
  } catch (error) {
    next(error);
  }
}

export async function createSubtaskController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.projectMember) throw new AppError('Không có quyền truy cập.', 403);
    const input = createSubtaskSchema.parse(req.body);
    const subtask = await createSubtask(
      req.projectMember.projectId,
      req.params.taskId,
      input,
    );
    res.status(201).json({ subtask });
  } catch (error) {
    next(error);
  }
}

export async function updateSubtaskController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.projectMember) throw new AppError('Không có quyền truy cập.', 403);
    const input = updateSubtaskSchema.parse(req.body);
    const subtask = await updateSubtask(
      req.projectMember.projectId,
      req.params.taskId,
      req.params.subtaskId,
      input,
    );
    res.status(200).json({ subtask });
  } catch (error) {
    next(error);
  }
}

export async function deleteSubtaskController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.projectMember) throw new AppError('Không có quyền truy cập.', 403);
    await deleteSubtask(
      req.projectMember.projectId,
      req.params.taskId,
      req.params.subtaskId,
    );
    res.status(200).json({ message: 'Đã xóa việc con.' });
  } catch (error) {
    next(error);
  }
}

export async function createCommentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    const input = createCommentSchema.parse(req.body);
    const comment = await createComment(
      req.projectMember.projectId,
      req.params.taskId,
      req.user.id,
      input,
    );
    res.status(201).json({ comment });
  } catch (error) {
    next(error);
  }
}

export async function deleteCommentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    await deleteComment(
      req.projectMember.projectId,
      req.params.taskId,
      req.params.commentId,
      req.user.id,
      req.projectMember.role,
    );
    res.status(200).json({ message: 'Đã xóa bình luận.' });
  } catch (error) {
    next(error);
  }
}

export async function createAttachmentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    const input = createAttachmentSchema.parse(req.body);
    const attachment = await createAttachment(
      req.projectMember.projectId,
      req.params.taskId,
      req.user.id,
      input,
    );
    res.status(201).json({ attachment });
  } catch (error) {
    next(error);
  }
}

export async function deleteAttachmentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.projectMember) throw new AppError('Không có quyền truy cập.', 403);
    await deleteAttachment(
      req.projectMember.projectId,
      req.params.taskId,
      req.params.attachmentId,
    );
    res.status(200).json({ message: 'Đã xóa tệp minh chứng.' });
  } catch (error) {
    next(error);
  }
}
