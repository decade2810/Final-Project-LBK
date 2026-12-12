import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middlewares/error.middleware';
import {
  createProjectSchema,
  joinProjectSchema,
  updateMemberRoleSchema,
  updateProjectSchema,
} from './projects.schema';
import {
  createProject,
  deleteProject,
  getProjectBoard,
  joinProjectByInviteCode,
  listUserProjects,
  removeProjectMember,
  updateProject,
  updateProjectMemberRole,
} from './projects.service';

export async function listProjectsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Chưa xác thực người dùng.', 401);
    const projects = await listUserProjects(req.user.id);
    res.status(200).json({ projects });
  } catch (error) {
    next(error);
  }
}

export async function createProjectController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Chưa xác thực người dùng.', 401);
    const input = createProjectSchema.parse(req.body);
    const project = await createProject(req.user.id, input);
    res.status(201).json({
      message: 'Tạo dự án thành công.',
      project,
    });
  } catch (error) {
    next(error);
  }
}

export async function joinProjectController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw new AppError('Chưa xác thực người dùng.', 401);
    const input = joinProjectSchema.parse(req.body);
    const result = await joinProjectByInviteCode(req.user.id, input);
    res.status(200).json({
      message: 'Tham gia dự án thành công.',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProjectBoardController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.projectMember) throw new AppError('Không có quyền truy cập dự án.', 403);
    const project = await getProjectBoard(
      req.projectMember.projectId,
      req.projectMember.role,
    );
    res.status(200).json({ project });
  } catch (error) {
    next(error);
  }
}

export async function updateProjectController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    const input = updateProjectSchema.parse(req.body);
    const project = await updateProject(
      req.projectMember.projectId,
      req.user.id,
      input,
    );
    res.status(200).json({
      message: 'Cập nhật dự án thành công.',
      project,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteProjectController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.projectMember) throw new AppError('Không có quyền thực hiện thao tác.', 403);
    await deleteProject(req.projectMember.projectId);
    res.status(200).json({ message: 'Đã xóa dự án thành công.' });
  } catch (error) {
    next(error);
  }
}

export async function updateMemberRoleController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    const input = updateMemberRoleSchema.parse(req.body);
    const member = await updateProjectMemberRole(
      req.projectMember.projectId,
      req.user.id,
      req.params.userId,
      input,
    );
    res.status(200).json({
      message: 'Cập nhật vai trò thành viên thành công.',
      member,
    });
  } catch (error) {
    next(error);
  }
}

export async function removeMemberController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user || !req.projectMember) {
      throw new AppError('Không có quyền thực hiện thao tác.', 403);
    }
    await removeProjectMember(
      req.projectMember.projectId,
      req.user.id,
      req.projectMember.role,
      req.params.userId,
    );
    res.status(200).json({ message: 'Đã cập nhật danh sách thành viên.' });
  } catch (error) {
    next(error);
  }
}
