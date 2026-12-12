import http from 'http';
import { app } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { initSocket } from './config/socket';

const httpServer = http.createServer(app);
initSocket(httpServer);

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
