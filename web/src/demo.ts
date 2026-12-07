import type { Account, Project, Transaction } from './api/types';
import { daysFromNowISO, getCurrentMonthStr } from './utils';

function daysAgoISO(days: number, hour = 12): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

export function advanceDateByRecurrence(date: Date, recurrence: string): Date | null {
  const d = new Date(date.getTime());
  switch (recurrence) {
    case 'daily':
      d.setDate(d.getDate() + 1);
      return d;
    case 'weekly':
      d.setDate(d.getDate() + 7);
      return d;
    case 'biweekly':
      d.setDate(d.getDate() + 14);
      return d;
    case 'monthly':
      d.setMonth(d.getMonth() + 1);
      return d;
    case 'quarterly':
      d.setMonth(d.getMonth() + 3);
      return d;
    case 'yearly':
      d.setFullYear(d.getFullYear() + 1);
      return d;
    case 'once':
    default:
      return null;
  }
}

export function createSeedData() {
  const accChecking = '65f1a0000000000000000001';
  const accSavings = '65f1a0000000000000000002';
  const accCredit = '65f1a0000000000000000003';
  const accEuro = '65f1a0000000000000000004';
  const accBrokerage = '65f1a0000000000000000005';

  const projHouse = '65f1b0000000000000000001';
  const projFrance = '65f1b0000000000000000002';
  const projOffice = '65f1b0000000000000000003';

  const accounts = [
    {
      _id: accChecking,
      name: 'Primary Checking',
      type: 'checking',
      currency: 'USD',
      openingBalance: 1245000,
      currentBalance: 1245000,
      isActive: true,
      notes: 'Main everyday operating account for direct deposit & bills',
      createdAt: daysAgoISO(120),
      updatedAt: daysAgoISO(1)
    },
    {
      _id: accSavings,
      name: 'High-Yield Savings',
      type: 'savings',
      currency: 'USD',
      openingBalance: 3850000,
      currentBalance: 3850000,
      isActive: true,
      notes: '4.65% APY emergency fund & house remodeling reserve',
      createdAt: daysAgoISO(120),
      updatedAt: daysAgoISO(2)
    },
    {
      _id: accCredit,
      name: 'Sapphire Credit Card',
      type: 'credit',
      currency: 'USD',
      openingBalance: -145000,
      currentBalance: -145000,
      isActive: true,
      notes: '3x dining & travel rewards card, autopay in full',
      createdAt: daysAgoISO(120),
      updatedAt: daysAgoISO(1)
    },
    {
      _id: accEuro,
      name: 'Euro Travel Wallet',
      type: 'wallet',
      currency: 'EUR',
      openingBalance: 420000,
      currentBalance: 420000,
      isActive: true,
      notes: 'Multi-currency travel wallet funded for France trip',
      createdAt: daysAgoISO(90),
      updatedAt: daysAgoISO(3)
    },
    {
      _id: accBrokerage,
      name: 'Brokerage Investment',
      type: 'investment',
      currency: 'USD',
      openingBalance: 6420000,
      currentBalance: 6420000,
      isActive: true,
      notes: 'Index ETFs and long-term dividend portfolio',
      createdAt: daysAgoISO(180),
      updatedAt: daysAgoISO(5)
    }
  ];

  const projects = [
    {
      _id: projHouse,
      name: 'House Remodeling',
      description: 'Kitchen cabinets, quartz countertops, hardwood refinishing, and lighting fixtures.',
      budget: 2500000,
      currentSpend: 0,
      status: 'active',
      startDate: daysAgoISO(75),
      endDate: daysFromNowISO(60),
      notes: 'Contractor: Summit Home Builders',
      transactionCount: 0,
      createdAt: daysAgoISO(75),
      updatedAt: daysAgoISO(2)
    },
    {
      _id: projFrance,
      name: 'Trip to France',
      description: 'Two-week summer itinerary covering Paris, Lyon, and Provence.',
      budget: 650000,
      currentSpend: 0,
      status: 'active',
      startDate: daysAgoISO(45),
      endDate: daysFromNowISO(90),
      notes: 'Flights booked; hotels and TGV rail passes in progress',
      transactionCount: 0,
      createdAt: daysAgoISO(45),
      updatedAt: daysAgoISO(3)
    },
    {
      _id: projOffice,
      name: 'Home Office Upgrade',
      description: 'Standing desk, ergonomic chair, 4K monitor, and acoustic panels.',
      budget: 250000,
      currentSpend: 0,
      status: 'completed',
      startDate: daysAgoISO(110),
      endDate: daysAgoISO(50),
      notes: 'Completed under budget',
      transactionCount: 0,
      createdAt: daysAgoISO(110),
      updatedAt: daysAgoISO(50)
    }
  ];

  const rawTransactions = [
    // Current month & recent transactions
    { accountId: accChecking, amount: 485000, type: 'income', category: 'salary', occurredAt: daysAgoISO(2), description: 'Biweekly Payroll Deposit', merchant: 'Acme Corp Payroll', isReconciled: true },
    { accountId: accChecking, amount: 245000, type: 'expense', category: 'housing', occurredAt: daysAgoISO(3), description: 'Monthly Mortgage Payment', merchant: 'First Republic Mortgage', isReconciled: true },
    { accountId: accCredit, amount: 18450, type: 'expense', category: 'groceries', occurredAt: daysAgoISO(1), description: 'Weekly organic groceries', merchant: 'Whole Foods Market', isReconciled: true },
    { accountId: accCredit, amount: 14200, type: 'expense', category: 'dining', occurredAt: daysAgoISO(4), description: 'Anniversary dinner downtown', merchant: 'Bistro Laurent', isReconciled: true },
    { accountId: accChecking, amount: 420000, type: 'expense', category: 'housing', occurredAt: daysAgoISO(5), description: 'Quartz countertop deposit', merchant: 'Home Depot', projectId: projHouse, isReconciled: true },
    { accountId: accCredit, amount: 168000, type: 'expense', category: 'transportation', occurredAt: daysAgoISO(6), description: 'Roundtrip flights JFK to CDG', merchant: 'Delta Airlines', projectId: projFrance, isReconciled: true },
    { accountId: accCredit, amount: 2299, type: 'expense', category: 'subscriptions', occurredAt: daysAgoISO(7), description: 'Monthly streaming plan', merchant: 'Netflix', isReconciled: true },
    { accountId: accCredit, amount: 4650, type: 'expense', category: 'transportation', occurredAt: daysAgoISO(8), description: 'Airport ride', merchant: 'Uber', isReconciled: true },
    { accountId: accChecking, amount: 16500, type: 'expense', category: 'utilities', occurredAt: daysAgoISO(9), description: 'Electric & Gas utility bill', merchant: 'ConEdison', isReconciled: true },
    { accountId: accCredit, amount: 16230, type: 'expense', category: 'groceries', occurredAt: daysAgoISO(10), description: 'Weekly groceries & produce', merchant: 'Whole Foods Market', isReconciled: false },
    { accountId: accEuro, amount: 89000, type: 'expense', category: 'housing', occurredAt: daysAgoISO(11), description: 'Boutique hotel deposit - Le Marais', merchant: 'Hotel Le Marais Paris', projectId: projFrance, isReconciled: true },
    { accountId: accChecking, amount: 145000, type: 'income', category: 'freelance', occurredAt: daysAgoISO(12), description: 'Architecture consulting retainer', merchant: 'Northstar Studios', isReconciled: true },
    { accountId: accCredit, amount: 8500, type: 'expense', category: 'healthcare', occurredAt: daysAgoISO(14), description: 'Dental checkup copay', merchant: 'City Dental Care', isReconciled: true },
    { accountId: accChecking, amount: 485000, type: 'income', category: 'salary', occurredAt: daysAgoISO(16), description: 'Biweekly Payroll Deposit', merchant: 'Acme Corp Payroll', isReconciled: true },
    { accountId: accCredit, amount: 21500, type: 'expense', category: 'shopping', occurredAt: daysAgoISO(18), description: 'Kitchen pendant lighting fixtures', merchant: 'Home Depot', projectId: projHouse, isReconciled: true },
    { accountId: accCredit, amount: 3480, type: 'expense', category: 'transportation', occurredAt: daysAgoISO(19), description: 'Evening ride home', merchant: 'Uber', isReconciled: true },
    { accountId: accChecking, amount: 19500, type: 'expense', category: 'insurance', occurredAt: daysAgoISO(21), description: 'Home & Auto insurance bundle', merchant: 'Progressive', isReconciled: true },
    { accountId: accCredit, amount: 9640, type: 'expense', category: 'dining', occurredAt: daysAgoISO(22), description: 'Friday sushi with friends', merchant: 'Koi Sushi', isReconciled: true },
    { accountId: accCredit, amount: 15890, type: 'expense', category: 'groceries', occurredAt: daysAgoISO(24), description: 'Pantry restock & groceries', merchant: 'Whole Foods Market', isReconciled: true },
    { accountId: accBrokerage, amount: 62500, type: 'income', category: 'investment', occurredAt: daysAgoISO(26), description: 'Quarterly ETF dividend payout', merchant: 'Vanguard', isReconciled: true },
    // Last month
    { accountId: accChecking, amount: 485000, type: 'income', category: 'salary', occurredAt: daysAgoISO(30), description: 'Biweekly Payroll Deposit', merchant: 'Acme Corp Payroll', isReconciled: true },
    { accountId: accChecking, amount: 245000, type: 'expense', category: 'housing', occurredAt: daysAgoISO(33), description: 'Monthly Mortgage Payment', merchant: 'First Republic Mortgage', isReconciled: true },
    { accountId: accSavings, amount: 685000, type: 'expense', category: 'housing', occurredAt: daysAgoISO(35), description: 'Custom kitchen cabinetry milestone #1', merchant: 'Summit Home Builders', projectId: projHouse, isReconciled: true },
    { accountId: accCredit, amount: 2299, type: 'expense', category: 'subscriptions', occurredAt: daysAgoISO(37), description: 'Monthly streaming plan', merchant: 'Netflix', isReconciled: true },
    { accountId: accCredit, amount: 17420, type: 'expense', category: 'groceries', occurredAt: daysAgoISO(40), description: 'Weekly groceries', merchant: 'Whole Foods Market', isReconciled: true },
    { accountId: accCredit, amount: 5200, type: 'expense', category: 'transportation', occurredAt: daysAgoISO(42), description: 'Client meeting transit', merchant: 'Uber', isReconciled: true },
    { accountId: accChecking, amount: 15500, type: 'expense', category: 'utilities', occurredAt: daysAgoISO(44), description: 'Electric & Gas utility bill', merchant: 'ConEdison', isReconciled: true },
    { accountId: accCredit, amount: 12800, type: 'expense', category: 'entertainment', occurredAt: daysAgoISO(46), description: 'Symphony concert tickets', merchant: 'Lincoln Center', isReconciled: true },
    { accountId: accChecking, amount: 485000, type: 'income', category: 'salary', occurredAt: daysAgoISO(48), description: 'Biweekly Payroll Deposit', merchant: 'Acme Corp Payroll', isReconciled: true },
    // Two months ago (including completed Home Office Upgrade)
    { accountId: accCredit, amount: 119000, type: 'expense', category: 'shopping', occurredAt: daysAgoISO(58), description: 'Ergonomic office chair', merchant: 'Herman Miller', projectId: projOffice, isReconciled: true },
    { accountId: accCredit, amount: 89500, type: 'expense', category: 'shopping', occurredAt: daysAgoISO(62), description: '32-inch 4K IPS Studio Monitor', merchant: 'B&H Photo', projectId: projOffice, isReconciled: true },
    { accountId: accCredit, amount: 28500, type: 'expense', category: 'housing', occurredAt: daysAgoISO(65), description: 'Hardwood floor samples & trim', merchant: 'Home Depot', projectId: projHouse, isReconciled: true },
    { accountId: accChecking, amount: 150000, type: 'transfer', category: 'transfer', occurredAt: daysAgoISO(15), description: 'Monthly transfer to High-Yield Savings', merchant: 'Internal Transfer', isReconciled: true }
  ];

  const transactions: Transaction[] = rawTransactions.map((tx, idx) => ({
    _id: `65f1c0000000000000000${String(idx + 1).padStart(3, '0')}`,
    ...tx,
    notes: '',
    createdAt: tx.occurredAt,
    updatedAt: tx.occurredAt
  }));

  const currentMonth = getCurrentMonthStr();
  const budgets = [
    { _id: '65f1d0000000000000000001', month: currentMonth, category: 'groceries', limit: 65000, notes: 'Whole Foods & farmers market', createdAt: daysAgoISO(25), updatedAt: daysAgoISO(25) },
    { _id: '65f1d0000000000000000002', month: currentMonth, category: 'dining', limit: 35000, notes: 'Restaurants & coffee', createdAt: daysAgoISO(25), updatedAt: daysAgoISO(25) },
    { _id: '65f1d0000000000000000003', month: currentMonth, category: 'housing', limit: 300000, notes: 'Mortgage + minor upkeep', createdAt: daysAgoISO(25), updatedAt: daysAgoISO(25) },
    { _id: '65f1d0000000000000000004', month: currentMonth, category: 'transportation', limit: 25000, notes: 'Uber, transit, fuel', createdAt: daysAgoISO(25), updatedAt: daysAgoISO(25) },
    { _id: '65f1d0000000000000000005', month: currentMonth, category: 'utilities', limit: 22000, notes: 'Electric, gas, fiber internet', createdAt: daysAgoISO(25), updatedAt: daysAgoISO(25) },
    { _id: '65f1d0000000000000000006', month: currentMonth, category: 'subscriptions', limit: 10000, notes: 'Streaming & cloud software', createdAt: daysAgoISO(25), updatedAt: daysAgoISO(25) },
    { _id: '65f1d0000000000000000007', month: currentMonth, category: 'shopping', limit: 40000, notes: 'Household & apparel', createdAt: daysAgoISO(25), updatedAt: daysAgoISO(25) }
  ];

  const scheduledItems = [
    {
      _id: '65f1e0000000000000000001',
      accountId: accChecking,
      description: 'Biweekly Payroll Direct Deposit',
      amount: 485000,
      type: 'income',
      category: 'salary',
      startDate: daysAgoISO(60),
      recurrence: 'biweekly',
      nextOccurrence: daysFromNowISO(12),
      notes: 'Net pay after 401k & taxes',
      isActive: true,
      createdAt: daysAgoISO(60),
      updatedAt: daysAgoISO(2)
    },
    {
      _id: '65f1e0000000000000000002',
      accountId: accChecking,
      description: 'Monthly Mortgage Payment',
      amount: 245000,
      type: 'bill',
      category: 'housing',
      startDate: daysAgoISO(90),
      recurrence: 'monthly',
      nextOccurrence: daysFromNowISO(27),
      notes: 'Autopay on the 1st',
      isActive: true,
      createdAt: daysAgoISO(90),
      updatedAt: daysAgoISO(3)
    },
    {
      _id: '65f1e0000000000000000003',
      accountId: accChecking,
      description: 'ConEdison Electric & Gas',
      amount: 17000,
      type: 'bill',
      category: 'utilities',
      startDate: daysAgoISO(90),
      recurrence: 'monthly',
      nextOccurrence: daysFromNowISO(21),
      notes: 'Estimated average monthly bill',
      isActive: true,
      createdAt: daysAgoISO(90),
      updatedAt: daysAgoISO(9)
    },
    {
      _id: '65f1e0000000000000000004',
      accountId: accCredit,
      description: 'Netflix & Cloud Subscriptions',
      amount: 6499,
      type: 'bill',
      category: 'subscriptions',
      startDate: daysAgoISO(90),
      recurrence: 'monthly',
      nextOccurrence: daysFromNowISO(23),
      notes: 'Streaming + iCloud + GitHub',
      isActive: true,
      createdAt: daysAgoISO(90),
      updatedAt: daysAgoISO(7)
    },
    {
      _id: '65f1e0000000000000000005',
      accountId: accChecking,
      description: 'Progressive Home & Auto Insurance',
      amount: 19500,
      type: 'bill',
      category: 'insurance',
      startDate: daysAgoISO(90),
      recurrence: 'monthly',
      nextOccurrence: daysFromNowISO(9),
      notes: 'Bundled policy',
      isActive: true,
      createdAt: daysAgoISO(90),
      updatedAt: daysAgoISO(21)
    },
    {
      _id: '65f1e0000000000000000006',
      accountId: accCredit,
      description: 'TGV Rail & Provence Villa Balance',
      amount: 145000,
      type: 'bill',
      category: 'transportation',
      startDate: daysFromNowISO(18),
      recurrence: 'once',
      nextOccurrence: daysFromNowISO(18),
      projectId: projFrance,
      notes: 'Final balance due before departure',
      isActive: true,
      createdAt: daysAgoISO(10),
      updatedAt: daysAgoISO(10)
    },
    {
      _id: '65f1e0000000000000000007',
      accountId: accSavings,
      description: 'Kitchen Remodeling Final Milestone',
      amount: 520000,
      type: 'bill',
      category: 'housing',
      startDate: daysFromNowISO(40),
      recurrence: 'once',
      nextOccurrence: daysFromNowISO(40),
      projectId: projHouse,
      notes: 'Due upon final inspection',
      isActive: true,
      createdAt: daysAgoISO(15),
      updatedAt: daysAgoISO(15)
    },
    {
      _id: '65f1e0000000000000000008',
      accountId: accChecking,
      description: 'Old Gym Membership (Paused)',
      amount: 8500,
      type: 'bill',
      category: 'healthcare',
      startDate: daysAgoISO(180),
      recurrence: 'monthly',
      nextOccurrence: daysFromNowISO(5),
      notes: 'Cancelled last month',
      isActive: false,
      createdAt: daysAgoISO(180),
      updatedAt: daysAgoISO(30)
    }
  ];

  // Recompute account currentBalances and project currentSpend/transactionCount
  const recomputed = recomputeDerivedDemoState(accounts, transactions, projects);

  return {
    accounts: recomputed.accounts,
    transactions,
    budgets,
    scheduledItems,
    projects: recomputed.projects
  };
}

export function recomputeDerivedDemoState(
  accounts: Account[],
  transactions: Transaction[],
  projects: Project[]
): { accounts: Account[]; projects: Project[] } {
  const nextAccounts = accounts.map((acc) => {
    const accTxs = transactions.filter((t) => t.accountId === acc._id);
    const delta = accTxs.reduce((sum, t) => {
      if (t.type === 'income') return sum + t.amount;
      if (t.type === 'expense') return sum - t.amount;
      if (t.type === 'transfer') return sum - t.amount;
      return sum;
    }, 0);
    return {
      ...acc,
      currentBalance: acc.openingBalance + delta
    };
  });

  const nextProjects = projects.map((proj) => {
    const linked = transactions.filter((t) => t.projectId === proj._id);
    const spend = linked.reduce((sum, t) => sum + (t.type === 'expense' ? t.amount : 0), 0);
    return {
      ...proj,
      currentSpend: spend,
      transactionCount: linked.length
    };
  });

  return { accounts: nextAccounts, projects: nextProjects };
}
