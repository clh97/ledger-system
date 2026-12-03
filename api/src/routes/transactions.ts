/**
 * Transactions route handlers.
 * GET /transactions - list/filter transactions
 * POST /transactions - create a transaction
 * PATCH /transactions/:id - update a transaction
 * DELETE /transactions/:id - delete a transaction
 */

import { Router, Request, Response, NextFunction } from 'express';

const router = Router();

// TODO: Implement transaction routes
router.get('/', (_req: Request, res: Response, _next: NextFunction) => {
  res.json({ transactions: [] });
});

export default router;
