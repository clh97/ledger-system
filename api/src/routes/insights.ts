/**
 * Insights and AI-generated report handlers.
 * POST /insights/report - generate LLM-powered transaction insights
 */

import { Router, Request, Response, NextFunction } from 'express';

const router = Router();

// TODO: Implement insights routes
router.post('/report', (_req: Request, res: Response, _next: NextFunction) => {
  res.json({ report: 'AI report generation not yet implemented' });
});

export default router;
