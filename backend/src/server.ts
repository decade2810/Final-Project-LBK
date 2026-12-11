import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { app } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

const httpServer = http.createServer(app);

// Thiet lap Socket.IO chia phong theo tung projectId de dong bo Real-time
export const io = new SocketIOServer(httpServer, {
  cors: {
    origin: env.clientUrl,
    credentials: true,
  },
});

io.on('connection', (socket) => {
  socket.on('join:project', (projectId: string) => {
    if (typeof projectId === 'string' && projectId.trim()) {
      socket.join(`project:${projectId}`);
    }
  });

  socket.on('leave:project', (projectId: string) => {
    if (typeof projectId === 'string' && projectId.trim()) {
      socket.leave(`project:${projectId}`);
    }
  });
});

httpServer.listen(env.port, () => {
  console.log(`EduKanban API server running at http://localhost:${env.port}`);
});

// Dong ket noi DB gon gang khi tat server
async function shutdown() {
  console.log('Shutting down server...');
  await prisma.$disconnect();
  httpServer.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
