/**
 * Accounts route handlers.
 * GET /accounts - list all accounts
 * POST /accounts - create an account
 * GET /accounts/:id - get a specific account
 * PATCH /accounts/:id - update an account
 * DELETE /accounts/:id - delete an account
 * GET /accounts/:id/balance - get account balance at a point in time
 */

import { Router, Request, Response, NextFunction } from 'express';

const router = Router();

// TODO: Implement account routes
router.get('/', (_req: Request, res: Response, _next: NextFunction) => {
  res.json({ accounts: [] });
});

export default router;
