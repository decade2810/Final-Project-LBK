import { ActivityLog, Column, Milestone, Project, Task, User, WeeklyReport } from '../types/models';

// Kho dữ liệu mẫu trong RAM (giống hệt bản Frontend Prototype để test đồng bộ).
// Khi chuyển sang PostgreSQL, các hàm đọc/ghi ở đây sẽ được thay bằng Prisma Client (prisma.task.findMany...).

export const DEMO_PROJECT_ID = 'proj-kho-2026';

export const db = {
  users: [
    { id: 'u1', email: 'leader@edukanban.vn', password: '123456', fullName: 'Trần Minh Anh', studentCode: 'SV2101', role: 'LEADER' },
    { id: 'u2', email: 'nam@edukanban.vn', password: '123456', fullName: 'Nguyễn Hoàng Nam', studentCode: 'SV2104', role: 'MEMBER' },
    { id: 'u3', email: 'ha@edukanban.vn', password: '123456', fullName: 'Lê Thu Hà', studentCode: 'SV2112', role: 'MEMBER' },
    { id: 'u4', email: 'bao@edukanban.vn', password: '123456', fullName: 'Phạm Quốc Bảo', studentCode: 'SV2119', role: 'MEMBER' },
    { id: 'u5', email: 'mentor@edukanban.vn', password: '123456', fullName: 'TS. Nguyễn Văn Hùng', studentCode: 'GV008', role: 'MENTOR' }
  ] as User[],

  projects: [
    {
      id: DEMO_PROJECT_ID,
      title: 'Đồ án: Web Quản lý Kho hàng',
      description: 'Xây dựng hệ thống quản lý kho hàng và báo cáo tồn kho cho doanh nghiệp vừa và nhỏ',
      inviteCode: 'KHO-2026',
      createdById: 'u1'
    }
  ] as Project[],

  columns: [
    { id: 'todo', projectId: DEMO_PROJECT_ID, title: 'Cần làm (To Do)', position: 'a0', wipLimit: null, isStartColumn: false, isDoneColumn: false },
    { id: 'in_progress', projectId: DEMO_PROJECT_ID, title: 'Đang làm (In Progress)', position: 'a1', wipLimit: 3, isStartColumn: true, isDoneColumn: false },
    { id: 'review', projectId: DEMO_PROJECT_ID, title: 'Chờ kiểm tra (Review)', position: 'a2', wipLimit: 3, isStartColumn: false, isDoneColumn: false },
    { id: 'done', projectId: DEMO_PROJECT_ID, title: 'Hoàn thành (Done)', position: 'a3', wipLimit: null, isStartColumn: false, isDoneColumn: true }
  ] as Column[],

  milestones: [
    {
      id: 'm1',
      projectId: DEMO_PROJECT_ID,
      title: 'Mốc 1: Phân tích nghiệp vụ & Thiết kế Database',
      dueDate: '2026-11-15',
      status: 'APPROVED',
      mentorFeedback: 'Sơ đồ ERD rõ ràng, tách bảng phân quyền hợp lý.'
    },
    {
      id: 'm2',
      projectId: DEMO_PROJECT_ID,
      title: 'Mốc 2: Xây dựng lõi Backend API & Bảng Kanban',
      dueDate: '2026-12-05',
      status: 'SUBMITTED',
      mentorFeedback: null
    },
    {
      id: 'm3',
      projectId: DEMO_PROJECT_ID,
      title: 'Mốc 3: Dashboard Đánh giá, Kiểm thử & Deploy',
      dueDate: '2026-12-25',
      status: 'IN_PROGRESS',
      mentorFeedback: null
    }
  ] as Milestone[],

  tasks: [
    {
      id: 'EK-01', projectId: DEMO_PROJECT_ID, columnId: 'done', milestoneId: 'm1', assigneeId: 'u1', verifiedById: 'u1',
      title: 'Thiết kế sơ đồ ERD & Prisma Schema 11 bảng',
      description: 'Hoàn thiện thiết kế quan hệ và migration lên PostgreSQL.',
      position: 'a0', priority: 'HIGH', storyPoints: 5, dueDate: '2026-11-12',
      createdAt: '2026-11-08T08:00:00Z', startedAt: '2026-11-09T09:00:00Z', completedAt: '2026-11-11T16:00:00Z',
      isVerified: true,
      subtasks: [{ id: 's1', title: 'Vẽ sơ đồ ERD chuẩn 3NF', isCompleted: true }],
      comments: [{ id: 'c1', userId: 'u5', content: 'Thiết kế khóa ngoại và index tốt!', createdAt: '2026-11-12T07:20:00Z' }]
    },
    {
      id: 'EK-02', projectId: DEMO_PROJECT_ID, columnId: 'done', milestoneId: 'm1', assigneeId: 'u3', verifiedById: 'u1',
      title: 'Vẽ Wireframe 5 màn hình chính trên Figma',
      description: 'Thiết kế layout Đăng nhập, Bảng Kanban, Modal Task, Dashboard Đóng góp.',
      position: 'a1', priority: 'MEDIUM', storyPoints: 3, dueDate: '2026-11-14',
      createdAt: '2026-11-10T08:00:00Z', startedAt: '2026-11-12T08:00:00Z', completedAt: '2026-11-14T15:00:00Z',
      isVerified: true,
      subtasks: [], comments: []
    },
    {
      id: 'EK-03', projectId: DEMO_PROJECT_ID, columnId: 'done', milestoneId: 'm2', assigneeId: 'u2', verifiedById: 'u1',
      title: 'Xây dựng API Đăng nhập JWT & Middleware phân quyền',
      description: 'Cài đặt JWT access token và RoleGuard cho 3 vai trò.',
      position: 'a2', priority: 'URGENT', storyPoints: 5, dueDate: '2026-11-24',
      createdAt: '2026-11-20T08:00:00Z', startedAt: '2026-11-22T09:00:00Z', completedAt: '2026-11-26T13:00:00Z', // Trễ 2 ngày -> hệ số 0.7x
      isVerified: true,
      subtasks: [], comments: []
    },
    {
      id: 'EK-04', projectId: DEMO_PROJECT_ID, columnId: 'done', milestoneId: 'm2', assigneeId: 'u4', verifiedById: null,
      title: 'Tích hợp upload file minh chứng qua Cloudinary',
      description: 'Cho phép thành viên đính kèm ảnh chụp màn hình và PDF trong thẻ công việc.',
      position: 'a3', priority: 'MEDIUM', storyPoints: 3, dueDate: '2026-12-03',
      createdAt: '2026-11-27T08:00:00Z', startedAt: '2026-11-28T09:00:00Z', completedAt: '2026-11-30T18:00:00Z',
      isVerified: false, // Đang chờ Trưởng nhóm gọi API /verify để cộng điểm
      subtasks: [], comments: []
    },
    {
      id: 'EK-05', projectId: DEMO_PROJECT_ID, columnId: 'review', milestoneId: 'm2', assigneeId: 'u1', verifiedById: null,
      title: 'API di chuyển thẻ tối ưu bằng Fractional Indexing',
      description: 'Cập nhật thứ tự cột và thẻ với độ phức tạp O(1).',
      position: 'a0', priority: 'HIGH', storyPoints: 5, dueDate: '2026-12-04',
      createdAt: '2026-11-28T08:00:00Z', startedAt: '2026-11-29T08:00:00Z', completedAt: null,
      isVerified: false, subtasks: [], comments: []
    },
    {
      id: 'EK-06', projectId: DEMO_PROJECT_ID, columnId: 'in_progress', milestoneId: 'm2', assigneeId: 'u2', verifiedById: null,
      title: 'Đồng bộ kéo thả thời gian thực bằng Socket.IO',
      description: 'Chia room theo projectId và phát sự kiện real-time.',
      position: 'a0', priority: 'HIGH', storyPoints: 5, dueDate: '2026-12-05',
      createdAt: '2026-11-28T10:00:00Z', startedAt: '2026-11-30T08:00:00Z', completedAt: null,
      isVerified: false, subtasks: [], comments: []
    },
    {
      id: 'EK-07', projectId: DEMO_PROJECT_ID, columnId: 'in_progress', milestoneId: 'm2', assigneeId: 'u3', verifiedById: null,
      title: 'Giao diện kéo thả Kanban với @dnd-kit & WIP Limit',
      description: 'Hiển thị cảnh báo đỏ khi cột Đang làm vượt quá 3 thẻ.',
      position: 'a1', priority: 'URGENT', storyPoints: 5, dueDate: '2026-11-29',
      createdAt: '2026-11-25T08:00:00Z', startedAt: '2026-11-27T08:00:00Z', completedAt: null,
      isVerified: false, subtasks: [], comments: []
    },
    {
      id: 'EK-08', projectId: DEMO_PROJECT_ID, columnId: 'todo', milestoneId: 'm3', assigneeId: 'u4', verifiedById: null,
      title: 'Xây dựng trang Dashboard tính điểm Contribution Score',
      description: 'Hiển thị biểu đồ tỷ trọng đóng góp và Lead/Cycle Time.',
      position: 'a0', priority: 'HIGH', storyPoints: 5, dueDate: '2026-12-15',
      createdAt: '2026-11-30T08:00:00Z', startedAt: null, completedAt: null,
      isVerified: false, subtasks: [], comments: []
    }
  ] as Task[],

  reports: [
    {
      id: 'r3',
      projectId: DEMO_PROJECT_ID,
      weekNumber: 3,
      summary: 'Hoàn thành Auth JWT, phân quyền 3 vai trò và đang tích hợp Socket.IO cho Mốc 2.',
      doneItems: ['EK-01: Thiết kế ERD (Trần Minh Anh)', 'EK-02: Wireframe Figma (Lê Thu Hà)', 'EK-03: API Auth JWT (Nguyễn Hoàng Nam)'],
      inProgressItems: ['EK-06: Đồng bộ Socket.IO (Nguyễn Hoàng Nam)', 'EK-07: Kéo thả @dnd-kit (Lê Thu Hà)'],
      risks: 'EK-07 đang trễ hạn 2 ngày, cần hỗ trợ xử lý Optimistic UI.',
      status: 'REVIEWED',
      mentorFeedback: 'Tiến độ tốt, tuần sau ưu tiên hoàn thiện cơ chế Verify tính điểm.',
      createdAt: '2026-11-28T10:00:00Z'
    }
  ] as WeeklyReport[],

  activityLogs: [] as ActivityLog[]
};

export function addActivityLog(projectId: string, userId: string, action: string, taskId: string | null = null): ActivityLog {
  const log: ActivityLog = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    projectId,
    taskId,
    userId,
    action,
    createdAt: new Date().toISOString()
  };
  db.activityLogs.unshift(log);
  return log;
}
