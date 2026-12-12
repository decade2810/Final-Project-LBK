import { MemberRole } from '@prisma/client';
import { z } from 'zod';

const isoDateOptional = z
  .string()
  .datetime({ message: 'Ngày phải theo chuẩn ISO 8601 (VD: 2026-12-31T00:00:00Z).' })
  .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày phải có dạng YYYY-MM-DD.'))
  .transform((val) => new Date(val));

export const createProjectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Tên dự án phải có ít nhất 3 ký tự.')
    .max(150, 'Tên dự án tối đa 150 ký tự.'),
  description: z.string().trim().max(1000).optional(),
  startDate: isoDateOptional.optional(),
  endDate: isoDateOptional.optional(),
});

export const updateProjectSchema = z.object({
  title: z.string().trim().min(3).max(150).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  startDate: isoDateOptional.nullable().optional(),
  endDate: isoDateOptional.nullable().optional(),
});

export const joinProjectSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .min(4, 'Mã mời không hợp lệ.')
    .transform((val) => val.toUpperCase()),
  role: z.enum([MemberRole.MEMBER, MemberRole.MENTOR]).default(MemberRole.MEMBER),
});

export const updateMemberRoleSchema = z.object({
  role: z.nativeEnum(MemberRole),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type JoinProjectInput = z.infer<typeof joinProjectSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
