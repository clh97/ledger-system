jest.mock('../src/models/account', () => ({
  Account: Object.assign(jest.fn(), {
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
  }),
}));
jest.mock('../src/models/transaction.model', () => ({
  Transaction: {
    aggregate: jest.fn(),
    countDocuments: jest.fn(),
  },
}));

import { Account } from '../src/models/account';
import { Transaction } from '../src/models/transaction.model';
import { AppError } from '../src/middleware/errorHandler';
import {
  getAccount,
  getAccountBalance,
  updateAccount,
  deleteAccount,
  createAccount,
} from '../src/services/accountService';

const accountId = '507f1f77bcf86cd799439011';
const openingBalance = 100_000;

describe('accountService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns a point-in-time balance using the opening balance plus signed transaction types', async () => {
    (Account.findById as jest.Mock).mockReturnValue({
      lean: jest.fn().mockResolvedValue({ openingBalance }),
    });
    (Transaction.aggregate as jest.Mock).mockResolvedValue([
      { totalIncome: 25_000, totalExpense: 7_500 },
    ]);

    const asOf = new Date('2026-01-31T12:00:00.000Z');
    await expect(getAccountBalance(accountId, asOf)).resolves.toEqual({
      accountId,
      balance: 117_500,
      asOf,
    });

    expect(Transaction.aggregate).toHaveBeenCalledWith([
      {
        $match: {
          accountId: expect.anything(),
          occurredAt: { $lte: asOf },
        },
      },
      expect.anything(),
    ]);
  });

  it('does not subtract transactions after the requested timestamp', async () => {
    (Account.findById as jest.Mock).mockReturnValue({
      lean: jest.fn().mockResolvedValue({ openingBalance }),
    });
    (Transaction.aggregate as jest.Mock).mockResolvedValue([
      { totalIncome: 10_000, totalExpense: 4_000 },
    ]);

    const asOf = new Date('2026-01-15T00:00:00.000Z');
    const result = await getAccountBalance(accountId, asOf);

    expect(result.balance).toBe(106_000);
  });

  it('rejects an invalid account id', async () => {
    await expect(getAccount('not-an-object-id')).rejects.toMatchObject({
      code: 'INVALID_ID',
      statusCode: 400,
    } satisfies Partial<AppError>);
  });

  it('returns not found for a missing account', async () => {
    (Account.findById as jest.Mock).mockReturnValue({
      lean: jest.fn().mockResolvedValue(null),
    });

    await expect(getAccount(accountId)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
    } satisfies Partial<AppError>);
  });

  it('creates an account with integer-cent balances and initializes the cache', async () => {
    const saved = {
      _id: accountId,
      save: jest.fn().mockResolvedValue(undefined),
      toObject: jest.fn(),
    };
    saved.toObject.mockReturnValue({
      _id: accountId,
      openingBalance: 12_345,
      currentBalance: 12_345,
    });
    (Account as unknown as jest.Mock).mockImplementation((input) => {
      expect(input.openingBalance).toBe(12_345);
      expect(input.currentBalance).toBe(12_345);
      expect(input.openingBalance).not.toBe(123.45);
      return saved;
    });

    await expect(createAccount({
      name: 'Checking',
      type: 'checking',
      currency: 'USD',
      openingBalance: 12_345,
    })).resolves.toMatchObject({
      openingBalance: 12_345,
      currentBalance: 12_345,
    });
    expect(saved.save).toHaveBeenCalledTimes(1);
  });

  it('prevents deletion when linked transactions exist', async () => {
    (Transaction.countDocuments as jest.Mock).mockResolvedValue(2);

    await expect(deleteAccount(accountId)).rejects.toMatchObject({
      code: 'ACCOUNT_HAS_TRANSACTIONS',
      statusCode: 409,
    } satisfies Partial<AppError>);
  });

  it('allows active-account updates and reports database failures', async () => {
    (Account.findByIdAndUpdate as jest.Mock).mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: accountId,
        name: 'Updated',
      }),
    });
    await expect(updateAccount(accountId, { name: 'Updated' })).resolves.toHaveProperty('name', 'Updated');

    const databaseError = new Error('Mongo unavailable');
    (Account.findByIdAndUpdate as jest.Mock).mockReturnValue({
      lean: jest.fn().mockRejectedValue(databaseError),
    });
    await expect(updateAccount(accountId, { name: 'Failure' })).rejects.toBe(databaseError);
  });
});
