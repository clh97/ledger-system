jest.mock('../src/models/transaction.model', () => ({
  ...jest.requireActual('../src/models/transaction.model'),
  Transaction: Object.assign(jest.fn(), {
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn(),
    countDocuments: jest.fn(),
  }),
}));
jest.mock('../src/models/account', () => ({
  ...jest.requireActual('../src/models/account'),
  Account: { findById: jest.fn() },
}));
jest.mock('../src/models/project.model', () => ({
  Project: { findById: jest.fn() },
}));
jest.mock('../src/services/accountService', () => ({
  updateCurrentBalance: jest.fn(),
}));
jest.mock('../src/services/projectService', () => ({
  updateProjectMetrics: jest.fn(),
}));

import { Account } from '../src/models/account';
import { Project } from '../src/models/project.model';
import { Transaction } from '../src/models/transaction.model';
import { updateCurrentBalance } from '../src/services/accountService';
import { updateProjectMetrics } from '../src/services/projectService';
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from '../src/services/transactionService';
import { AccountCreateSchema } from '../src/models/account';
import { TransactionCreateSchema } from '../src/models/transaction.model';

const accountId = '507f1f77bcf86cd799439011';
const projectId = '507f1f77bcf86cd799439012';
const transactionId = '507f1f77bcf86cd799439013';

describe('transactionService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('lists transactions newest first and returns pagination total', async () => {
    const lean = jest.fn().mockResolvedValue([{ _id: transactionId }]);
    const limit = jest.fn().mockReturnValue({ lean });
    const skip = jest.fn().mockReturnValue({ limit });
    const sort = jest.fn().mockReturnValue({ skip });
    (Transaction.find as jest.Mock).mockReturnValue({ sort });
    (Transaction.countDocuments as jest.Mock).mockResolvedValue(1);

    await expect(listTransactions({ accountId }, { page: 1, limit: 50 }))
      .resolves.toEqual({ transactions: [{ _id: transactionId }], total: 1 });
    expect(sort).toHaveBeenCalledWith({ occurredAt: -1 });
  });

  it('creates an expense as positive cents and refreshes account and project caches', async () => {
    (Account.findById as jest.Mock).mockResolvedValue({ _id: accountId });
    (Project.findById as jest.Mock).mockResolvedValue({ _id: projectId });
    const transaction = {
      _id: transactionId,
      save: jest.fn().mockResolvedValue(undefined),
      toObject: jest.fn().mockReturnValue({
        _id: transactionId,
        amount: 8_750,
        type: 'expense',
      }),
    };
    (Transaction as unknown as jest.Mock).mockImplementation((input) => {
      expect(input.amount).toBe(8_750);
      expect(Number.isSafeInteger(input.amount)).toBe(true);
      return transaction;
    });

    await expect(createTransaction({
      accountId,
      projectId,
      amount: 8_750,
      type: 'expense',
      category: 'groceries',
      occurredAt: new Date('2026-01-10T10:00:00.000Z'),
      description: 'Weekly groceries',
    })).resolves.toMatchObject({ amount: 8_750, type: 'expense' });
    expect(updateCurrentBalance).toHaveBeenCalledWith(accountId);
    expect(updateProjectMetrics).toHaveBeenCalledWith(projectId);
  });

  it('rejects missing accounts and missing projects', async () => {
    (Account.findById as jest.Mock).mockResolvedValue(null);
    await expect(createTransaction({
      accountId,
      amount: 100,
      type: 'expense',
      category: 'other',
      occurredAt: new Date('2026-01-10T10:00:00.000Z'),
      description: 'Missing account',
    })).rejects.toMatchObject({ code: 'NOT_FOUND', statusCode: 404 });

    (Account.findById as jest.Mock).mockResolvedValue({ _id: accountId });
    (Project.findById as jest.Mock).mockResolvedValue(null);
    await expect(createTransaction({
      accountId,
      projectId,
      amount: 100,
      type: 'expense',
      category: 'other',
      occurredAt: new Date('2026-01-10T10:00:00.000Z'),
      description: 'Missing project',
    })).rejects.toMatchObject({ code: 'NOT_FOUND', statusCode: 404 });
  });

  it('updates and deletes transactions while refreshing the original account and project', async () => {
    const original = {
      accountId: { toString: () => accountId },
      projectId: { toString: () => projectId },
    };
    (Transaction.findById as jest.Mock).mockResolvedValue(original);
    (Transaction.findByIdAndUpdate as jest.Mock).mockReturnValue({
      lean: jest.fn().mockResolvedValue({ _id: transactionId, amount: 9_000 }),
    });

    await expect(updateTransaction(transactionId, { amount: 9_000 }))
      .resolves.toMatchObject({ amount: 9_000 });
    expect(updateCurrentBalance).toHaveBeenCalledWith(accountId);
    expect(updateProjectMetrics).toHaveBeenCalledWith(projectId);

    (Transaction.findByIdAndDelete as jest.Mock).mockResolvedValue(original);
    await deleteTransaction(transactionId);
    expect(updateCurrentBalance).toHaveBeenCalledWith(accountId);
    expect(updateProjectMetrics).toHaveBeenCalledWith(projectId);
  });

  it('rejects duplicate database save errors through the original database error', async () => {
    (Account.findById as jest.Mock).mockResolvedValue({ _id: accountId });
    const duplicate = Object.assign(new Error('duplicate'), {
      name: 'MongoServerError',
      code: 11000,
      keyPattern: { description: 1 },
    });
    (Transaction as unknown as jest.Mock).mockImplementation(() => ({
      save: jest.fn().mockRejectedValue(duplicate),
    }));

    await expect(createTransaction({
      accountId,
      amount: 100,
      type: 'expense',
      category: 'other',
      occurredAt: new Date('2026-01-10T10:00:00.000Z'),
      description: 'Duplicate',
    })).rejects.toBe(duplicate);
  });

  it('validates invalid currencies, invalid dates, and invalid amounts at the API boundary', () => {
    expect(AccountCreateSchema.safeParse({
      name: 'Checking',
      type: 'checking',
      currency: 'JPY',
      openingBalance: 100,
    }).success).toBe(false);

    expect(TransactionCreateSchema.safeParse({
      accountId,
      amount: 0,
      type: 'expense',
      category: 'groceries',
      occurredAt: 'not-a-date',
      description: 'Invalid',
    }).success).toBe(false);

    expect(TransactionCreateSchema.safeParse({
      accountId,
      amount: 10.5,
      type: 'expense',
      category: 'groceries',
      occurredAt: '2026-01-10T10:00:00.000Z',
      description: 'Fractional cents',
    }).success).toBe(false);
  });
});
