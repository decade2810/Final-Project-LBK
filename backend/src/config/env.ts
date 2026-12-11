import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV ?? 'development';

if (nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('Missing required environment variable: JWT_SECRET');
}

export const env = {
  port: Number(process.env.PORT ?? 5000),
  nodeEnv,
  databaseUrl: process.env.DATABASE_URL ?? '',
  jwtSecret:
    process.env.JWT_SECRET ?? 'edukanban-dev-secret-change-me-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
};
