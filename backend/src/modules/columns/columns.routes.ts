import { MemberRole } from '@prisma/client';
import { Router } from 'express';
import {
  requireAuth,
  requireProjectRole,
} from '../../middlewares/auth.middleware';
import {
  createColumnController,
  deleteColumnController,
  updateColumnController,
} from './columns.controller';

export const columnsRouter = Router({ mergeParams: true });

// Chi LEADER duoc tao / sua / sap xep / xoa cot Kanban
columnsRouter.use(requireAuth, requireProjectRole([MemberRole.LEADER]));

columnsRouter.post('/', createColumnController);
columnsRouter.patch('/:columnId', updateColumnController);
columnsRouter.delete('/:columnId', deleteColumnController);
