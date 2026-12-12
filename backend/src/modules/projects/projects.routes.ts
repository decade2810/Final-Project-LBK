import { MemberRole } from '@prisma/client';
import { Router } from 'express';
import {
  requireAuth,
  requireProjectRole,
} from '../../middlewares/auth.middleware';
import {
  createProjectController,
  deleteProjectController,
  getProjectBoardController,
  joinProjectController,
  listProjectsController,
  removeMemberController,
  updateMemberRoleController,
  updateProjectController,
} from './projects.controller';

export const projectsRouter = Router();

// Tat ca API du an deu yeu cau da dang nhap JWT
projectsRouter.use(requireAuth);

projectsRouter.get('/', listProjectsController);
projectsRouter.post('/', createProjectController);
projectsRouter.post('/join', joinProjectController);

// Chi thanh vien thuoc dung projectId moi xem duoc bang Kanban (chong IDOR)
projectsRouter.get('/:projectId', requireProjectRole(), getProjectBoardController);

// Chi LEADER duoc sua / xoa du an va doi vai tro thanh vien
projectsRouter.patch(
  '/:projectId',
  requireProjectRole([MemberRole.LEADER]),
  updateProjectController,
);
projectsRouter.delete(
  '/:projectId',
  requireProjectRole([MemberRole.LEADER]),
  deleteProjectController,
);
projectsRouter.patch(
  '/:projectId/members/:userId/role',
  requireProjectRole([MemberRole.LEADER]),
  updateMemberRoleController,
);
projectsRouter.delete(
  '/:projectId/members/:userId',
  requireProjectRole(),
  removeMemberController,
);
