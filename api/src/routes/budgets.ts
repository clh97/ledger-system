/**
 * Budget and scheduled items routes.
 * Handles HTTP requests for budget management and cash flow projections.
 */

import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  listBudgets,
  createBudget,
  listScheduledItems,
  createScheduledItem,
  updateScheduledItem,
  deleteScheduledItem,
  projectBalance,
  getMonthlyCategories,
} from '../services/budgetService';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import { BudgetCreateSchema, BudgetUpdateSchema } from '../models/budget.model';
import {
  ScheduledItemCreateSchema,
  ScheduledItemUpdateSchema,
} from '../models/scheduledItem.model';

const router = Router();

/**
 * GET /budgets
 * List all budgets, optionally filtered by month (YYYY-MM).
 */
export const ListBudgetsQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be in YYYY-MM format').optional(),
});

router.get(
  '/',
  validateQuery(ListBudgetsQuerySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const month = typeof req.query.month === 'string' ? req.query.month : undefined;
      const budgets = await listBudgets(month);
      res.json({ data: budgets });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /budgets
 * Create a new budget for a specific month and category.
 * Request body must include: month (YYYY-MM), category, limit, and optionally notes.
 */
router.post(
  '/',
  validateBody(BudgetCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const budget = await createBudget(req.body);
      res.status(201).json({ data: budget });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /budgets/projection
 * Project account balance across future dates using scheduled items.
 *
 * Query parameters:
 *   - accountId: account to project (required, ObjectId)
 *   - days: number of days to project (optional, default 90, max 365)
 *
 * Returns array of:
 * {
 *   date: ISO date,
 *   projectedBalance: balance on that date in cents,
 *   items: [
 *     { description, amount (cents), type (income/bill/transfer) }
 *   ]
 * }
 *
 * BALANCE CALCULATION:
 * - Starts from account's current balance
 * - For each scheduled item occurrence on a date:
 *   - If type='income': balance += amount
 *   - If type='bill': balance -= amount
 *   - If type='transfer': net is zero (both sides cancel)
 * - Only days with scheduled items appear in results
 */
export const ProjectionQuerySchema = z.object({
  accountId: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid account ID format'),
  days: z
    .string()
    .transform(Number)
    .pipe(z.number().int().min(1).max(365))
    .optional(),
});

router.get(
  '/projection',
  validateQuery(ProjectionQuerySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const accountId = req.query.accountId as string;
      const days = req.query.days ? Number(req.query.days) : 90;

      const projection = await projectBalance(accountId, days);
      res.json({
        data: projection,
        summary: {
          accountId,
          daysProjected: days,
          changesCount: projection.length,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /budgets/scheduled-items
 * List scheduled items (recurring bills, income, transfers).
 *
 * Query parameters:
 *   - accountId: filter to specific account (optional, ObjectId)
 *   - includeInactive: include inactive items (optional, default false)
 */
export const ListScheduledItemsQuerySchema = z.object({
  accountId: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid account ID format').optional(),
  includeInactive: z
    .string()
    .transform((v) => v === 'true')
    .pipe(z.boolean())
    .optional(),
});

router.get(
  '/scheduled-items',
  validateQuery(ListScheduledItemsQuerySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const accountId = typeof req.query.accountId === 'string' ? req.query.accountId : undefined;
      const includeInactive = req.query.includeInactive === 'true';

      const items = await listScheduledItems(accountId, includeInactive);
      res.json({ data: items });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /budgets/scheduled-items
 * Create a new scheduled item (recurring bill, income, or transfer).
 *
 * RECURRING PATTERNS:
 * - 'once': occurs on startDate only
 * - 'daily': occurs every day
 * - 'weekly': occurs every 7 days (same day of week)
 * - 'biweekly': occurs every 14 days
 * - 'monthly': occurs on same day each month
 * - 'quarterly': occurs every 3 months
 * - 'yearly': occurs every 12 months
 */
router.post(
  '/scheduled-items',
  validateBody(ScheduledItemCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const item = await createScheduledItem(req.body);
      res.status(201).json({ data: item });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /budgets/scheduled-items/:id
 * Get a single scheduled item.
 */
export const GetScheduledItemParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid scheduled item ID format'),
});

router.get(
  '/scheduled-items/:id',
  validateParams(GetScheduledItemParamsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // For now, just call list and filter
      // In a full implementation, would have getScheduledItem()
      const items = await listScheduledItems();
      const item = items.find((i) => i._id.toString() === req.params.id);

      if (!item) {
        return res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: 'Scheduled item not found',
            timestamp: new Date().toISOString(),
          },
        });
      }

      res.json({ data: item });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PATCH /budgets/scheduled-items/:id
 * Update a scheduled item.
 */
router.patch(
  '/scheduled-items/:id',
  validateParams(GetScheduledItemParamsSchema),
  validateBody(ScheduledItemUpdateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const item = await updateScheduledItem(req.params.id as string, req.body);
      res.json({ data: item });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /budgets/scheduled-items/:id
 * Delete a scheduled item.
 */
router.delete(
  '/scheduled-items/:id',
  validateParams(GetScheduledItemParamsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await deleteScheduledItem(req.params.id as string);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /budgets/reports/monthly-categories
 * Generate monthly spending breakdown by category.
 *
 * Query parameters:
 *   - month: YYYY-MM format (required)
 *
 * Returns array of:
 * {
 *   category: category name,
 *   income: total income in cents,
 *   expense: total expense in cents,
 *   net: (income - expense) in cents
 * }
 *
 * Sorted by expense amount (highest to lowest).
 */
export const MonthlyReportQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be in YYYY-MM format'),
});

router.get(
  '/reports/monthly-categories',
  validateQuery(MonthlyReportQuerySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const month = req.query.month as string;
      const report = await getMonthlyCategories(month);

      res.json({
        data: report,
        summary: {
          month,
          categories: report.length,
          totalIncome: report.reduce((sum, row) => sum + row.income, 0),
          totalExpense: report.reduce((sum, row) => sum + row.expense, 0),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
