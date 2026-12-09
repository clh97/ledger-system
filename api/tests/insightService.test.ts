jest.mock('../src/models/transaction.model', () => ({
  Transaction: { find: jest.fn() },
}));
jest.mock('../src/models/project.model', () => ({
  Project: { find: jest.fn() },
}));

import { Transaction } from '../src/models/transaction.model';
import { Project } from '../src/models/project.model';
import { generateInsightReport } from '../src/services/insightService';

const originalEnv = { ...process.env };

describe('insightService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.LLM_PROVIDER = 'openai';
    process.env.LLM_API_KEY = 'test-key';
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('summarizes expense transactions and largest expenses using integer cents', async () => {
    const transactions = [
      {
        _id: { toString: () => '507f1f77bcf86cd799439021' },
        merchant: 'Market',
        description: 'Groceries',
        amount: 12_345,
        occurredAt: new Date('2026-01-10T10:00:00Z'),
        category: 'groceries',
        type: 'expense',
      },
      {
        _id: { toString: () => '507f1f77bcf86cd799439022' },
        merchant: 'Rail',
        description: 'Train',
        amount: 8_500,
        occurredAt: new Date('2026-01-11T10:00:00Z'),
        category: 'transportation',
        type: 'expense',
      },
    ];
    const limit = jest.fn().mockReturnValue({
      lean: jest.fn().mockResolvedValue(transactions),
    });
    const sort = jest.fn().mockReturnValue({ limit });
    (Transaction.find as jest.Mock).mockReturnValue({ sort });
    (Project.find as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([]),
      }),
    });
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        choices: [{
          message: {
            content: JSON.stringify({
              summary: 'Groceries are the largest expense.',
              report: '## Report',
              groups: [{ name: 'Market', category: 'groceries', count: 1, total: 12345 }],
            }),
          },
        }],
      }),
    }) as jest.Mock;

    const report = await generateInsightReport({});

    expect(report.totalExpense).toBe(20_845);
    expect(report.largestExpenses[0]).toMatchObject({
      merchant: 'Market',
      amount: 12_345,
    });
    expect(report.groups[0]).toMatchObject({ name: 'Market', total: 12_345 });
  });

  it('does not call the provider when no scoped expense transactions exist', async () => {
    const limit = jest.fn().mockReturnValue({
      lean: jest.fn().mockResolvedValue([]),
    });
    (Transaction.find as jest.Mock).mockReturnValue({
      sort: jest.fn().mockReturnValue({ limit }),
    });
    global.fetch = jest.fn();

    const report = await generateInsightReport({});

    expect(report.totalExpense).toBe(0);
    expect(report.transactionCount).toBe(0);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('maps provider HTTP failures to a 502 application error', async () => {
    const limit = jest.fn().mockReturnValue({
      lean: jest.fn().mockResolvedValue([{
        _id: { toString: () => '507f1f77bcf86cd799439021' },
        merchant: 'Market',
        description: 'Groceries',
        amount: 12345,
        occurredAt: new Date('2026-01-10T10:00:00Z'),
        category: 'groceries',
        type: 'expense',
      }]),
    });
    (Transaction.find as jest.Mock).mockReturnValue({
      sort: jest.fn().mockReturnValue({ limit }),
    });
    (Project.find as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([]),
      }),
    });
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      text: jest.fn().mockResolvedValue('rate limited'),
    }) as jest.Mock;

    await expect(generateInsightReport({}))
      .rejects.toMatchObject({
        code: 'LLM_PROVIDER_ERROR',
        statusCode: 502,
      });
  });

  it('returns consistent configuration errors for missing keys and invalid providers', async () => {
    delete process.env.LLM_API_KEY;
    delete process.env.OPENAI_API_KEY;
    await expect(generateInsightReport({})).rejects.toMatchObject({
      code: 'LLM_NOT_CONFIGURED',
      statusCode: 503,
    });

    process.env.LLM_API_KEY = 'test-key';
    process.env.LLM_PROVIDER = 'invalid';
    await expect(generateInsightReport({})).rejects.toMatchObject({
      code: 'LLM_PROVIDER_INVALID',
      statusCode: 500,
    });
  });

  it('propagates database failures so centralized middleware can map them', async () => {
    const databaseError = new Error('Mongo unavailable');
    (Transaction.find as jest.Mock).mockReturnValue({
      sort: jest.fn().mockReturnValue({
        limit: jest.fn().mockReturnValue({
          lean: jest.fn().mockRejectedValue(databaseError),
        }),
      }),
    });

    await expect(generateInsightReport({})).rejects.toBe(databaseError);
  });
});
