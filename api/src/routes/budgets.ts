/**
 * Budgets and scheduled items route handlers.
 * GET /budgets - list budgets and scheduled items
 * POST /budgets - create a budget or scheduled item
 * GET /budgets/projection - project future balance
 */

import { Router, Request, Response, NextFunction } from 'express';

const router = Router();

// TODO: Implement budget routes
router.get('/', (_req: Request, res: Response, _next: NextFunction) => {
  res.json({ budgets: [] });
});

export default router;
