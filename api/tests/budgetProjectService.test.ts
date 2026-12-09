jest.mock('../src/models/budget.model', () => ({
  Budget: Object.assign(jest.fn(), {
    find: jest.fn(),
    findOne: jest.fn(),
  }),
}));
jest.mock('../src/models/scheduledItem.model', () => ({
  ScheduledItem: Object.assign(jest.fn(), {
    find: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn(),
  }),
}));
jest.mock('../src/models/account', () => ({
  Account: { findById: jest.fn() },
}));
jest.mock('../src/models/project.model', () => ({
  Project: {
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
  },
}));
jest.mock('../src/models/transaction.model', () => ({
  Transaction: Object.assign(jest.fn(), {
    find: jest.fn(),
    aggregate: jest.fn(),
    countDocuments: jest.fn(),
  }),
}));

import { Budget } from '../src/models/budget.model';
import { ScheduledItem } from '../src/models/scheduledItem.model';
import { Account } from '../src/models/account';
import { Project } from '../src/models/project.model';
import { Transaction } from '../src/models/transaction.model';
import {
  createBudget,
  getMonthlyCategories,
  projectBalance,
  calculateNextOccurrence,
} from '../src/services/budgetService';
import {
  getProject,
  updateProjectMetrics,
} from '../src/services/projectService';

const accountId = '507f1f77bcf86cd799439011';
const projectId = '507f1f77bcf86cd799439012';

describe('budget and scheduled-item service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('rejects duplicate monthly category budgets', async () => {
    (Budget.findOne as jest.Mock).mockResolvedValue({ _id: 'existing' });
    await expect(createBudget({
      month: '2026-01',
      category: 'groceries',
      limit: 50_000,
    })).rejects.toMatchObject({ code: 'DUPLICATE_ENTRY', statusCode: 409 });
  });

  it('projects recurring income and expenses on their exact dates in integer cents', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-01-10T12:00:00Z'));
    (Account.findById as jest.Mock).mockResolvedValue({ currentBalance: 100_000 });
    (ScheduledItem.find as jest.Mock).mockReturnValue({
      lean: jest.fn().mockResolvedValue([
        {
          description: 'Salary',
          amount: 25_000,
          type: 'income',
          startDate: new Date('2026-01-10T00:00:00Z'),
          recurrence: 'weekly',
        },
        {
          description: 'Rent',
          amount: 40_000,
          type: 'bill',
          startDate: new Date('2026-01-15T00:00:00Z'),
          recurrence: 'once',
        },
      ]),
    });

    const projection = await projectBalance(accountId, 10);

    expect(projection).toEqual(expect.arrayContaining([
      expect.objectContaining({
        date: new Date('2026-01-10T00:00:00Z'),
        projectedBalance: 125_000,
      }),
      expect.objectContaining({
        date: new Date('2026-01-15T00:00:00Z'),
        projectedBalance: 85_000,
      }),
    ]));
  });

  it('calculates next weekly and monthly occurrences', () => {
    expect(calculateNextOccurrence(
      new Date('2026-01-10T00:00:00Z'),
      'weekly'
    ).toISOString()).toBe('2026-01-17T00:00:00.000Z');
    expect(calculateNextOccurrence(
      new Date('2026-01-10T00:00:00Z'),
      'monthly'
    ).toISOString()).toBe('2026-02-10T00:00:00.000Z');
  });

  it('rejects invalid months and invalid projection ranges', async () => {
    await expect(getMonthlyCategories('2026-13')).rejects.toMatchObject({
      code: 'INVALID_MONTH',
      statusCode: 400,
    });
    await expect(projectBalance(accountId, 366)).rejects.toMatchObject({
      code: 'INVALID_RANGE',
      statusCode: 400,
    });
  });

  it('aggregates monthly category totals in cents and net', async () => {
    (Transaction.aggregate as jest.Mock).mockResolvedValue([
      { category: 'groceries', income: 0, expense: 12_345, net: -12_345 },
      { category: 'salary', income: 300_000, expense: 0, net: 300_000 },
    ]);

    await expect(getMonthlyCategories('2026-01')).resolves.toEqual([
      { category: 'groceries', income: 0, expense: 12_345, net: -12_345 },
      { category: 'salary', income: 300_000, expense: 0, net: 300_000 },
    ]);
  });
});

describe('projectService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('includes only linked transactions in project category totals', async () => {
    (Project.findById as jest.Mock).mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: projectId,
        name: 'Renovation',
      }),
    });
    const linked = [
      { category: 'groceries', type: 'expense', amount: 7_500, occurredAt: new Date() },
      { category: 'groceries', type: 'income', amount: 2_000, occurredAt: new Date() },
      { category: 'other', type: 'expense', amount: 1_000, occurredAt: new Date() },
    ];
    (Transaction.find as jest.Mock).mockReturnValue({
      lean: jest.fn().mockReturnValue({
        sort: jest.fn().mockResolvedValue(linked),
      }),
    });

    const result = await getProject(projectId);

    expect(result.categoryBreakdown).toEqual([
      { category: 'groceries', amount: 7_500, count: 2 },
      { category: 'other', amount: 1_000, count: 1 },
    ]);
  });

  it('updates project spend from expense transactions only', async () => {
    (Transaction.find as jest.Mock).mockResolvedValue([
      { type: 'expense', amount: 12_500 },
      { type: 'expense', amount: 3_000 },
      { type: 'income', amount: 50_000 },
    ]);
    (Project.findByIdAndUpdate as jest.Mock).mockResolvedValue({ _id: projectId });

    await updateProjectMetrics(projectId);

    expect(Project.findByIdAndUpdate).toHaveBeenCalledWith(projectId, {
      currentSpend: 15_500,
      transactionCount: 3,
    });
  });

  it('preserves integer cents and excludes income from project spend', async () => {
    (Transaction.find as jest.Mock).mockResolvedValue([
      { type: 'income', amount: 99_999 },
      { type: 'expense', amount: 12_345 },
    ]);
    (Project.findByIdAndUpdate as jest.Mock).mockResolvedValue({ _id: projectId });

    await updateProjectMetrics(projectId);
    expect(Project.findByIdAndUpdate).toHaveBeenCalledWith(projectId, {
      currentSpend: 12_345,
      transactionCount: 2,
    });
  });
});
