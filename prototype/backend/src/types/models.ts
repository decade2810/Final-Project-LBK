// Định nghĩa các kiểu dữ liệu (TypeScript Interfaces) cốt lõi cho EduKanban

export type MemberRole = 'LEADER' | 'MEMBER' | 'MENTOR';
export type MilestoneStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'APPROVED' | 'REVISION_NEEDED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type ReportStatus = 'DRAFT' | 'SUBMITTED' | 'REVIEWED';

export interface User {
  id: string;
  email: string;
  password: string; // Lưu ý: Lên bản chính thức bắt buộc mã hóa bằng bcrypt!
  fullName: string;
  studentCode: string;
  role: MemberRole;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  inviteCode: string;
  createdById: string;
}

export interface Column {
  id: string;
  projectId: string;
  title: string;
  position: string;       // Chuỗi Fractional Indexing (a0, a1, a2...)
  wipLimit: number | null;
  isStartColumn: boolean; // Đánh dấu cột "Đang làm" để tự ghi startedAt
  isDoneColumn: boolean;  // Đánh dấu cột "Hoàn thành" để tự ghi completedAt
}

export interface Subtask {
  id: string;
  title: string;
  isCompleted: boolean;
}

export interface Comment {
  id: string;
  userId: string;
  content: string;
  createdAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  columnId: string;
  milestoneId: string | null;
  assigneeId: string | null;
  verifiedById: string | null;
  title: string;
  description: string;
  position: string;       // Chuỗi Fractional Indexing giúp kéo thả O(1)
  priority: TaskPriority;
  storyPoints: number;    // 1, 2, 3, 5, 8
  dueDate: string | null; // ISO YYYY-MM-DD
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  isVerified: boolean;    // Chỉ tính điểm đóng góp khi isVerified = true
  subtasks: Subtask[];
  comments: Comment[];
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  dueDate: string;
  status: MilestoneStatus;
  mentorFeedback: string | null;
}

export interface WeeklyReport {
  id: string;
  projectId: string;
  weekNumber: number;
  summary: string;
  doneItems: string[];
  inProgressItems: string[];
  risks: string;
  status: ReportStatus;
  mentorFeedback: string | null;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  projectId: string;
  taskId: string | null;
  userId: string;
  action: string;
  createdAt: string;
}

export interface AuthUserPayload {
  userId: string;
  email: string;
  fullName: string;
  role: MemberRole;
}
