import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from './env';

let ioInstance: SocketIOServer | null = null;

export function initSocket(httpServer: http.Server): SocketIOServer {
  ioInstance = new SocketIOServer(httpServer, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
    },
  });

  ioInstance.on('connection', (socket) => {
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

  return ioInstance;
}

/**
 * Phat su kien Real-time den toan bo thanh vien dang mo cung du an (projectId).
 */
export function emitProjectEvent(
  projectId: string,
  event: string,
  payload: unknown,
): void {
  if (!ioInstance) return;
  ioInstance.to(`project:${projectId}`).emit(event, payload);
}
