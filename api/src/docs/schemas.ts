import { z } from 'zod';
import { AccountCreateSchema } from '../models/account';
import { BudgetCreateSchema } from '../models/budget.model';
import { ProjectCreateSchema } from '../models/project.model';
import {
  SCHEDULED_ITEM_TYPES,
  ScheduledItemCreateSchema,
} from '../models/scheduledItem.model';
import {
  TRANSACTION_CATEGORIES,
  TransactionCreateSchema,
} from '../models/transaction.model';

export const ObjectIdSchema = z.string().regex(/^[0-9a-f]{24}$/i);
export const DateTimeSchema = z.string().datetime();

const DocumentFieldsSchema = {
  _id: ObjectIdSchema,
  createdAt: DateTimeSchema,
  updatedAt: DateTimeSchema,
  __v: z.number().int().optional(),
};

export const AccountSchema = AccountCreateSchema.extend({
  ...DocumentFieldsSchema,
  currentBalance: z.number().int(),
  isActive: z.boolean(),
});

export const TransactionSchema = TransactionCreateSchema.extend({
  ...DocumentFieldsSchema,
  occurredAt: DateTimeSchema,
});

export const BudgetSchema = BudgetCreateSchema.extend(DocumentFieldsSchema);

export const ScheduledItemSchema = ScheduledItemCreateSchema.extend({
  ...DocumentFieldsSchema,
  startDate: DateTimeSchema,
  endDate: DateTimeSchema.optional(),
  nextOccurrence: DateTimeSchema,
});

export const ProjectSchema = ProjectCreateSchema.extend({
  ...DocumentFieldsSchema,
  currentSpend: z.number().int(),
  status: z.enum(['active', 'completed', 'paused', 'archived']),
  startDate: DateTimeSchema,
  endDate: DateTimeSchema.optional(),
  transactionCount: z.number().int().nonnegative().optional(),
});

export const ProjectDetailsSchema = ProjectSchema.extend({
  categoryBreakdown: z.array(
    z.object({
      category: z.enum(TRANSACTION_CATEGORIES),
      amount: z.number().int().nonnegative(),
      count: z.number().int().nonnegative(),
    })
  ),
  linkedTransactions: z.array(TransactionSchema),
});

export const BalanceSchema = z.object({
  accountId: ObjectIdSchema,
  balance: z.number().int(),
  asOf: DateTimeSchema,
});

export const ProjectionItemSchema = z.object({
  description: z.string(),
  amount: z.number().int().positive(),
  type: z.enum(SCHEDULED_ITEM_TYPES),
});

export const ProjectionEntrySchema = z.object({
  date: DateTimeSchema,
  projectedBalance: z.number().int(),
  items: z.array(ProjectionItemSchema),
});

export const MonthlyCategorySchema = z.object({
  category: z.enum(TRANSACTION_CATEGORIES),
  income: z.number().int().nonnegative(),
  expense: z.number().int().nonnegative(),
  net: z.number().int(),
});

export const InsightGroupSchema = z.object({
  name: z.string(),
  category: z.string().optional(),
  count: z.number().int().nonnegative(),
  total: z.number().int(),
});

export const LargestExpenseSchema = z.object({
  transactionId: ObjectIdSchema,
  merchant: z.string(),
  description: z.string(),
  amount: z.number().int().positive(),
  occurredAt: DateTimeSchema,
  category: z.string(),
  project: z.string().optional(),
});

export const InsightReportSchema = z.object({
  report: z.string(),
  summary: z.string(),
  groups: z.array(InsightGroupSchema),
  largestExpenses: z.array(LargestExpenseSchema),
  transactionCount: z.number().int().nonnegative(),
  expenseCount: z.number().int().nonnegative(),
  totalExpense: z.number().int().nonnegative(),
  provider: z.enum(['openai', 'anthropic']),
});

export const ErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    timestamp: DateTimeSchema,
    details: z.unknown().optional(),
  }),
});

export function dataResponse<T extends z.ZodType>(schema: T) {
  return z.object({ data: schema });
}

export function listResponse<T extends z.ZodType>(schema: T) {
  return dataResponse(z.array(schema));
}
