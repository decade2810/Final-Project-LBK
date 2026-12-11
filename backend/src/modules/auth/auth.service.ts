import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middlewares/error.middleware';
import { LoginInput, RegisterInput, UpdateProfileInput } from './auth.schema';

const SAFE_USER_SELECT = {
  id: true,
  email: true,
  fullName: true,
  studentCode: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
} as const;

function signAccessToken(user: { id: string; email: string }): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };

  return jwt.sign({ sub: user.id, email: user.email }, env.jwtSecret, options);
}

export async function registerUser(input: RegisterInput) {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError('Email này đã được đăng ký trước đó.', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      studentCode: input.studentCode ?? null,
    },
    select: SAFE_USER_SELECT,
  });

  const accessToken = signAccessToken(user);

  return { user, accessToken };
}

export async function loginUser(input: LoginInput) {
  const userWithPassword = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!userWithPassword) {
    throw new AppError('Email hoặc mật khẩu không chính xác.', 401);
  }

  const isPasswordValid = await bcrypt.compare(
    input.password,
    userWithPassword.passwordHash,
  );

  if (!isPasswordValid) {
    throw new AppError('Email hoặc mật khẩu không chính xác.', 401);
  }

  const { passwordHash: _removed, ...user } = userWithPassword;
  const accessToken = signAccessToken(user);

  return { user, accessToken };
}

export async function getCurrentUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...SAFE_USER_SELECT,
      _count: {
        select: {
          memberships: true,
          assignedTasks: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError('Không tìm thấy tài khoản.', 404);
  }

  return user;
}

export async function updateCurrentUserProfile(
  userId: string,
  input: UpdateProfileInput,
) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.studentCode !== undefined ? { studentCode: input.studentCode } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
    },
    select: SAFE_USER_SELECT,
  });
}
