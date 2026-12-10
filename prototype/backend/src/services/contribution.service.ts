import { Column, Task, User } from '../types/models';

export interface MemberContribution {
  userId: string;
  fullName: string;
  studentCode: string;
  verifiedTasks: number;
  onTimeTasks: number;
  lateTasks: number;
  contributionScore: number;
  contributionPercent: number;
  activeWorkload: number;
  doneWorkload: number;
}

export interface ProjectAnalytics {
  totalTasks: number;
  doneTasks: number;
  completionRatePercent: number;
  pendingVerifyCount: number;
  averageLeadTimeDays: number;
  averageCycleTimeDays: number;
  formulaNote: string;
  members: MemberContribution[];
}

function isCompletedLate(task: Task): boolean {
  if (!task.dueDate || !task.completedAt) return false;
  // So sánh phần ngày YYYY-MM-DD
  const completedDay = task.completedAt.slice(0, 10);
  return completedDay > task.dueDate;
}

function diffInDays(startIso: string, endIso: string): number {
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  return Math.max(0, ms / (1000 * 60 * 60 * 24));
}

/**
 * Thuật toán cốt lõi của đồ án:
 * 1) Tính Điểm Đóng Góp (Contribution Score):
 *    - Chỉ tính Task ở cột Done VÀ đã được Trưởng nhóm xác nhận (isVerified === true) -> chống gian lận cày điểm ảo.
 *    - Đúng hạn: 1.0 * storyPoints | Trễ hạn: 0.7 * storyPoints.
 * 2) Tính chỉ số Kanban chuẩn:
 *    - Lead Time = trung bình (completedAt - createdAt)
 *    - Cycle Time = trung bình (completedAt - startedAt)
 */
export function calculateProjectAnalytics(
  tasks: Task[],
  columns: Column[],
  users: User[]
): ProjectAnalytics {
  const doneColumnIds = new Set(columns.filter((c) => c.isDoneColumn).map((c) => c.id));
  const studentUsers = users.filter((u) => u.role !== 'MENTOR');

  const doneTasks = tasks.filter((t) => doneColumnIds.has(t.columnId));
  const pendingVerifyCount = doneTasks.filter((t) => !t.isVerified).length;

  // Tính Lead Time & Cycle Time trung bình (đơn vị: ngày)
  const leadTimes = doneTasks
    .filter((t) => t.completedAt)
    .map((t) => diffInDays(t.createdAt, t.completedAt!));

  const cycleTimes = doneTasks
    .filter((t) => t.startedAt && t.completedAt)
    .map((t) => diffInDays(t.startedAt!, t.completedAt!));

  const avgLead = leadTimes.length
    ? Number((leadTimes.reduce((sum, d) => sum + d, 0) / leadTimes.length).toFixed(2))
    : 0;

  const avgCycle = cycleTimes.length
    ? Number((cycleTimes.reduce((sum, d) => sum + d, 0) / cycleTimes.length).toFixed(2))
    : 0;

  // Tính điểm đóng góp cho từng sinh viên
  const rawMembers = studentUsers.map((student) => {
    const verified = doneTasks.filter((t) => t.assigneeId === student.id && t.isVerified);

    let score = 0;
    let onTimeTasks = 0;
    let lateTasks = 0;

    for (const task of verified) {
      if (isCompletedLate(task)) {
        score += task.storyPoints * 0.7;
        lateTasks += 1;
      } else {
        score += task.storyPoints * 1.0;
        onTimeTasks += 1;
      }
    }

    const activeWorkload = tasks.filter(
      (t) => t.assigneeId === student.id && !doneColumnIds.has(t.columnId)
    ).length;

    const doneWorkload = doneTasks.filter((t) => t.assigneeId === student.id).length;

    return {
      userId: student.id,
      fullName: student.fullName,
      studentCode: student.studentCode,
      verifiedTasks: verified.length,
      onTimeTasks,
      lateTasks,
      contributionScore: Number(score.toFixed(2)),
      contributionPercent: 0,
      activeWorkload,
      doneWorkload
    };
  });

  const totalScore = rawMembers.reduce((sum, m) => sum + m.contributionScore, 0);

  const members: MemberContribution[] = rawMembers
    .map((m) => ({
      ...m,
      contributionPercent: totalScore > 0 ? Number(((m.contributionScore / totalScore) * 100).toFixed(1)) : 0
    }))
    .sort((a, b) => b.contributionScore - a.contributionScore);

  return {
    totalTasks: tasks.length,
    doneTasks: doneTasks.length,
    completionRatePercent: tasks.length ? Math.round((doneTasks.length / tasks.length) * 100) : 0,
    pendingVerifyCount,
    averageLeadTimeDays: avgLead,
    averageCycleTimeDays: avgCycle,
    formulaNote: 'Chỉ tính thẻ đã Verify ở cột Done: Đúng hạn = 1.0 × StoryPoints, Trễ hạn = 0.7 × StoryPoints',
    members
  };
}
