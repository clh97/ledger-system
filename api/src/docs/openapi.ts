import './zod';
import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
  type ResponseConfig,
} from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import { AccountCreateSchema, AccountUpdateSchema } from '../models/account';
import { BudgetCreateSchema } from '../models/budget.model';
import { ProjectCreateSchema, ProjectUpdateSchema } from '../models/project.model';
import {
  ScheduledItemCreateSchema,
  ScheduledItemUpdateSchema,
} from '../models/scheduledItem.model';
import {
  TransactionCreateSchema,
  TransactionUpdateSchema,
} from '../models/transaction.model';
import {
  BalanceQuerySchema,
  GetAccountParamsSchema,
} from '../routes/accounts';
import {
  GetScheduledItemParamsSchema,
  ListBudgetsQuerySchema,
  ListScheduledItemsQuerySchema,
  MonthlyReportQuerySchema,
  ProjectionQuerySchema,
} from '../routes/budgets';
import { InsightReportBodySchema } from '../routes/insights';
import { GetProjectParamsSchema } from '../routes/projects';
import {
  GetTransactionParamsSchema,
  ListTransactionsQuerySchema,
} from '../routes/transactions';
import {
  AccountSchema,
  BalanceSchema,
  BudgetSchema,
  ErrorSchema,
  InsightReportSchema,
  MonthlyCategorySchema,
  ProjectDetailsSchema,
  ProjectSchema,
  ProjectionEntrySchema,
  ScheduledItemSchema,
  TransactionSchema,
  dataResponse,
  listResponse,
} from './schemas';

export const registry = new OpenAPIRegistry();

const account = registry.register('Account', AccountSchema);
const transaction = registry.register('Transaction', TransactionSchema);
const budget = registry.register('Budget', BudgetSchema);
const scheduledItem = registry.register('ScheduledItem', ScheduledItemSchema);
const project = registry.register('Project', ProjectSchema);
const projectDetails = registry.register('ProjectDetails', ProjectDetailsSchema);
const error = registry.register('ApiError', ErrorSchema);

const accountCreate = registry.register('AccountCreate', AccountCreateSchema);
const accountUpdate = registry.register('AccountUpdate', AccountUpdateSchema);
const transactionCreate = registry.register('TransactionCreate', TransactionCreateSchema);
const transactionUpdate = registry.register('TransactionUpdate', TransactionUpdateSchema);
const budgetCreate = registry.register('BudgetCreate', BudgetCreateSchema);
const scheduledItemCreate = registry.register(
  'ScheduledItemCreate',
  ScheduledItemCreateSchema
);
const scheduledItemUpdate = registry.register(
  'ScheduledItemUpdate',
  ScheduledItemUpdateSchema
);
const projectCreate = registry.register('ProjectCreate', ProjectCreateSchema);
const projectUpdate = registry.register('ProjectUpdate', ProjectUpdateSchema);

function jsonResponse(description: string, schema: z.ZodType): ResponseConfig {
  return {
    description,
    content: {
      'application/json': {
        schema,
      },
    },
  };
}

function errorResponse(description: string): ResponseConfig {
  return jsonResponse(description, error);
}

const badRequest = errorResponse('The request parameters or body are invalid.');
const notFound = errorResponse('The requested resource was not found.');
const conflict = errorResponse('The operation conflicts with existing data.');
const internalError = errorResponse('An unexpected server error occurred.');
const serviceUnavailable = errorResponse('The requested external service is unavailable.');
const badGateway = errorResponse('The external provider request failed.');
const noContent: ResponseConfig = { description: 'The resource was deleted successfully.' };

registry.registerPath({
  method: 'get',
  path: '/health',
  tags: ['System'],
  summary: 'Check API health',
  responses: {
    200: jsonResponse(
      'The API is running.',
      z.object({ status: z.literal('ok'), timestamp: z.string().datetime() })
    ),
  },
});

registry.registerPath({
  method: 'get',
  path: '/accounts',
  tags: ['Accounts'],
  summary: 'List active accounts',
  responses: {
    200: jsonResponse('Active accounts.', listResponse(account)),
    500: internalError,
  },
});

registry.registerPath({
  method: 'post',
  path: '/accounts',
  tags: ['Accounts'],
  summary: 'Create an account',
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: accountCreate } },
    },
  },
  responses: {
    201: jsonResponse('The account was created.', dataResponse(account)),
    400: badRequest,
    500: internalError,
  },
});

registry.registerPath({
  method: 'get',
  path: '/accounts/{id}',
  tags: ['Accounts'],
  summary: 'Get an account',
  request: { params: GetAccountParamsSchema },
  responses: {
    200: jsonResponse('The requested account.', dataResponse(account)),
    400: badRequest,
    404: notFound,
    500: internalError,
  },
});

registry.registerPath({
  method: 'get',
  path: '/accounts/{id}/balance',
  tags: ['Accounts'],
  summary: 'Get an account balance at a point in time',
  request: {
    params: GetAccountParamsSchema,
    query: BalanceQuerySchema,
  },
  responses: {
    200: jsonResponse('The calculated account balance.', dataResponse(BalanceSchema)),
    400: badRequest,
    404: notFound,
    500: internalError,
  },
});

registry.registerPath({
  method: 'patch',
  path: '/accounts/{id}',
  tags: ['Accounts'],
  summary: 'Update an account',
  request: {
    params: GetAccountParamsSchema,
    body: {
      required: true,
      content: { 'application/json': { schema: accountUpdate } },
    },
  },
  responses: {
    200: jsonResponse('The account was updated.', dataResponse(account)),
    400: badRequest,
    404: notFound,
    500: internalError,
  },
});

registry.registerPath({
  method: 'delete',
  path: '/accounts/{id}',
  tags: ['Accounts'],
  summary: 'Delete an account',
  request: { params: GetAccountParamsSchema },
  responses: {
    204: noContent,
    400: badRequest,
    404: notFound,
    409: conflict,
    500: internalError,
  },
});

registry.registerPath({
  method: 'get',
  path: '/transactions',
  tags: ['Transactions'],
  summary: 'List transactions',
  request: { query: ListTransactionsQuerySchema },
  responses: {
    200: jsonResponse(
      'A paginated transaction list.',
      z.object({
        data: z.array(transaction),
        pagination: z.object({
          total: z.number().int().nonnegative(),
          page: z.number().int().positive(),
          limit: z.number().int().positive(),
        }),
      })
    ),
    400: badRequest,
    500: internalError,
  },
});

registry.registerPath({
  method: 'post',
  path: '/transactions',
  tags: ['Transactions'],
  summary: 'Create a transaction',
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: transactionCreate } },
    },
  },
  responses: {
    201: jsonResponse('The transaction was created.', dataResponse(transaction)),
    400: badRequest,
    404: notFound,
    500: internalError,
  },
});

for (const [method, summary] of [
  ['get', 'Get a transaction'],
  ['patch', 'Update a transaction'],
] as const) {
  registry.registerPath({
    method,
    path: '/transactions/{id}',
    tags: ['Transactions'],
    summary,
    request: {
      params: GetTransactionParamsSchema,
      ...(method === 'patch'
        ? {
            body: {
              required: true,
              content: { 'application/json': { schema: transactionUpdate } },
            },
          }
        : {}),
    },
    responses: {
      200: jsonResponse(
        method === 'patch' ? 'The transaction was updated.' : 'The requested transaction.',
        dataResponse(transaction)
      ),
      400: badRequest,
      404: notFound,
      500: internalError,
    },
  });
}

registry.registerPath({
  method: 'delete',
  path: '/transactions/{id}',
  tags: ['Transactions'],
  summary: 'Delete a transaction',
  request: { params: GetTransactionParamsSchema },
  responses: {
    204: noContent,
    400: badRequest,
    404: notFound,
    500: internalError,
  },
});

registry.registerPath({
  method: 'get',
  path: '/budgets',
  tags: ['Budgets'],
  summary: 'List budgets',
  request: { query: ListBudgetsQuerySchema },
  responses: {
    200: jsonResponse('Matching budgets.', listResponse(budget)),
    400: badRequest,
    500: internalError,
  },
});

registry.registerPath({
  method: 'post',
  path: '/budgets',
  tags: ['Budgets'],
  summary: 'Create a budget',
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: budgetCreate } },
    },
  },
  responses: {
    201: jsonResponse('The budget was created.', dataResponse(budget)),
    400: badRequest,
    409: conflict,
    500: internalError,
  },
});

registry.registerPath({
  method: 'get',
  path: '/budgets/projection',
  tags: ['Budgets'],
  summary: 'Project future account balances',
  request: { query: ProjectionQuerySchema },
  responses: {
    200: jsonResponse(
      'Balance changes caused by scheduled items.',
      z.object({
        data: z.array(ProjectionEntrySchema),
        summary: z.object({
          accountId: z.string(),
          daysProjected: z.number().int(),
          changesCount: z.number().int(),
        }),
      })
    ),
    400: badRequest,
    404: notFound,
    500: internalError,
  },
});

registry.registerPath({
  method: 'get',
  path: '/budgets/scheduled-items',
  tags: ['Scheduled items'],
  summary: 'List scheduled items',
  request: { query: ListScheduledItemsQuerySchema },
  responses: {
    200: jsonResponse('Matching scheduled items.', listResponse(scheduledItem)),
    400: badRequest,
    500: internalError,
  },
});

registry.registerPath({
  method: 'post',
  path: '/budgets/scheduled-items',
  tags: ['Scheduled items'],
  summary: 'Create a scheduled item',
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: scheduledItemCreate } },
    },
  },
  responses: {
    201: jsonResponse('The scheduled item was created.', dataResponse(scheduledItem)),
    400: badRequest,
    404: notFound,
    500: internalError,
  },
});

for (const [method, summary] of [
  ['get', 'Get a scheduled item'],
  ['patch', 'Update a scheduled item'],
] as const) {
  registry.registerPath({
    method,
    path: '/budgets/scheduled-items/{id}',
    tags: ['Scheduled items'],
    summary,
    request: {
      params: GetScheduledItemParamsSchema,
      ...(method === 'patch'
        ? {
            body: {
              required: true,
              content: { 'application/json': { schema: scheduledItemUpdate } },
            },
          }
        : {}),
    },
    responses: {
      200: jsonResponse(
        method === 'patch'
          ? 'The scheduled item was updated.'
          : 'The requested scheduled item.',
        dataResponse(scheduledItem)
      ),
      400: badRequest,
      404: notFound,
      500: internalError,
    },
  });
}

registry.registerPath({
  method: 'delete',
  path: '/budgets/scheduled-items/{id}',
  tags: ['Scheduled items'],
  summary: 'Delete a scheduled item',
  request: { params: GetScheduledItemParamsSchema },
  responses: {
    204: noContent,
    400: badRequest,
    404: notFound,
    500: internalError,
  },
});

registry.registerPath({
  method: 'get',
  path: '/budgets/reports/monthly-categories',
  tags: ['Reports'],
  summary: 'Report monthly totals by category',
  request: { query: MonthlyReportQuerySchema },
  responses: {
    200: jsonResponse(
      'Monthly category totals.',
      z.object({
        data: z.array(MonthlyCategorySchema),
        summary: z.object({
          month: z.string(),
          categories: z.number().int().nonnegative(),
          totalIncome: z.number().int().nonnegative(),
          totalExpense: z.number().int().nonnegative(),
        }),
      })
    ),
    400: badRequest,
    500: internalError,
  },
});

registry.registerPath({
  method: 'get',
  path: '/projects',
  tags: ['Projects'],
  summary: 'List projects',
  responses: {
    200: jsonResponse('Projects with current spend metrics.', listResponse(project)),
    500: internalError,
  },
});

registry.registerPath({
  method: 'post',
  path: '/projects',
  tags: ['Projects'],
  summary: 'Create a project',
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: projectCreate } },
    },
  },
  responses: {
    201: jsonResponse('The project was created.', dataResponse(project)),
    400: badRequest,
    500: internalError,
  },
});

registry.registerPath({
  method: 'get',
  path: '/projects/{id}',
  tags: ['Projects'],
  summary: 'Get project details',
  request: { params: GetProjectParamsSchema },
  responses: {
    200: jsonResponse('The project and linked transaction details.', dataResponse(projectDetails)),
    400: badRequest,
    404: notFound,
    500: internalError,
  },
});

registry.registerPath({
  method: 'patch',
  path: '/projects/{id}',
  tags: ['Projects'],
  summary: 'Update a project',
  request: {
    params: GetProjectParamsSchema,
    body: {
      required: true,
      content: { 'application/json': { schema: projectUpdate } },
    },
  },
  responses: {
    200: jsonResponse('The project was updated.', dataResponse(project)),
    400: badRequest,
    404: notFound,
    500: internalError,
  },
});

registry.registerPath({
  method: 'delete',
  path: '/projects/{id}',
  tags: ['Projects'],
  summary: 'Delete a project',
  request: { params: GetProjectParamsSchema },
  responses: {
    204: noContent,
    400: badRequest,
    404: notFound,
    409: conflict,
    500: internalError,
  },
});

registry.registerPath({
  method: 'post',
  path: '/insights/report',
  tags: ['Insights'],
  summary: 'Generate a transaction insight report',
  request: {
    body: {
      required: true,
      content: { 'application/json': { schema: InsightReportBodySchema } },
    },
  },
  responses: {
    200: jsonResponse('The generated insight report.', InsightReportSchema),
    400: badRequest,
    500: internalError,
    502: badGateway,
    503: serviceUnavailable,
  },
});

export const openApiDocument = new OpenApiGeneratorV3(registry.definitions).generateDocument({
  openapi: '3.0.3',
  info: {
    title: 'Ledger Estateably API',
    version: '1.0.0',
    description:
      'Personal finance API for accounts, transactions, budgets, projects, and insights.',
  },
  servers: [{ url: '/', description: 'Current API server' }],
  tags: [
    { name: 'System' },
    { name: 'Accounts' },
    { name: 'Transactions' },
    { name: 'Budgets' },
    { name: 'Scheduled items' },
    { name: 'Reports' },
    { name: 'Projects' },
    { name: 'Insights' },
  ],
});
