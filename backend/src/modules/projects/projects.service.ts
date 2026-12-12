import crypto from 'crypto';
import { MemberRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { emitProjectEvent } from '../../config/socket';
import { AppError } from '../../middlewares/error.middleware';
import { getInitialPositions } from '../../utils/ordering';
import {
  CreateProjectInput,
  JoinProjectInput,
  UpdateMemberRoleInput,
  UpdateProjectInput,
} from './projects.schema';

const MEMBER_USER_SELECT = {
  id: true,
  email: true,
  fullName: true,
  studentCode: true,
  avatarUrl: true,
} as const;

async function generateUniqueInviteCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = `EDU-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const exists = await prisma.project.findUnique({
      where: { inviteCode: code },
      select: { id: true },
    });
    if (!exists) return code;
  }
  return `EDU-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
}

export async function listUserProjects(userId: string) {
  const memberships = await prisma.projectMember.findMany({
    where: { userId },
    orderBy: { joinedAt: 'desc' },
    include: {
      project: {
        include: {
          createdBy: { select: MEMBER_USER_SELECT },
          _count: {
            select: {
              members: true,
              columns: true,
              milestones: true,
            },
          },
        },
      },
    },
  });

  return memberships.map((item) => ({
    ...item.project,
    myRole: item.role,
    joinedAt: item.joinedAt,
  }));
}

export async function createProject(userId: string, input: CreateProjectInput) {
  if (input.startDate && input.endDate && input.endDate < input.startDate) {
    throw new AppError('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.', 400);
  }

  const inviteCode = await generateUniqueInviteCode();
  const [pos0, pos1, pos2, pos3] = getInitialPositions(4);

  const project = await prisma.$transaction(async (tx) => {
    const created = await tx.project.create({
      data: {
        title: input.title,
        description: input.description ?? null,
        inviteCode,
        startDate: input.startDate ?? null,
        endDate: input.endDate ?? null,
        createdById: userId,
        members: {
          create: {
            userId,
            role: MemberRole.LEADER,
          },
        },
        columns: {
          create: [
            { title: 'Backlog', position: pos0, wipLimit: null },
            { title: 'To Do', position: pos1, wipLimit: null },
            {
              title: 'In Progress',
              position: pos2,
              wipLimit: 3,
              isStartColumn: true,
            },
            {
              title: 'Done',
              position: pos3,
              wipLimit: null,
              isDoneColumn: true,
            },
          ],
        },
      },
      include: {
        members: {
          include: { user: { select: MEMBER_USER_SELECT } },
        },
        columns: {
          orderBy: { position: 'asc' },
        },
      },
    });

    await tx.activityLog.create({
      data: {
        projectId: created.id,
        userId,
        action: `đã khởi tạo dự án "${created.title}" với 4 cột Kanban mặc định`,
      },
    });

    return created;
  });

  return { ...project, myRole: MemberRole.LEADER };
}

export async function joinProjectByInviteCode(
  userId: string,
  input: JoinProjectInput,
) {
  const project = await prisma.project.findUnique({
    where: { inviteCode: input.inviteCode },
    select: { id: true, title: true },
  });

  if (!project) {
    throw new AppError('Mã mời không tồn tại hoặc đã sai. Vui lòng kiểm tra lại.', 404);
  }

  const existing = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: {
        projectId: project.id,
        userId,
      },
    },
  });

  if (existing) {
    throw new AppError('Bạn đã là thành viên của dự án này rồi.', 409);
  }

  const membership = await prisma.$transaction(async (tx) => {
    const created = await tx.projectMember.create({
      data: {
        projectId: project.id,
        userId,
        role: input.role,
      },
      include: {
        user: { select: MEMBER_USER_SELECT },
        project: true,
      },
    });

    await tx.activityLog.create({
      data: {
        projectId: project.id,
        userId,
        action: `đã tham gia dự án với vai trò ${input.role}`,
      },
    });

    return created;
  });

  emitProjectEvent(project.id, 'member:joined', {
    projectId: project.id,
    member: {
      userId: membership.userId,
      role: membership.role,
      user: membership.user,
    },
  });

  return {
    project: membership.project,
    role: membership.role,
    joinedAt: membership.joinedAt,
  };
}

export async function getProjectBoard(projectId: string, myRole: MemberRole) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      createdBy: { select: MEMBER_USER_SELECT },
      members: {
        orderBy: { joinedAt: 'asc' },
        include: { user: { select: MEMBER_USER_SELECT } },
      },
      milestones: {
        orderBy: { dueDate: 'asc' },
      },
      columns: {
        orderBy: { position: 'asc' },
        include: {
          tasks: {
            orderBy: { position: 'asc' },
            include: {
              assignee: { select: MEMBER_USER_SELECT },
              verifiedBy: { select: MEMBER_USER_SELECT },
              milestone: {
                select: { id: true, title: true, status: true, dueDate: true },
              },
              subtasks: { orderBy: { createdAt: 'asc' } },
              _count: {
                select: {
                  comments: true,
                  attachments: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!project) {
    throw new AppError('Không tìm thấy dự án.', 404);
  }

  const columnsWithWip = project.columns.map((column) => ({
    ...column,
    taskCount: column.tasks.length,
    wipExceeded:
      column.wipLimit !== null && column.tasks.length > column.wipLimit,
  }));

  return {
    ...project,
    myRole,
    columns: columnsWithWip,
  };
}

export async function updateProject(
  projectId: string,
  userId: string,
  input: UpdateProjectInput,
) {
  if (input.startDate && input.endDate && input.endDate < input.startDate) {
    throw new AppError('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.', 400);
  }

  const updated = await prisma.project.update({
    where: { id: projectId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.startDate !== undefined ? { startDate: input.startDate } : {}),
      ...(input.endDate !== undefined ? { endDate: input.endDate } : {}),
    },
  });

  await prisma.activityLog.create({
    data: {
      projectId,
      userId,
      action: `đã cập nhật thông tin dự án "${updated.title}"`,
    },
  });

  emitProjectEvent(projectId, 'project:updated', { project: updated });
  return updated;
}

export async function deleteProject(projectId: string) {
  await prisma.project.delete({
    where: { id: projectId },
  });
}

export async function updateProjectMemberRole(
  projectId: string,
  actorUserId: string,
  targetUserId: string,
  input: UpdateMemberRoleInput,
) {
  const target = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: targetUserId } },
    include: { user: { select: MEMBER_USER_SELECT } },
  });

  if (!target) {
    throw new AppError('Thành viên này không tồn tại trong dự án.', 404);
  }

  if (target.role === MemberRole.LEADER && input.role !== MemberRole.LEADER) {
    const leaderCount = await prisma.projectMember.count({
      where: { projectId, role: MemberRole.LEADER },
    });
    if (leaderCount <= 1) {
      throw new AppError(
        'Dự án phải có ít nhất 1 Trưởng nhóm (LEADER). Hãy chỉ định Trưởng nhóm khác trước.',
        400,
      );
    }
  }

  const updated = await prisma.projectMember.update({
    where: { projectId_userId: { projectId, userId: targetUserId } },
    data: { role: input.role },
    include: { user: { select: MEMBER_USER_SELECT } },
  });

  await prisma.activityLog.create({
    data: {
      projectId,
      userId: actorUserId,
      action: `đã đổi vai trò của ${updated.user.fullName} thành ${input.role}`,
    },
  });

  emitProjectEvent(projectId, 'member:updated', { member: updated });
  return updated;
}

export async function removeProjectMember(
  projectId: string,
  actorUserId: string,
  actorRole: MemberRole,
  targetUserId: string,
) {
  if (actorRole !== MemberRole.LEADER && actorUserId !== targetUserId) {
    throw new AppError('Chỉ Trưởng nhóm mới có quyền xóa thành viên khác.', 403);
  }

  const target = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: targetUserId } },
    include: { user: { select: MEMBER_USER_SELECT } },
  });

  if (!target) {
    throw new AppError('Thành viên không tồn tại trong dự án.', 404);
  }

  if (target.role === MemberRole.LEADER) {
    const leaderCount = await prisma.projectMember.count({
      where: { projectId, role: MemberRole.LEADER },
    });
    if (leaderCount <= 1) {
      throw new AppError(
        'Không thể rời/xóa Trưởng nhóm duy nhất của dự án. Hãy chuyển quyền LEADER hoặc xóa dự án.',
        400,
      );
    }
  }

  await prisma.projectMember.delete({
    where: { projectId_userId: { projectId, userId: targetUserId } },
  });

  await prisma.activityLog.create({
    data: {
      projectId,
      userId: actorUserId,
      action:
        actorUserId === targetUserId
          ? `đã rời khỏi dự án`
          : `đã xóa ${target.user.fullName} khỏi dự án`,
    },
  });

  emitProjectEvent(projectId, 'member:removed', { userId: targetUserId });
}
