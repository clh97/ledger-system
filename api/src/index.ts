// Application bootstrap: wire middleware, routes, and database connection, then listen.
import express from 'express';
import cors from 'cors';
import { config } from './config';
import { connectDb } from './db';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';
import docsRouter from './docs/router';
import accountsRouter from './routes/accounts';
import transactionsRouter from './routes/transactions';
import budgetsRouter from './routes/budgets';
import projectsRouter from './routes/projects';
import insightsRouter from './routes/insights';

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/docs', docsRouter);
app.use('/accounts', accountsRouter);
app.use('/transactions', transactionsRouter);
app.use('/budgets', budgetsRouter);
app.use('/projects', projectsRouter);
app.use('/insights', insightsRouter);

app.use(errorHandler);

async function start(): Promise<void> {
  if (typeof connectDb === 'function') {
    await connectDb();
  }

  app.listen(config.port, () => {
    logger.info(`Personal ledger API listening on :${config.port}`);
  });
}

start().catch((err: unknown) => {
  logger.error('Failed to start server', err);
  process.exit(1);
});

export default app;