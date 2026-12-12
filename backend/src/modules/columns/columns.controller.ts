import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middlewares/error.middleware';
import { createColumnSchema, updateColumnSchema } from './columns.schema';
import { createColumn, deleteColumn, updateColumn } from './columns.service';

export async function createColumnController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    const input = createColumnSchema.parse(req.body);
    const column = await createColumn(
      req.projectMember.projectId,
      req.user.id,
      input,
    );
    res.status(201).json({
      message: 'Tạo cột thành công.',
      column,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateColumnController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    const input = updateColumnSchema.parse(req.body);
    const column = await updateColumn(
      req.projectMember.projectId,
      req.params.columnId,
      req.user.id,
      input,
    );
    res.status(200).json({
      message: 'Cập nhật cột thành công.',
      column,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteColumnController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    await deleteColumn(
      req.projectMember.projectId,
      req.params.columnId,
      req.user.id,
    );
    res.status(200).json({ message: 'Đã xóa cột thành công.' });
  } catch (error) {
    next(error);
  }
}
