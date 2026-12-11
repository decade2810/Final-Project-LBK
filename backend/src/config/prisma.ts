import { PrismaClient } from '@prisma/client';
import { env } from './env';

// Giu duy nhat 1 ket noi PrismaClient trong moi truong dev (tranh mo qua nhieu connection khi hot-reload)
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.nodeEnv !== 'production') {
  globalForPrisma.prisma = prisma;
}
