import { prisma } from '../../config/prisma';
import { emitProjectEvent } from '../../config/socket';
import { AppError } from '../../middlewares/error.middleware';
import { getPositionBetween } from '../../utils/ordering';
import { CreateColumnInput, UpdateColumnInput } from './columns.schema';

export async function createColumn(
  projectId: string,
  userId: string,
  input: CreateColumnInput,
) {
  if (input.isStartColumn && input.isDoneColumn) {
    throw new AppError(
      'Một cột không thể đồng thời là cột Bắt đầu (Start) và Hoàn thành (Done).',
      400,
    );
  }

  const lastColumn = await prisma.column.findFirst({
    where: { projectId },
    orderBy: { position: 'desc' },
    select: { position: true },
  });

  const position = getPositionBetween(lastColumn?.position ?? null, null);

  const column = await prisma.column.create({
    data: {
      projectId,
      title: input.title,
      position,
      wipLimit: input.wipLimit ?? null,
      isStartColumn: input.isStartColumn,
      isDoneColumn: input.isDoneColumn,
    },
  });

  await prisma.activityLog.create({
    data: {
      projectId,
      userId,
      action: `đã tạo cột mới "${column.title}"`,
    },
  });

  emitProjectEvent(projectId, 'column:created', { column });
  return column;
}

export async function updateColumn(
  projectId: string,
  columnId: string,
  userId: string,
  input: UpdateColumnInput,
) {
  const existing = await prisma.column.findFirst({
    where: { id: columnId, projectId },
  });

  if (!existing) {
    throw new AppError('Không tìm thấy cột trong dự án này.', 404);
  }

  const nextIsStart = input.isStartColumn ?? existing.isStartColumn;
  const nextIsDone = input.isDoneColumn ?? existing.isDoneColumn;
  if (nextIsStart && nextIsDone) {
    throw new AppError(
      'Một cột không thể đồng thời là cột Bắt đầu (Start) và Hoàn thành (Done).',
      400,
    );
  }

  const hasReorder =
    input.prevPosition !== undefined || input.nextPosition !== undefined;
  const newPosition = hasReorder
    ? getPositionBetween(input.prevPosition ?? null, input.nextPosition ?? null)
    : undefined;

  const updated = await prisma.column.update({
    where: { id: columnId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.wipLimit !== undefined ? { wipLimit: input.wipLimit } : {}),
      ...(input.isStartColumn !== undefined
        ? { isStartColumn: input.isStartColumn }
        : {}),
      ...(input.isDoneColumn !== undefined
        ? { isDoneColumn: input.isDoneColumn }
        : {}),
      ...(newPosition !== undefined ? { position: newPosition } : {}),
    },
  });

  await prisma.activityLog.create({
    data: {
      projectId,
      userId,
      action: `đã cập nhật cột "${updated.title}"`,
    },
  });

  emitProjectEvent(projectId, 'column:updated', { column: updated });
  return updated;
}

export async function deleteColumn(
  projectId: string,
  columnId: string,
  userId: string,
) {
  const existing = await prisma.column.findFirst({
    where: { id: columnId, projectId },
  });

  if (!existing) {
    throw new AppError('Không tìm thấy cột trong dự án này.', 404);
  }

  await prisma.column.delete({ where: { id: columnId } });

  await prisma.activityLog.create({
    data: {
      projectId,
      userId,
      action: `đã xóa cột "${existing.title}"`,
    },
  });

  emitProjectEvent(projectId, 'column:deleted', { columnId });
}
