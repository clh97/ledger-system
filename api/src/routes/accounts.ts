/**
 * Account routes.
 * Handles HTTP requests for account management.
 */

import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  listAccounts,
  getAccount,
  createAccount,
  updateAccount,
  deleteAccount,
  getAccountBalance,
} from '../services/accountService';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import { AccountCreateSchema, AccountUpdateSchema } from '../models/account';
import { parseISODate } from '../utils/date';

const router = Router();

/**
 * GET /accounts
 * List all active accounts.
 */
router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const accounts = await listAccounts();
    res.json({ data: accounts });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /accounts
 * Create a new account.
 */
router.post(
  '/',
  validateBody(AccountCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const account = await createAccount(req.body);
      res.status(201).json({ data: account });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /accounts/:id
 * Get a single account by ID.
 */
export const GetAccountParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid account ID format'),
});

router.get(
  '/:id',
  validateParams(GetAccountParamsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const account = await getAccount(req.params.id as string);
      res.json({ data: account });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /accounts/:id/balance?at=ISO_DATE
 * Calculate account balance at a specific point in time.
 * If `at` is omitted, returns real-time balance.
 */
export const BalanceQuerySchema = z.object({
  at: z.string().datetime().optional(),
});

router.get(
  '/:id/balance',
  validateParams(GetAccountParamsSchema),
  validateQuery(BalanceQuerySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      let asOfDate: Date | undefined;
      if (req.query.at && typeof req.query.at === 'string') {
        const parsedDate = parseISODate(req.query.at);
        if (!parsedDate) {
          return res.status(400).json({
            error: {
              code: 'INVALID_DATE',
              message: 'Invalid ISO date format for "at" parameter',
              timestamp: new Date().toISOString(),
            },
          });
        }
        asOfDate = parsedDate;
      }

      const balance = await getAccountBalance(req.params.id as string, asOfDate);
      res.json({ data: balance });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PATCH /accounts/:id
 * Update an account by ID.
 */
router.patch(
  '/:id',
  validateParams(GetAccountParamsSchema),
  validateBody(AccountUpdateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const account = await updateAccount(req.params.id as string, req.body);
      res.json({ data: account });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /accounts/:id
 * Delete an account by ID (soft delete).
 */
router.delete(
  '/:id',
  validateParams(GetAccountParamsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await deleteAccount(req.params.id as string);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

export default router;
