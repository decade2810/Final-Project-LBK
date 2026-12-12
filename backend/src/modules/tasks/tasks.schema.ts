import { TaskPriority } from '@prisma/client';
import { z } from 'zod';

const isoDate = z
  .string()
  .datetime({ message: 'Ngày phải theo chuẩn ISO 8601.' })
  .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày phải có dạng YYYY-MM-DD.'))
  .transform((val) => new Date(val));

export const listTasksQuerySchema = z.object({
  search: z.string().trim().optional(),
  columnId: z.string().trim().optional(),
  assigneeId: z.string().trim().optional(),
  milestoneId: z.string().trim().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  overdue: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export const createTaskSchema = z.object({
  columnId: z.string().min(1, 'Vui lòng chọn cột chứa công việc.'),
  title: z
    .string()
    .trim()
    .min(2, 'Tiêu đề công việc phải có ít nhất 2 ký tự.')
    .max(200, 'Tiêu đề công việc tối đa 200 ký tự.'),
  description: z.string().trim().max(5000).optional(),
  priority: z.nativeEnum(TaskPriority).optional().default(TaskPriority.MEDIUM),
  storyPoints: z
    .number()
    .int('Story Points phải là số nguyên.')
    .min(1, 'Story Points tối thiểu là 1.')
    .max(21, 'Story Points tối đa là 21.')
    .optional()
    .default(1),
  dueDate: isoDate.optional(),
  assigneeId: z.string().min(1).nullable().optional(),
  milestoneId: z.string().min(1).nullable().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  storyPoints: z.number().int().min(1).max(21).optional(),
  dueDate: isoDate.nullable().optional(),
  assigneeId: z.string().min(1).nullable().optional(),
  milestoneId: z.string().min(1).nullable().optional(),
});

export const moveTaskSchema = z.object({
  targetColumnId: z.string().min(1, 'Thiếu mã cột đích (targetColumnId).'),
  prevPosition: z.string().nullable().optional(),
  nextPosition: z.string().nullable().optional(),
});

export const verifyTaskSchema = z.object({
  isVerified: z.boolean().optional().default(true),
});

export const createSubtaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Nội dung việc con không được để trống.')
    .max(200),
});

export const updateSubtaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  isCompleted: z.boolean().optional(),
});

export const createCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Nội dung bình luận không được để trống.')
    .max(2000),
});

export const createAttachmentSchema = z.object({
  fileName: z.string().trim().min(1, 'Tên tệp không được để trống.').max(255),
  fileUrl: z.string().trim().url('Đường dẫn tệp minh chứng không hợp lệ.'),
  fileType: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .optional()
    .default('link'),
});

export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type MoveTaskInput = z.infer<typeof moveTaskSchema>;
export type VerifyTaskInput = z.infer<typeof verifyTaskSchema>;
export type CreateSubtaskInput = z.infer<typeof createSubtaskSchema>;
export type UpdateSubtaskInput = z.infer<typeof updateSubtaskSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type CreateAttachmentInput = z.infer<typeof createAttachmentSchema>;
