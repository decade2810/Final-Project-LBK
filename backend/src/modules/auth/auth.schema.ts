import { z } from 'zod';

export const registerSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Email không đúng định dạng.')
    .transform((val) => val.toLowerCase()),
  password: z
    .string()
    .min(6, 'Mật khẩu phải có ít nhất 6 ký tự.')
    .max(72, 'Mật khẩu tối đa 72 ký tự.'),
  fullName: z
    .string()
    .trim()
    .min(2, 'Họ và tên phải có ít nhất 2 ký tự.')
    .max(100, 'Họ và tên tối đa 100 ký tự.'),
  studentCode: z
    .string()
    .trim()
    .max(30, 'Mã sinh viên / giảng viên tối đa 30 ký tự.')
    .optional(),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Email không đúng định dạng.')
    .transform((val) => val.toLowerCase()),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
});

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Họ và tên phải có ít nhất 2 ký tự.')
    .max(100, 'Họ và tên tối đa 100 ký tự.')
    .optional(),
  studentCode: z
    .string()
    .trim()
    .max(30, 'Mã sinh viên / giảng viên tối đa 30 ký tự.')
    .nullable()
    .optional(),
  avatarUrl: z
    .string()
    .url('Đường dẫn ảnh đại diện không hợp lệ.')
    .nullable()
    .optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
