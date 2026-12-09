/**
 * Insights and AI-generated report handlers.
 * POST /insights/report - generate LLM-powered transaction insights
 */

import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate';
import { generateInsightReport } from '../services/insightService';
import { parseISODate } from '../utils/date';
import { createAppError } from '../middleware/errorHandler';

const router = Router();

export const InsightReportBodySchema = z.object({
  accountId: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid account ID format').optional(),
  projectId: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid project ID format').optional(),
  category: z.string().optional(),
  type: z.enum(['income', 'expense', 'transfer']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  start: z.string().optional(),
  end: z.string().optional(),
  dateRange: z.object({
    start: z.string().optional(),
    end: z.string().optional(),
  }).optional(),
  // Accept common aliases used by clients.
  account: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid account ID format').optional(),
  project: z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid project ID format').optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

router.post(
  '/report',
  validateBody(InsightReportBodySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as z.infer<typeof InsightReportBodySchema>;
      const startDateRaw =
        body.startDate || body.from || body.start || body.dateRange?.start;
      const endDateRaw =
        body.endDate || body.to || body.end || body.dateRange?.end;

      let startDate: Date | undefined;
      let endDate: Date | undefined;

      if (startDateRaw) {
        const parsed = parseISODate(startDateRaw);
        if (!parsed) throw createAppError('INVALID_DATE', 'Invalid startDate format', 400);
        startDate = parsed;
      }
      if (endDateRaw) {
        const parsed = parseISODate(endDateRaw);
        if (!parsed) throw createAppError('INVALID_DATE', 'Invalid endDate format', 400);
        endDate = parsed;
      }
      if (startDate && endDate && startDate > endDate) {
        throw createAppError('INVALID_DATE', 'startDate must be before or equal to endDate', 400);
      }

      const report = await generateInsightReport({
        accountId: body.accountId || body.account,
        projectId: body.projectId || body.project,
        category: body.category,
        type: body.type,
        startDate,
        endDate,
      });

      res.json(report);
    } catch (error) {
      next(error);
    }
  }
);

export default router;
