import { z } from 'zod';

export const createColumnSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Tên cột không được để trống.')
    .max(80, 'Tên cột tối đa 80 ký tự.'),
  wipLimit: z
    .number()
    .int('WIP Limit phải là số nguyên.')
    .min(1, 'WIP Limit phải lớn hơn hoặc bằng 1.')
    .nullable()
    .optional(),
  isStartColumn: z.boolean().optional().default(false),
  isDoneColumn: z.boolean().optional().default(false),
});

export const updateColumnSchema = z.object({
  title: z.string().trim().min(1).max(80).optional(),
  wipLimit: z.number().int().min(1).nullable().optional(),
  isStartColumn: z.boolean().optional(),
  isDoneColumn: z.boolean().optional(),
  prevPosition: z.string().nullable().optional(),
  nextPosition: z.string().nullable().optional(),
});

export type CreateColumnInput = z.infer<typeof createColumnSchema>;
export type UpdateColumnInput = z.infer<typeof updateColumnSchema>;
