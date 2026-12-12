import cors from 'cors';
import express, { Request, Response } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { errorHandler } from './middlewares/error.middleware';
import { authRouter } from './modules/auth/auth.routes';
import { columnsRouter } from './modules/columns/columns.routes';
import { projectsRouter } from './modules/projects/projects.routes';
import { tasksRouter } from './modules/tasks/tasks.routes';

export const app = express();

// Bao mat header HTTP co ban & cho phep Frontend goi API
app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  }),
);
app.use(express.json({ limit: '2mb' }));

// Trang thong tin goc
app.get('/', (_req: Request, res: Response) => {
  res.json({
    name: 'EduKanban Official API',
    version: '1.0.0',
    docs: 'Xem huong dan tai backend/README.md',
    endpoints: {
      health: 'GET /api/health',
      auth: '/api/auth (register, login, me)',
      projects: '/api/projects (CRUD, join, board, members)',
      columns: '/api/projects/:projectId/columns (CRUD, WIP limit, reorder)',
      tasks:
        '/api/projects/:projectId/tasks (CRUD, filter, move, verify, subtasks, comments, attachments)',
    },
  });
});

// Kiem tra tinh trang server & ket noi PostgreSQL
app.get('/api/health', async (_req: Request, res: Response) => {
  let database: 'connected' | 'not_configured' | 'disconnected' = 'not_configured';

  if (env.databaseUrl) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch {
      database = 'disconnected';
    }
  }

  res.status(200).json({
    status: 'ok',
    environment: env.nodeEnv,
    database,
    timestamp: new Date().toISOString(),
  });
});

// Cac module API chinh
app.use('/api/auth', authRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/projects/:projectId/columns', columnsRouter);
app.use('/api/projects/:projectId/tasks', tasksRouter);

// Route khong ton tai (404)
app.use((_req: Request, res: Response) => {
  res.status(404).json({ message: 'Không tìm thấy endpoint API yêu cầu.' });
});

// Middleware xu ly loi tap trung (phai dat o cuoi cung)
app.use(errorHandler);
