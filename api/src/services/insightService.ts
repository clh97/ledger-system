import { Types } from 'mongoose';
import { createAppError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import { Transaction } from '../models/transaction.model';
import { Project } from '../models/project.model';
import { config } from '../config';

export interface InsightFilters {
  accountId?: string;
  projectId?: string;
  category?: string;
  type?: 'income' | 'expense' | 'transfer';
  startDate?: Date;
  endDate?: Date;
}

export interface InsightGroup {
  name: string;
  category?: string;
  count: number;
  total: number;
}

export interface LargestExpense {
  transactionId: string;
  merchant: string;
  description: string;
  amount: number;
  occurredAt: string;
  category: string;
  project?: string;
}

export interface InsightReport {
  report: string;
  summary: string;
  groups: InsightGroup[];
  largestExpenses: LargestExpense[];
  transactionCount: number;
  expenseCount: number;
  totalExpense: number;
  provider: 'openai' | 'anthropic';
}

interface ScopedTransaction {
  transactionId: string;
  merchant: string;
  description: string;
  amount: number;
  occurredAt: string;
  category: string;
  project?: string;
  type: string;
}

function asObjectId(value: string, field: string): Types.ObjectId {
  if (!Types.ObjectId.isValid(value)) {
    throw createAppError('INVALID_ID', `Invalid ${field} format`, 400);
  }
  return new Types.ObjectId(value);
}

async function loadScopedTransactions(filters: InsightFilters): Promise<ScopedTransaction[]> {
  const filter: Record<string, unknown> = { type: 'expense' };

  if (filters.accountId) filter.accountId = asObjectId(filters.accountId, 'account ID');
  if (filters.projectId) filter.projectId = asObjectId(filters.projectId, 'project ID');
  if (filters.category) filter.category = filters.category;
  if (filters.type) filter.type = filters.type;

  if (filters.startDate || filters.endDate) {
    const occurredAt: Record<string, Date> = {};
    if (filters.startDate) occurredAt.$gte = filters.startDate;
    if (filters.endDate) occurredAt.$lte = filters.endDate;
    filter.occurredAt = occurredAt;
  }

  const transactions = await Transaction.find(filter)
    .sort({ occurredAt: -1 })
    .limit(500)
    .lean();

  const projectIds = [...new Set(
    transactions
      .map((transaction) => transaction.projectId?.toString())
      .filter((id): id is string => Boolean(id))
  )];
  const projects = projectIds.length
    ? await Project.find({ _id: { $in: projectIds.map((id) => new Types.ObjectId(id)) } })
      .select({ name: 1 })
      .lean()
    : [];
  const projectNames = new Map(projects.map((project) => [project._id.toString(), project.name]));

  return transactions.map((transaction) => ({
    transactionId: transaction._id.toString(),
    merchant: transaction.merchant || '',
    description: transaction.description,
    amount: transaction.amount,
    occurredAt: transaction.occurredAt.toISOString(),
    category: transaction.category,
    project: transaction.projectId ? projectNames.get(transaction.projectId.toString()) : undefined,
    type: transaction.type,
  }));
}

function parseJsonObject(text: string): Record<string, unknown> | null {
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  try {
    const parsed = JSON.parse(cleaned);
    return parsed && typeof parsed === 'object' ? parsed as Record<string, unknown> : null;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(cleaned.slice(start, end + 1));
        return parsed && typeof parsed === 'object' ? parsed as Record<string, unknown> : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function normalizeReport(
  provider: 'openai' | 'anthropic',
  parsed: Record<string, unknown> | null,
  transactions: ScopedTransaction[]
): InsightReport {
  const merchantMap = new Map<string, InsightGroup>();
  for (const transaction of transactions) {
    const name = (transaction.merchant || transaction.description || 'Unknown').trim();
    const existing = merchantMap.get(name);
    if (existing) {
      existing.count += 1;
      existing.total += transaction.amount;
    } else {
      merchantMap.set(name, {
        name,
        category: transaction.category,
        count: 1,
        total: transaction.amount,
      });
    }
  }

  const groups = parsed?.groups && Array.isArray(parsed.groups)
    ? parsed.groups
      .filter((group): group is Record<string, unknown> => Boolean(group) && typeof group === 'object')
      .map((group) => ({
        name: String(group.name || 'Other'),
        category: typeof group.category === 'string' ? group.category : undefined,
        count: typeof group.count === 'number' ? group.count : 0,
        total: typeof group.total === 'number' ? group.total : 0,
      }))
    : [...merchantMap.values()].sort((a, b) => b.total - a.total);

  const largestExpenses = [...transactions]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)
    .map((transaction) => ({
      transactionId: transaction.transactionId,
      merchant: transaction.merchant,
      description: transaction.description,
      amount: transaction.amount,
      occurredAt: transaction.occurredAt,
      category: transaction.category,
      project: transaction.project,
    }));

  const totalExpense = transactions.reduce((sum, transaction) => sum + transaction.amount, 0);
  const summary = typeof parsed?.summary === 'string'
    ? parsed.summary
    : `Analyzed ${transactions.length} expense transactions totaling ${totalExpense} cents.`;
  const report = typeof parsed?.report === 'string'
    ? parsed.report
    : summary;

  return {
    report,
    summary,
    groups,
    largestExpenses,
    transactionCount: transactions.length,
    expenseCount: transactions.length,
    totalExpense,
    provider,
  };
}

async function callOpenAI(apiKey: string, prompt: string): Promise<Record<string, unknown> | null> {
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'You are a personal finance analyst. Return only valid JSON.',
        },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw createAppError('LLM_PROVIDER_ERROR', `OpenAI request failed (${response.status})`, 502, details);
  }

  const payload = await response.json() as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return parseJsonObject(payload.choices?.[0]?.message?.content || '');
}

async function callAnthropic(apiKey: string, prompt: string): Promise<Record<string, unknown> | null> {
  const model = process.env.ANTHROPIC_MODEL || 'claude-3-5-haiku-latest';
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1500,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw createAppError('LLM_PROVIDER_ERROR', `Anthropic request failed (${response.status})`, 502, details);
  }

  const payload = await response.json() as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const text = payload.content?.find((item) => item.type === 'text')?.text || '';
  return parseJsonObject(text);
}

export async function generateInsightReport(filters: InsightFilters = {}): Promise<InsightReport> {
  const providerValue = (process.env.LLM_PROVIDER || config.llmProvider || 'openai').toLowerCase();
  if (providerValue !== 'openai' && providerValue !== 'anthropic') {
    throw createAppError(
      'LLM_PROVIDER_INVALID',
      'LLM_PROVIDER must be "openai" or "anthropic"',
      500
    );
  }

  const provider = providerValue;
  const apiKey = process.env.LLM_API_KEY || config.llmApiKey
    || (provider === 'openai' ? process.env.OPENAI_API_KEY : process.env.ANTHROPIC_API_KEY);

  if (!apiKey) {
    const providerKey = provider === 'openai' ? 'OPENAI_API_KEY' : 'ANTHROPIC_API_KEY';
    throw createAppError(
      'LLM_NOT_CONFIGURED',
      `No ${provider} API key configured. Set LLM_API_KEY or ${providerKey}.`,
      503
    );
  }

  const transactions = await loadScopedTransactions(filters);
  if (transactions.length === 0) {
    return normalizeReport(provider, null, []);
  }

  const prompt = [
    'Analyze this scoped personal-ledger expense data.',
    'Return a JSON object with exactly these fields:',
    '- "summary": a concise 2-4 sentence executive summary',
    '- "report": a useful markdown report with key observations',
    '- "groups": an array of grouped similar merchants or recurring categories',
    'Each group must contain "name", "category" (if relevant), "count", and "total" (integer cents).',
    'Highlight recurring patterns and spending concentration. Do not invent transactions.',
    '',
    JSON.stringify(transactions),
  ].join('\n');

  try {
    const parsed = provider === 'openai'
      ? await callOpenAI(apiKey, prompt)
      : await callAnthropic(apiKey, prompt);
    return normalizeReport(provider, parsed, transactions);
  } catch (error) {
    if (error instanceof Error && 'statusCode' in error) throw error;
    logger.error('Failed to generate insight report', error);
    throw createAppError('LLM_REQUEST_FAILED', 'The LLM provider request failed', 502, error);
  }
}

export async function generateInsightsReport(filters: InsightFilters = {}): Promise<InsightReport> {
  return generateInsightReport(filters);
}