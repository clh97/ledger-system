/**
 * Project routes.
 * Handles HTTP requests for project management and spending tracking.
 */

import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  listProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
} from '../services/projectService';
import { validateBody, validateParams } from '../middleware/validate';
import { ProjectCreateSchema, ProjectUpdateSchema } from '../models/project.model';

const router = Router();

/**
 * GET /projects
 * List all projects.
 */
router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const projects = await listProjects();
    res.json({ data: projects });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /projects
 * Create a new project.
 */
router.post(
  '/',
  validateBody(ProjectCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const project = await createProject(req.body);
      res.status(201).json({ data: project });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /projects/:id
 * Get a single project by ID with aggregated spend, category breakdown, and linked transactions.
 */
export const GetProjectParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid project ID format'),
});

router.get(
  '/:id',
  validateParams(GetProjectParamsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const project = await getProject(req.params.id as string);
      res.json({ data: project });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PATCH /projects/:id
 * Update a project by ID.
 */
router.patch(
  '/:id',
  validateParams(GetProjectParamsSchema),
  validateBody(ProjectUpdateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const project = await updateProject(req.params.id as string, req.body);
      res.json({ data: project });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /projects/:id
 * Delete a project by ID.
 * Throws 409 if project has linked transactions.
 */
router.delete(
  '/:id',
  validateParams(GetProjectParamsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await deleteProject(req.params.id as string);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

export default router;
