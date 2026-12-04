/**
 * Transaction routes.
 * Handles HTTP requests for transaction management with filtering and pagination.
 */

import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  listTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from '../services/transactionService';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import { TransactionCreateSchema, TransactionUpdateSchema } from '../models/transaction.model';
import { parseISODate } from '../utils/date';
import { createAppError } from '../middleware/errorHandler';

const router = Router();

/**
 * GET /transactions
 * List transactions with optional filtering and pagination.
 * Query parameters:
 *   - accountId: filter by account
 *   - category: filter by category
 *   - projectId: filter by project
 *   - type: filter by transaction type (income, expense, transfer)
 *   - startDate: filter by date range (ISO date)
 *   - endDate: filter by date range (ISO date)
 *   - page: pagination page (default: 1)
 *   - limit: items per page (default: 50)
 */
const ListTransactionsQuerySchema = z.object({
  accountId: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid account ID format').optional(),
  category: z.string().optional(),
  projectId: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid project ID format').optional(),
  type: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  page: z.string().transform(Number).pipe(z.number().int().positive()).optional(),
  limit: z.string().transform(Number).pipe(z.number().int().positive().max(500)).optional(),
});

router.get(
  '/',
  validateQuery(ListTransactionsQuerySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Parse dates if provided
      let startDate: Date | undefined;
      let endDate: Date | undefined;

      if (typeof req.query.startDate === 'string') {
        const parsed = parseISODate(req.query.startDate);
        if (!parsed) {
          throw createAppError('INVALID_DATE', 'Invalid startDate format', 400);
        }
        startDate = parsed;
      }

      if (typeof req.query.endDate === 'string') {
        const parsed = parseISODate(req.query.endDate);
        if (!parsed) {
          throw createAppError('INVALID_DATE', 'Invalid endDate format', 400);
        }
        endDate = parsed;
      }

      const result = await listTransactions(
        {
          accountId: typeof req.query.accountId === 'string' ? req.query.accountId : undefined,
          category: typeof req.query.category === 'string' ? req.query.category : undefined,
          type: typeof req.query.type === 'string' ? req.query.type : undefined,
          projectId: typeof req.query.projectId === 'string' ? req.query.projectId : undefined,
          startDate,
          endDate,
        },
        {
          page: typeof req.query.page === 'string' ? Number(req.query.page) : undefined,
          limit: typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined,
        }
      );

      res.json({
        data: result.transactions,
        pagination: {
          total: result.total,
          page: req.query.page ? Number(req.query.page) : 1,
          limit: req.query.limit ? Number(req.query.limit) : 50,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /transactions
 * Create a new transaction.
 */
router.post(
  '/',
  validateBody(TransactionCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const transaction = await createTransaction(req.body);
      res.status(201).json({ data: transaction });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /transactions/:id
 * Get a single transaction by ID.
 */
const GetTransactionParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid transaction ID format'),
});

router.get(
  '/:id',
  validateParams(GetTransactionParamsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const transaction = await getTransaction(req.params.id as string);
      res.json({ data: transaction });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PATCH /transactions/:id
 * Update a transaction by ID.
 */
router.patch(
  '/:id',
  validateParams(GetTransactionParamsSchema),
  validateBody(TransactionUpdateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const transaction = await updateTransaction(req.params.id as string, req.body);
      res.json({ data: transaction });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /transactions/:id
 * Delete a transaction by ID.
 */
router.delete(
  '/:id',
  validateParams(GetTransactionParamsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await deleteTransaction(req.params.id as string);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

export default router;
