import http from 'http';
import cors from 'cors';
import express from 'express';
import { Server as SocketIOServer } from 'socket.io';
import authRoutes from './routes/auth.routes';
import boardRoutes from './routes/board.routes';
import { createTaskRoutes } from './routes/task.routes';
import milestoneRoutes from './routes/milestone.routes';
import reportRoutes from './routes/report.routes';
import analyticsRoutes from './routes/analytics.routes';

const app = express();
const httpServer = http.createServer(app);

// Cấu hình Socket.IO cho đồng bộ thời gian thực (Real-time Kanban)
const io = new SocketIOServer(httpServer, {
  cors: { origin: '*' }
});

io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client đã kết nối: ${socket.id}`);

  // Client gửi sự kiện join:project để chỉ nhận cập nhật đúng bảng dự án của mình
  socket.on('join:project', (projectId: string) => {
    socket.join(projectId);
    console.log(`[Socket.IO] ${socket.id} đã vào phòng dự án: ${projectId}`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client ngắt kết nối: ${socket.id}`);
  });
});

// Global Middlewares
app.use(cors());
app.use(express.json());

// Trang chủ API liệt kê toàn bộ endpoints có sẵn để dễ xem trên trình duyệt
app.get('/', (_req, res) => {
  res.json({
    service: 'EduKanban Backend Prototype API',
    status: 'running',
    demoAccounts: {
      LEADER: { email: 'leader@edukanban.vn', password: '123456' },
      MEMBER: { email: 'nam@edukanban.vn', password: '123456' },
      MENTOR: { email: 'mentor@edukanban.vn', password: '123456' }
    },
    endpoints: [
      'POST   /api/auth/login',
      'GET    /api/auth/me',
      'GET    /api/projects/demo/board',
      'POST   /api/tasks                      (LEADER, MEMBER)',
      'PATCH  /api/tasks/:id/move             (LEADER, MEMBER - Fractional Indexing + WIP + Socket.IO)',
      'PATCH  /api/tasks/:id/verify           (Chỉ LEADER - Cộng điểm đóng góp)',
      'POST   /api/tasks/:id/comments         (LEADER, MEMBER, MENTOR)',
      'GET    /api/milestones',
      'PATCH  /api/milestones/:id/submit      (Chỉ LEADER)',
      'PATCH  /api/milestones/:id/review      (Chỉ MENTOR)',
      'GET    /api/reports',
      'POST   /api/reports/generate           (Chỉ LEADER - Tự tổng hợp từ Kanban)',
      'PATCH  /api/reports/:id/review         (Chỉ MENTOR)',
      'GET    /api/analytics/contribution     (Contribution Score + Lead/Cycle Time + Workload)'
    ]
  });
});

// Gắn các module Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', boardRoutes);
app.use('/api/tasks', createTaskRoutes(io));
app.use('/api/milestones', milestoneRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/analytics', analyticsRoutes);

const PORT = Number(process.env.PORT) || 4000;
httpServer.listen(PORT, () => {
  console.log(`\n🚀 EduKanban Backend Prototype đang chạy tại: http://localhost:${PORT}`);
  console.log(`📖 Mở http://localhost:${PORT} trên trình duyệt để xem danh sách API!\n`);
});
