/**
 * Projects route handlers.
 * GET /projects - list all projects
 * POST /projects - create a project
 * GET /projects/:id - get a specific project
 * GET /projects/:id/transactions - get transactions tagged to a project
 */

import { Router, Request, Response, NextFunction } from 'express';

const router = Router();

// TODO: Implement project routes
router.get('/', (_req: Request, res: Response, _next: NextFunction) => {
  res.json({ projects: [] });
});

export default router;
