import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  PieChart,
  TrendingUp,
  FolderKanban,
  Sparkles,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Circle,
  Search,
  Filter,
  Calendar,
  Clock,
  AlertTriangle,
  X,
  ChevronLeft,
  ChevronRight,
  Menu,
  Building2,
  CreditCard,
  Landmark,
  Briefcase,
  Banknote,
  Activity,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Repeat,
  Check,
  Info,
  Layers,
  Server,
  Database,
  FileText,
  DollarSign
} from 'lucide-react';

// ============================================================================
// CONSTANTS & OPENAPI SCHEMA ENUMS
// ============================================================================

const API_BASE_URL = 'http://localhost:3000';

const ACCOUNT_TYPES = ['checking', 'savings', 'credit', 'wallet', 'investment', 'loan'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'];
const TRANSACTION_TYPES = ['income', 'expense', 'transfer'];
const CATEGORIES = [
  'salary',
  'freelance',
  'investment',
  'groceries',
  'dining',
  'transportation',
  'utilities',
  'entertainment',
  'healthcare',
  'shopping',
  'housing',
  'insurance',
  'subscriptions',
  'transfer',
  'other'
];
const SCHEDULED_TYPES = ['bill', 'income', 'transfer'];
const RECURRENCES = ['once', 'daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly'];
const PROJECT_STATUSES = ['active', 'completed', 'paused', 'archived'];

const CURRENCY_SYMBOLS = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  CAD: 'CA$',
  AUD: 'A$'
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Format integer cents into a localized currency string.
 */
function formatCents(cents, currency = 'USD', showSign = false) {
  const safeCents = Number.isFinite(cents) ? cents : 0;
  const amount = safeCents / 100;
  try {
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: CURRENCIES.includes(currency) ? currency : 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(Math.abs(amount));
    if (safeCents < 0) return `-${formatted}`;
    if (showSign && safeCents > 0) return `+${formatted}`;
    return formatted;
  } catch {
    const sym = CURRENCY_SYMBOLS[currency] || '$';
    const prefix = safeCents < 0 ? '-' : showSign && safeCents > 0 ? '+' : '';
    return `${prefix}${sym}${Math.abs(amount).toFixed(2)}`;
  }
}

/**
 * Generate a 24-character hex string compatible with MongoDB ObjectId.
 */
function generateObjectId() {
  const hex = '0123456789abcdef';
  let id = '';
  for (let i = 0; i < 24; i++) {
    id += hex[Math.floor(Math.random() * 16)];
  }
  return id;
}

/**
 * Format ISO date string to readable short date.
 */
function formatDate(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

/**
 * Format ISO date string to YYYY-MM-DD for <input type="date">.
 */
function toDateInputValue(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

/**
 * Format ISO date string to YYYY-MM-DDTHH:mm for <input type="datetime-local">.
 */
function toDateTimeLocalValue(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Get current month in YYYY-MM format.
 */
function getCurrentMonthStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Capitalize first letter of a string.
 */
function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Helper to create relative ISO dates for realistic seed data.
 */
function daysAgoISO(days, hour = 12) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function daysFromNowISO(days, hour = 9) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

// ============================================================================
// SEED DATA FOR DEMO MODE
// ============================================================================

function createSeedData() {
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

  const transactions = rawTransactions.map((tx, idx) => ({
    _id: `65f1c0000000000000000${String(idx + 1).padStart(3, '0')}`,
    ...tx,
    notes: tx.notes || '',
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

function recomputeDerivedDemoState(accounts, transactions, projects) {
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

/**
 * Helper to advance a date by a recurrence pattern.
 */
function advanceDateByRecurrence(date, recurrence) {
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

// ============================================================================
// UNIFIED API SERVICE (DEMO MODE + LIVE API http://localhost:3000)
// ============================================================================

function createLedgerService(mode, demoStoreRef, onDemoMutate) {
  const isDemo = mode === 'demo';

  async function liveRequest(path, options = {}) {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });
    if (res.status === 204) return null;
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { message: text };
    }
    if (!res.ok) {
      const err = new Error(json?.error?.message || json?.message || `HTTP ${res.status}`);
      err.status = res.status;
      err.code = json?.error?.code;
      throw err;
    }
    return json;
  }

  return {
    // GET /health
    async getHealth() {
      if (isDemo) {
        return { status: 'ok', timestamp: new Date().toISOString() };
      }
      return liveRequest('/health');
    },

    // GET /accounts
    async listAccounts() {
      if (isDemo) {
        return { data: demoStoreRef.current.accounts.filter((a) => a.isActive !== false) };
      }
      return liveRequest('/accounts');
    },

    // POST /accounts
    async createAccount(payload) {
      if (isDemo) {
        const now = new Date().toISOString();
        const acc = {
          _id: generateObjectId(),
          ...payload,
          currentBalance: payload.openingBalance,
          isActive: true,
          createdAt: now,
          updatedAt: now
        };
        demoStoreRef.current.accounts = [acc, ...demoStoreRef.current.accounts];
        onDemoMutate();
        return { data: acc };
      }
      return liveRequest('/accounts', { method: 'POST', body: JSON.stringify(payload) });
    },

    // PATCH /accounts/{id}
    async updateAccount(id, payload) {
      if (isDemo) {
        const idx = demoStoreRef.current.accounts.findIndex((a) => a._id === id);
        if (idx === -1) throw Object.assign(new Error('Account not found'), { status: 404 });
        demoStoreRef.current.accounts[idx] = {
          ...demoStoreRef.current.accounts[idx],
          ...payload,
          updatedAt: new Date().toISOString()
        };
        const recomputed = recomputeDerivedDemoState(
          demoStoreRef.current.accounts,
          demoStoreRef.current.transactions,
          demoStoreRef.current.projects
        );
        demoStoreRef.current.accounts = recomputed.accounts;
        onDemoMutate();
        return { data: demoStoreRef.current.accounts[idx] };
      }
      return liveRequest(`/accounts/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    },

    // DELETE /accounts/{id} (soft delete)
    async deleteAccount(id) {
      if (isDemo) {
        const idx = demoStoreRef.current.accounts.findIndex((a) => a._id === id);
        if (idx === -1) throw Object.assign(new Error('Account not found'), { status: 404 });
        demoStoreRef.current.accounts[idx] = {
          ...demoStoreRef.current.accounts[idx],
          isActive: false,
          updatedAt: new Date().toISOString()
        };
        onDemoMutate();
        return null;
      }
      return liveRequest(`/accounts/${id}`, { method: 'DELETE' });
    },

    // GET /accounts/{id}/balance?at=ISO
    async getAccountBalance(id, atIso) {
      if (isDemo) {
        const acc = demoStoreRef.current.accounts.find((a) => a._id === id);
        if (!acc) throw Object.assign(new Error('Account not found'), { status: 404 });
        const targetDate = atIso ? new Date(atIso) : new Date();
        const txs = demoStoreRef.current.transactions.filter(
          (t) => t.accountId === id && new Date(t.occurredAt) <= targetDate
        );
        const delta = txs.reduce((sum, t) => {
          if (t.type === 'income') return sum + t.amount;
          if (t.type === 'expense' || t.type === 'transfer') return sum - t.amount;
          return sum;
        }, 0);
        return {
          data: {
            balance: acc.openingBalance + delta,
            currency: acc.currency,
            asOf: targetDate.toISOString()
          }
        };
      }
      const query = atIso ? `?at=${encodeURIComponent(atIso)}` : '';
      return liveRequest(`/accounts/${id}/balance${query}`);
    },

    // GET /transactions
    async listTransactions(params = {}) {
      if (isDemo) {
        let list = [...demoStoreRef.current.transactions];
        if (params.accountId) list = list.filter((t) => t.accountId === params.accountId);
        if (params.category) list = list.filter((t) => t.category === params.category);
        if (params.projectId) list = list.filter((t) => t.projectId === params.projectId);
        if (params.type) list = list.filter((t) => t.type === params.type);
        if (params.startDate) {
          const sd = new Date(params.startDate);
          list = list.filter((t) => new Date(t.occurredAt) >= sd);
        }
        if (params.endDate) {
          const ed = new Date(params.endDate);
          list = list.filter((t) => new Date(t.occurredAt) <= ed);
        }
        list.sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt));
        const page = Number(params.page) || 1;
        const limit = Number(params.limit) || 50;
        const total = list.length;
        const start = (page - 1) * limit;
        const data = list.slice(start, start + limit);
        return { data, pagination: { total, page, limit } };
      }
      const sp = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== '' && v !== null) sp.set(k, String(v));
      });
      const qs = sp.toString();
      return liveRequest(`/transactions${qs ? `?${qs}` : ''}`);
    },

    // POST /transactions
    async createTransaction(payload) {
      if (isDemo) {
        const now = new Date().toISOString();
        const tx = {
          _id: generateObjectId(),
          ...payload,
          isReconciled: Boolean(payload.isReconciled),
          createdAt: now,
          updatedAt: now
        };
        demoStoreRef.current.transactions = [tx, ...demoStoreRef.current.transactions];
        const recomputed = recomputeDerivedDemoState(
          demoStoreRef.current.accounts,
          demoStoreRef.current.transactions,
          demoStoreRef.current.projects
        );
        demoStoreRef.current.accounts = recomputed.accounts;
        demoStoreRef.current.projects = recomputed.projects;
        onDemoMutate();
        return { data: tx };
      }
      return liveRequest('/transactions', { method: 'POST', body: JSON.stringify(payload) });
    },

    // PATCH /transactions/{id}
    async updateTransaction(id, payload) {
      if (isDemo) {
        const idx = demoStoreRef.current.transactions.findIndex((t) => t._id === id);
        if (idx === -1) throw Object.assign(new Error('Transaction not found'), { status: 404 });
        demoStoreRef.current.transactions[idx] = {
          ...demoStoreRef.current.transactions[idx],
          ...payload,
          updatedAt: new Date().toISOString()
        };
        const recomputed = recomputeDerivedDemoState(
          demoStoreRef.current.accounts,
          demoStoreRef.current.transactions,
          demoStoreRef.current.projects
        );
        demoStoreRef.current.accounts = recomputed.accounts;
        demoStoreRef.current.projects = recomputed.projects;
        onDemoMutate();
        return { data: demoStoreRef.current.transactions[idx] };
      }
      return liveRequest(`/transactions/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    },

    // DELETE /transactions/{id}
    async deleteTransaction(id) {
      if (isDemo) {
        demoStoreRef.current.transactions = demoStoreRef.current.transactions.filter((t) => t._id !== id);
        const recomputed = recomputeDerivedDemoState(
          demoStoreRef.current.accounts,
          demoStoreRef.current.transactions,
          demoStoreRef.current.projects
        );
        demoStoreRef.current.accounts = recomputed.accounts;
        demoStoreRef.current.projects = recomputed.projects;
        onDemoMutate();
        return null;
      }
      return liveRequest(`/transactions/${id}`, { method: 'DELETE' });
    },

    // GET /budgets
    async listBudgets(month) {
      if (isDemo) {
        const list = month
          ? demoStoreRef.current.budgets.filter((b) => b.month === month)
          : demoStoreRef.current.budgets;
        return { data: list };
      }
      const qs = month ? `?month=${encodeURIComponent(month)}` : '';
      return liveRequest(`/budgets${qs}`);
    },

    // POST /budgets
    async createBudget(payload) {
      if (isDemo) {
        const now = new Date().toISOString();
        const existingIdx = demoStoreRef.current.budgets.findIndex(
          (b) => b.month === payload.month && b.category === payload.category
        );
        const budget = {
          _id: existingIdx >= 0 ? demoStoreRef.current.budgets[existingIdx]._id : generateObjectId(),
          ...payload,
          createdAt: now,
          updatedAt: now
        };
        if (existingIdx >= 0) {
          demoStoreRef.current.budgets[existingIdx] = budget;
        } else {
          demoStoreRef.current.budgets = [budget, ...demoStoreRef.current.budgets];
        }
        onDemoMutate();
        return { data: budget };
      }
      return liveRequest('/budgets', { method: 'POST', body: JSON.stringify(payload) });
    },

    // GET /budgets/reports/monthly-categories?month=YYYY-MM
    async getMonthlyCategories(month) {
      if (isDemo) {
        const txs = demoStoreRef.current.transactions.filter((t) => {
          const d = new Date(t.occurredAt);
          const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          return m === month;
        });
        const map = {};
        let totalIncome = 0;
        let totalExpense = 0;
        txs.forEach((t) => {
          if (!map[t.category]) {
            map[t.category] = { category: t.category, income: 0, expense: 0, net: 0 };
          }
          if (t.type === 'income') {
            map[t.category].income += t.amount;
            totalIncome += t.amount;
          } else if (t.type === 'expense') {
            map[t.category].expense += t.amount;
            totalExpense += t.amount;
          }
          map[t.category].net = map[t.category].income - map[t.category].expense;
        });
        const data = Object.values(map).sort((a, b) => b.expense - a.expense);
        return {
          data,
          summary: {
            month,
            categories: data.length,
            totalIncome,
            totalExpense
          }
        };
      }
      return liveRequest(`/budgets/reports/monthly-categories?month=${encodeURIComponent(month)}`);
    },

    // GET /budgets/scheduled-items
    async listScheduledItems({ accountId, includeInactive = false } = {}) {
      if (isDemo) {
        let list = [...demoStoreRef.current.scheduledItems];
        if (accountId) list = list.filter((s) => s.accountId === accountId);
        if (!includeInactive) list = list.filter((s) => s.isActive !== false);
        list.sort((a, b) => new Date(a.nextOccurrence) - new Date(b.nextOccurrence));
        return { data: list };
      }
      const sp = new URLSearchParams();
      if (accountId) sp.set('accountId', accountId);
      if (includeInactive) sp.set('includeInactive', 'true');
      const qs = sp.toString();
      return liveRequest(`/budgets/scheduled-items${qs ? `?${qs}` : ''}`);
    },

    // POST /budgets/scheduled-items
    async createScheduledItem(payload) {
      if (isDemo) {
        const now = new Date().toISOString();
        const item = {
          _id: generateObjectId(),
          ...payload,
          isActive: payload.isActive !== false,
          createdAt: now,
          updatedAt: now
        };
        demoStoreRef.current.scheduledItems = [item, ...demoStoreRef.current.scheduledItems];
        onDemoMutate();
        return { data: item };
      }
      return liveRequest('/budgets/scheduled-items', { method: 'POST', body: JSON.stringify(payload) });
    },

    // PATCH /budgets/scheduled-items/{id}
    async updateScheduledItem(id, payload) {
      if (isDemo) {
        const idx = demoStoreRef.current.scheduledItems.findIndex((s) => s._id === id);
        if (idx === -1) throw Object.assign(new Error('Scheduled item not found'), { status: 404 });
        demoStoreRef.current.scheduledItems[idx] = {
          ...demoStoreRef.current.scheduledItems[idx],
          ...payload,
          updatedAt: new Date().toISOString()
        };
        onDemoMutate();
        return { data: demoStoreRef.current.scheduledItems[idx] };
      }
      return liveRequest(`/budgets/scheduled-items/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    },

    // DELETE /budgets/scheduled-items/{id}
    async deleteScheduledItem(id) {
      if (isDemo) {
        demoStoreRef.current.scheduledItems = demoStoreRef.current.scheduledItems.filter((s) => s._id !== id);
        onDemoMutate();
        return null;
      }
      return liveRequest(`/budgets/scheduled-items/${id}`, { method: 'DELETE' });
    },

    // GET /budgets/projection?accountId=...&days=90
    async projectBalance(accountId, days = 90) {
      if (isDemo) {
        const activeAccounts = demoStoreRef.current.accounts.filter((a) => a.isActive !== false);
        const targetAccounts = accountId === 'ALL'
          ? activeAccounts
          : activeAccounts.filter((a) => a._id === accountId);

        let runningBalance = targetAccounts.reduce((sum, a) => sum + a.currentBalance, 0);
        const targetIds = new Set(targetAccounts.map((a) => a._id));
        const activeItems = demoStoreRef.current.scheduledItems.filter(
          (s) => s.isActive !== false && targetIds.has(s.accountId)
        );

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const endDate = new Date(today.getTime());
        endDate.setDate(endDate.getDate() + days);

        // Map of YYYY-MM-DD -> array of items
        const eventsByDay = {};
        activeItems.forEach((item) => {
          let cursor = new Date(item.nextOccurrence || item.startDate);
          cursor.setHours(0, 0, 0, 0);
          const itemEnd = item.endDate ? new Date(item.endDate) : null;
          let safety = 0;
          while (cursor && cursor <= endDate && safety < 400) {
            safety++;
            if (cursor >= today && (!itemEnd || cursor <= itemEnd)) {
              const key = cursor.toISOString().slice(0, 10);
              if (!eventsByDay[key]) eventsByDay[key] = [];
              eventsByDay[key].push({
                description: item.description,
                amount: item.amount,
                type: item.type
              });
            }
            cursor = advanceDateByRecurrence(cursor, item.recurrence);
          }
        });

        const data = [];
        let changesCount = 0;
        for (let i = 0; i <= days; i++) {
          const d = new Date(today.getTime());
          d.setDate(d.getDate() + i);
          const key = d.toISOString().slice(0, 10);
          const dayItems = eventsByDay[key] || [];
          if (dayItems.length > 0) {
            changesCount++;
            dayItems.forEach((it) => {
              if (it.type === 'income') runningBalance += it.amount;
              else runningBalance -= it.amount;
            });
          }
          // Include start day, end day, every event day, and weekly checkpoints for smooth curve
          if (i === 0 || i === days || dayItems.length > 0 || i % 7 === 0) {
            data.push({
              date: key,
              projectedBalance: runningBalance,
              items: dayItems
            });
          }
        }

        return {
          data,
          summary: {
            accountId,
            daysProjected: days,
            changesCount
          }
        };
      }
      // For Live API: if 'ALL', aggregate per account
      if (accountId === 'ALL') {
        const accRes = await liveRequest('/accounts');
        const accounts = accRes.data || [];
        if (accounts.length === 0) return { data: [], summary: { accountId: 'ALL', daysProjected: days, changesCount: 0 } };
        const projections = await Promise.all(
          accounts.map((a) => liveRequest(`/budgets/projection?accountId=${a._id}&days=${days}`))
        );
        const dateMap = {};
        projections.forEach((p) => {
          (p.data || []).forEach((pt) => {
            if (!dateMap[pt.date]) dateMap[pt.date] = { date: pt.date, projectedBalance: 0, items: [] };
            dateMap[pt.date].projectedBalance += pt.projectedBalance;
            dateMap[pt.date].items.push(...(pt.items || []));
          });
        });
        const combined = Object.values(dateMap).sort((a, b) => a.date.localeCompare(b.date));
        return {
          data: combined,
          summary: { accountId: 'ALL', daysProjected: days, changesCount: combined.filter((c) => c.items.length > 0).length }
        };
      }
      return liveRequest(`/budgets/projection?accountId=${encodeURIComponent(accountId)}&days=${days}`);
    },

    // GET /projects
    async listProjects() {
      if (isDemo) {
        return { data: demoStoreRef.current.projects };
      }
      return liveRequest('/projects');
    },

    // GET /projects/{id}
    async getProject(id) {
      if (isDemo) {
        const proj = demoStoreRef.current.projects.find((p) => p._id === id);
        if (!proj) throw Object.assign(new Error('Project not found'), { status: 404 });
        return { data: proj };
      }
      return liveRequest(`/projects/${id}`);
    },

    // POST /projects
    async createProject(payload) {
      if (isDemo) {
        const now = new Date().toISOString();
        const proj = {
          _id: generateObjectId(),
          ...payload,
          status: payload.status || 'active',
          currentSpend: 0,
          transactionCount: 0,
          createdAt: now,
          updatedAt: now
        };
        demoStoreRef.current.projects = [proj, ...demoStoreRef.current.projects];
        onDemoMutate();
        return { data: proj };
      }
      return liveRequest('/projects', { method: 'POST', body: JSON.stringify(payload) });
    },

    // PATCH /projects/{id}
    async updateProject(id, payload) {
      if (isDemo) {
        const idx = demoStoreRef.current.projects.findIndex((p) => p._id === id);
        if (idx === -1) throw Object.assign(new Error('Project not found'), { status: 404 });
        demoStoreRef.current.projects[idx] = {
          ...demoStoreRef.current.projects[idx],
          ...payload,
          updatedAt: new Date().toISOString()
        };
        onDemoMutate();
        return { data: demoStoreRef.current.projects[idx] };
      }
      return liveRequest(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    },

    // DELETE /projects/{id} (409 if linked transactions)
    async deleteProject(id) {
      if (isDemo) {
        const linked = demoStoreRef.current.transactions.filter((t) => t.projectId === id);
        if (linked.length > 0) {
          const err = new Error(
            `Cannot delete project: ${linked.length} transaction(s) are still linked to it. Reassign or delete them first.`
          );
          err.status = 409;
          throw err;
        }
        demoStoreRef.current.projects = demoStoreRef.current.projects.filter((p) => p._id !== id);
        onDemoMutate();
        return null;
      }
      return liveRequest(`/projects/${id}`, { method: 'DELETE' });
    },

    // POST /insights/report
    async generateInsightsReport() {
      if (isDemo) {
        await new Promise((r) => setTimeout(r, 450));
        const txs = demoStoreRef.current.transactions;
        const expenses = txs.filter((t) => t.type === 'expense');
        const totalExpense = expenses.reduce((s, t) => s + t.amount, 0);
        const top3 = [...expenses].sort((a, b) => b.amount - a.amount).slice(0, 3);
        const report = [
          `## Personal Ledger AI Spending Summary`,
          `Analyzed **${txs.length} transactions** (${expenses.length} expenses totaling **${formatCents(totalExpense)}**).`,
          ``,
          `### Top Expensive Transactions`,
          ...top3.map(
            (t, i) => `${i + 1}. **${t.merchant || t.description}** — ${formatCents(t.amount)} (${capitalize(t.category)}, ${formatDate(t.occurredAt)})`
          ),
          ``,
          `### Key Observations`,
          `- **Project-driven spend** (House Remodeling & Trip to France) accounts for a major share of recent outflows.`,
          `- **Recurring everyday merchants** like Whole Foods Market and Uber show consistent frequency and are ideal candidates for monthly budget caps.`,
          `- **Subscriptions** remain predictable and low-variance.`
        ].join('\n');
        return { report };
      }
      return liveRequest('/insights/report', { method: 'POST', body: JSON.stringify({}) });
    }
  };
}

// ============================================================================
// REUSABLE UI COMPONENTS
// ============================================================================

function Badge({ children, variant = 'zinc', className = '' }) {
  const styles = {
    zinc: 'bg-zinc-800/90 text-zinc-300 border-zinc-700/80',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    rose: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
    indigo: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
    violet: 'bg-violet-500/10 text-violet-400 border-violet-500/25'
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[variant] || styles.zinc} ${className}`}
    >
      {children}
    </span>
  );
}

function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  ...rest
}) {
  const variants = {
    primary: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-950/40 border border-indigo-500/40',
    secondary: 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700',
    ghost: 'bg-transparent hover:bg-zinc-800/80 text-zinc-300 hover:text-zinc-100 border border-transparent',
    danger: 'bg-rose-600/90 hover:bg-rose-500 text-white border border-rose-500/40',
    emerald: 'bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-500/40'
  };
  const sizes = {
    sm: 'px-2.5 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2 text-sm rounded-xl',
    lg: 'px-5 py-2.5 text-sm rounded-xl'
  };
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

function StatCard({ title, value, subtitle, icon: Icon, trend, accent = 'indigo', action }) {
  const accentMap = {
    indigo: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    rose: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20'
  };
  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between gap-3 hover:border-zinc-700/80 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">{title}</span>
        {Icon && (
          <div className={`p-2 rounded-xl border ${accentMap[accent] || accentMap.indigo}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div>
        <div className="text-2xl font-semibold tracking-tight text-zinc-100 tabular-nums">{value}</div>
        <div className="mt-1 flex items-center justify-between gap-2">
          {subtitle && <span className="text-xs text-zinc-400">{subtitle}</span>}
          {trend && <span className="text-xs font-medium">{trend}</span>}
        </div>
      </div>
      {action && <div className="pt-2 border-t border-zinc-800/80">{action}</div>}
    </div>
  );
}

function Modal({ isOpen, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-zinc-800">
          <div>
            <h3 className="text-lg font-semibold text-zinc-100">{title}</h3>
            {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

/**
 * CurrencyInput: accepts/emits integer cents while letting the user type decimal dollars/euros cleanly.
 */
function CurrencyInput({ valueCents, onChangeCents, currency = 'USD', allowNegative = false, placeholder = '0.00', required = false }) {
  const [text, setText] = useState(() =>
    valueCents !== undefined && valueCents !== null && valueCents !== ''
      ? (valueCents / 100).toFixed(2)
      : ''
  );

  useEffect(() => {
    const parsed = Math.round(parseFloat(text) * 100);
    if (Number.isNaN(parsed) && (valueCents === 0 || valueCents === '')) return;
    if (parsed !== valueCents && document.activeElement?.dataset?.currencyInput !== 'active') {
      setText(valueCents !== undefined && valueCents !== null ? (valueCents / 100).toFixed(2) : '');
    }
  }, [valueCents]);

  const handleChange = (e) => {
    const raw = e.target.value;
    const regex = allowNegative ? /^-?\d*\.?\d{0,2}$/ : /^\d*\.?\d{0,2}$/;
    if (raw === '' || raw === '-' || regex.test(raw)) {
      setText(raw);
      const num = parseFloat(raw);
      if (!Number.isNaN(num)) {
        onChangeCents(Math.round(num * 100));
      } else {
        onChangeCents(0);
      }
    }
  };

  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 text-sm font-medium pointer-events-none">
        {CURRENCY_SYMBOLS[currency] || '$'}
      </span>
      <input
        type="text"
        inputMode="decimal"
        data-currency-input="active"
        value={text}
        onChange={handleChange}
        placeholder={placeholder}
        required={required}
        className="w-full pl-9 pr-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 tabular-nums"
      />
    </div>
  );
}

function Pagination({ page, limit, total, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-zinc-800/80 text-xs text-zinc-400">
      <div>
        Showing <span className="text-zinc-200 font-medium tabular-nums">{start}</span> to{' '}
        <span className="text-zinc-200 font-medium tabular-nums">{end}</span> of{' '}
        <span className="text-zinc-200 font-medium tabular-nums">{total}</span> results
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Prev
        </Button>
        <span className="px-2 tabular-nums text-zinc-300">
          Page {page} / {totalPages}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4 bg-zinc-900/40 border border-dashed border-zinc-800 rounded-2xl">
      {Icon && (
        <div className="p-3 rounded-2xl bg-zinc-800/80 text-zinc-400 mb-3">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h4 className="text-sm font-semibold text-zinc-200">{title}</h4>
      {description && <p className="text-xs text-zinc-400 mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

function ToastContainer({ toasts, onDismiss }) {
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => {
        const colors = {
          success: 'bg-zinc-900 border-emerald-500/40 text-emerald-300',
          error: 'bg-zinc-900 border-rose-500/50 text-rose-300',
          warning: 'bg-zinc-900 border-amber-500/50 text-amber-300',
          info: 'bg-zinc-900 border-indigo-500/40 text-indigo-300'
        };
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-xl text-sm ${colors[t.type] || colors.info}`}
          >
            <div className="flex-1 text-zinc-100 text-xs leading-relaxed">{t.message}</div>
            <button
              onClick={() => onDismiss(t.id)}
              className="text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

// ============================================================================
// CHARTS (CUSTOM RESPONSIVE SVG)
// ============================================================================

/**
 * Interactive SVG Area/Line Chart for Cash Flow Projections.
 */
function ProjectionChart({ data, currency = 'USD', height = 260 }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={TrendingUp}
        title="No projection data"
        description="Add scheduled bills or income to visualize your future balance trajectory."
      />
    );
  }

  const width = 760;
  const padL = 68;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const balances = data.map((d) => d.projectedBalance);
  const minVal = Math.min(...balances);
  const maxVal = Math.max(...balances);
  const range = maxVal - minVal || 100000;
  const yMin = minVal - range * 0.12;
  const yMax = maxVal + range * 0.12;

  const getX = (i) => padL + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const getY = (val) => padT + innerH - ((val - yMin) / (yMax - yMin)) * innerH;

  const points = data.map((d, i) => ({ x: getX(i), y: getY(d.projectedBalance), ...d }));
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => yMin + (yMax - yMin) * t);
  const xTickIndices = Array.from(
    new Set([0, Math.floor(data.length * 0.25), Math.floor(data.length * 0.5), Math.floor(data.length * 0.75), data.length - 1])
  );

  const hovered = hoverIdx !== null ? points[hoverIdx] : null;
  const isPositiveTrend = data[data.length - 1].projectedBalance >= data[0].projectedBalance;
  const strokeColor = isPositiveTrend ? '#34d399' : '#fb7185';
  const gradId = isPositiveTrend ? 'projGradPos' : 'projGradNeg';

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="projGradPos" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="projGradNeg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {yTicks.map((val, idx) => {
          const y = getY(val);
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#27272a" strokeDasharray="3 3" />
              <text
                x={padL - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-zinc-500 text-[10px] tabular-nums"
              >
                {formatCents(Math.round(val), currency).replace(/\.00$/, '')}
              </text>
            </g>
          );
        })}

        {/* Area & Line */}
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* Event dots & interactive hover zones */}
        {points.map((p, i) => (
          <g key={p.date + i}>
            {p.items && p.items.length > 0 && (
              <circle
                cx={p.x}
                cy={p.y}
                r={hoverIdx === i ? 5.5 : 3.5}
                fill="#18181b"
                stroke={strokeColor}
                strokeWidth="2"
              />
            )}
            <rect
              x={p.x - innerW / Math.max(data.length * 2, 12)}
              y={padT}
              width={Math.max(14, innerW / Math.max(data.length, 6))}
              height={innerH}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoverIdx(i)}
            />
          </g>
        ))}

        {/* Hover vertical crosshair */}
        {hovered && (
          <g pointerEvents="none">
            <line
              x1={hovered.x}
              y1={padT}
              x2={hovered.x}
              y2={padT + innerH}
              stroke="#6366f1"
              strokeDasharray="3 3"
              strokeWidth="1.5"
            />
            <circle cx={hovered.x} cy={hovered.y} r="6" fill={strokeColor} stroke="#09090b" strokeWidth="2" />
          </g>
        )}

        {/* X-axis labels */}
        {xTickIndices.map((idx) => {
          const p = points[idx];
          if (!p) return null;
          return (
            <text
              key={idx}
              x={p.x}
              y={height - 8}
              textAnchor="middle"
              className="fill-zinc-500 text-[10px]"
            >
              {formatDate(p.date + 'T00:00:00').replace(/, \d{4}$/, '')}
            </text>
          );
        })}
      </svg>

      {/* Floating Tooltip */}
      {hovered && (
        <div
          className="mt-2 sm:mt-0 sm:absolute sm:top-2 sm:right-3 bg-zinc-950/95 border border-zinc-700 rounded-xl p-3 shadow-2xl text-xs min-w-[210px] pointer-events-none"
        >
          <div className="flex items-center justify-between gap-4 border-b border-zinc-800 pb-1.5 mb-1.5">
            <span className="text-zinc-400">{formatDate(hovered.date + 'T00:00:00')}</span>
            <span className="font-semibold text-zinc-100 tabular-nums">
              {formatCents(hovered.projectedBalance, currency)}
            </span>
          </div>
          {hovered.items && hovered.items.length > 0 ? (
            <div className="space-y-1">
              {hovered.items.map((it, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2">
                  <span className="text-zinc-300 truncate max-w-[140px]">{it.description}</span>
                  <span
                    className={`tabular-nums font-medium ${it.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                  >
                    {it.type === 'income' ? '+' : '-'}
                    {formatCents(it.amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-zinc-500">No scheduled events on this date</div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Horizontal Bar / Progress Visualization for Category Breakdown vs Budgets.
 */
function CategoryBreakdownChart({ categories, budgets = [] }) {
  const budgetMap = useMemo(() => {
    const m = {};
    budgets.forEach((b) => {
      m[b.category] = b;
    });
    return m;
  }, [budgets]);

  const expenseRows = categories.filter((c) => c.expense > 0 || budgetMap[c.category]);
  const maxExpense = Math.max(1, ...expenseRows.map((c) => Math.max(c.expense, budgetMap[c.category]?.limit || 0)));

  if (expenseRows.length === 0) {
    return (
      <EmptyState
        icon={PieChart}
        title="No category spending yet"
        description="Record expenses or set monthly budgets to see your category breakdown."
      />
    );
  }

  return (
    <div className="space-y-4">
      {expenseRows.map((row) => {
        const budget = budgetMap[row.category];
        const limit = budget?.limit || 0;
        const pctOfLimit = limit > 0 ? Math.round((row.expense / limit) * 100) : null;
        const barWidth = limit > 0 ? Math.min(100, (row.expense / limit) * 100) : Math.min(100, (row.expense / maxExpense) * 100);
        const isOver = limit > 0 && row.expense > limit;
        const isNear = limit > 0 && !isOver && pctOfLimit >= 80;

        const barColor = isOver
          ? 'bg-rose-500'
          : isNear
            ? 'bg-amber-500'
            : limit > 0
              ? 'bg-emerald-500'
              : 'bg-indigo-500';

        return (
          <div key={row.category} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs gap-2">
              <div className="flex items-center gap-2">
                <span className="font-medium text-zinc-200">{capitalize(row.category)}</span>
                {isOver && <Badge variant="rose">Over budget ({pctOfLimit}%)</Badge>}
                {isNear && <Badge variant="amber">{pctOfLimit}% used</Badge>}
              </div>
              <div className="tabular-nums text-zinc-300">
                <span className="font-semibold text-zinc-100">{formatCents(row.expense)}</span>
                {limit > 0 && <span className="text-zinc-500"> / {formatCents(limit)}</span>}
              </div>
            </div>
            <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                style={{ width: `${barWidth}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION
// ============================================================================

export default function App() {
  // Navigation & UI state
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [apiMode, setApiMode] = useState('demo'); // 'demo' | 'live'
  const [healthStatus, setHealthStatus] = useState({ status: 'ok', checkedAt: new Date().toISOString() });
  const [toasts, setToasts] = useState([]);

  // Demo Store
  const demoStoreRef = useRef(null);
  if (!demoStoreRef.current) {
    demoStoreRef.current = createSeedData();
  }
  const [demoTick, setDemoTick] = useState(0);
  const triggerDemoRefresh = useCallback(() => setDemoTick((t) => t + 1), []);

  const api = useMemo(
    () => createLedgerService(apiMode, demoStoreRef, triggerDemoRefresh),
    [apiMode, triggerDemoRefresh]
  );

  // Toast helper
  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Core shared data
  const [accounts, setAccounts] = useState([]);
  const [projects, setProjects] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loadingCore, setLoadingCore] = useState(true);

  const loadCoreData = useCallback(async () => {
    setLoadingCore(true);
    try {
      const [accRes, projRes, txRes] = await Promise.all([
        api.listAccounts(),
        api.listProjects(),
        api.listTransactions({ page: 1, limit: 100 })
      ]);
      setAccounts(accRes?.data || []);
      setProjects(projRes?.data || []);
      setRecentTransactions(txRes?.data || []);
    } catch (err) {
      addToast(`Failed to load data: ${err.message}`, 'error');
    } finally {
      setLoadingCore(false);
    }
  }, [api, addToast]);

  // Health check
  const checkHealth = useCallback(async () => {
    try {
      const res = await api.getHealth();
      setHealthStatus({ status: res?.status || 'ok', checkedAt: res?.timestamp || new Date().toISOString() });
    } catch {
      setHealthStatus({ status: 'offline', checkedAt: new Date().toISOString() });
    }
  }, [api]);

  useEffect(() => {
    loadCoreData();
    checkHealth();
  }, [loadCoreData, checkHealth, demoTick]);

  // Confirmation modal state (replaces window.confirm)
  const [confirmState, setConfirmState] = useState({ open: false, title: '', message: '', onConfirm: null });
  const requestConfirm = (title, message, onConfirm) => {
    setConfirmState({ open: true, title, message, onConfirm });
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'accounts', label: 'Accounts', icon: Wallet },
    { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
    { id: 'budgets', label: 'Budgets & Reports', icon: PieChart },
    { id: 'projection', label: 'Cash Flow', icon: TrendingUp },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'insights', label: 'AI Insights', icon: Sparkles }
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewView
            api={api}
            accounts={accounts}
            projects={projects}
            transactions={recentTransactions}
            onNavigate={setActiveTab}
            addToast={addToast}
          />
        );
      case 'accounts':
        return (
          <AccountsView
            api={api}
            accounts={accounts}
            onRefresh={loadCoreData}
            addToast={addToast}
            requestConfirm={requestConfirm}
          />
        );
      case 'transactions':
        return (
          <TransactionsView
            api={api}
            accounts={accounts}
            projects={projects}
            onRefreshCore={loadCoreData}
            addToast={addToast}
            requestConfirm={requestConfirm}
            demoTick={demoTick}
          />
        );
      case 'budgets':
        return (
          <BudgetsView
            api={api}
            addToast={addToast}
            demoTick={demoTick}
          />
        );
      case 'projection':
        return (
          <ProjectionView
            api={api}
            accounts={accounts}
            projects={projects}
            addToast={addToast}
            requestConfirm={requestConfirm}
            demoTick={demoTick}
          />
        );
      case 'projects':
        return (
          <ProjectsView
            api={api}
            projects={projects}
            accounts={accounts}
            onRefresh={loadCoreData}
            addToast={addToast}
            requestConfirm={requestConfirm}
          />
        );
      case 'insights':
        return (
          <InsightsView
            api={api}
            transactions={recentTransactions}
            addToast={addToast}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col lg:flex-row font-sans antialiased">
      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-zinc-900/95 border-b border-zinc-800 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-950/50">
            <Landmark className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold tracking-tight text-zinc-100">Personal Ledger</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="p-2 rounded-xl bg-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${mobileMenuOpen ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden'
          } lg:sticky lg:top-0 lg:h-screen lg:flex flex-col w-64 shrink-0 bg-zinc-900/95 border-r border-zinc-800`}
      >
        <div className="p-5 flex items-center gap-3 border-b border-zinc-800/80">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-950/50">
            <Landmark className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-semibold text-sm tracking-tight text-zinc-100">Personal Ledger</div>
            <div className="text-[11px] text-zinc-500">Finance &amp; Cash Flow</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${active
                  ? 'bg-indigo-600/15 text-indigo-300 border border-indigo-500/30'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70 border border-transparent'
                  }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-indigo-400' : 'text-zinc-500'}`} />
                <span>{item.label}</span>
                {item.id === 'insights' && (
                  <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-md bg-violet-500/20 text-violet-300 font-semibold">
                    AI
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Demo / Live API Toggle & Health Indicator */}
        <div className="p-4 border-t border-zinc-800/80 space-y-3 bg-zinc-950/40">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400 flex items-center gap-1.5">
              {apiMode === 'demo' ? <Database className="w-3.5 h-3.5 text-indigo-400" /> : <Server className="w-3.5 h-3.5 text-emerald-400" />}
              Data Source
            </span>
            <button
              onClick={() => {
                const next = apiMode === 'demo' ? 'live' : 'demo';
                setApiMode(next);
                addToast(
                  next === 'live'
                    ? `Switched to Live API (${API_BASE_URL})`
                    : 'Switched to interactive Demo Mode',
                  'info'
                );
              }}
              className="text-[11px] font-medium px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition-colors cursor-pointer"
            >
              {apiMode === 'demo' ? 'Demo Mode' : 'Live API'}
            </button>
          </div>

          <div className="flex items-center justify-between text-[11px] text-zinc-500">
            <span className="flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${healthStatus.status === 'ok' ? 'bg-emerald-400' : 'bg-rose-500'
                  }`}
              />
              {apiMode === 'demo'
                ? 'Local Seed Active'
                : healthStatus.status === 'ok'
                  ? 'localhost:3000 OK'
                  : 'API Offline'}
            </span>
            <button
              onClick={checkHealth}
              className="hover:text-zinc-300 transition-colors cursor-pointer"
              title="Check /health"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
        {loadingCore && accounts.length === 0 ? (
          <div className="flex items-center justify-center py-24 text-zinc-400 gap-3">
            <RefreshCw className="w-5 h-5 animate-spin text-indigo-400" />
            <span className="text-sm">Loading Personal Ledger...</span>
          </div>
        ) : (
          renderContent()
        )}
      </main>

      {/* Global Confirmation Modal */}
      <Modal
        isOpen={confirmState.open}
        onClose={() => setConfirmState({ open: false, title: '', message: '', onConfirm: null })}
        title={confirmState.title}
        maxWidth="max-w-md"
      >
        <p className="text-sm text-zinc-300 leading-relaxed">{confirmState.message}</p>
        <div className="flex justify-end gap-2 mt-6">
          <Button
            variant="secondary"
            onClick={() => setConfirmState({ open: false, title: '', message: '', onConfirm: null })}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              const fn = confirmState.onConfirm;
              setConfirmState({ open: false, title: '', message: '', onConfirm: null });
              if (fn) await fn();
            }}
          >
            Confirm Delete
          </Button>
        </div>
      </Modal>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

// ============================================================================
// VIEW 1: OVERVIEW DASHBOARD
// ============================================================================

function OverviewView({ api, accounts, projects, transactions, onNavigate, addToast }) {
  const [asOfDate, setAsOfDate] = useState('');
  const [netWorthCents, setNetWorthCents] = useState(0);
  const [projectionData, setProjectionData] = useState([]);
  const [monthlyReport, setMonthlyReport] = useState({ data: [], summary: { totalIncome: 0, totalExpense: 0 } });
  const [budgets, setBudgets] = useState([]);

  const currentMonth = getCurrentMonthStr();

  // Calculate Net Worth (Real-time or Point-in-Time)
  useEffect(() => {
    let active = true;
    async function computeNetWorth() {
      if (!asOfDate) {
        const sum = accounts.reduce((acc, a) => acc + (a.currentBalance || 0), 0);
        if (active) setNetWorthCents(sum);
        return;
      }
      try {
        const iso = new Date(asOfDate + 'T23:59:59').toISOString();
        const results = await Promise.all(accounts.map((a) => api.getAccountBalance(a._id, iso)));
        const sum = results.reduce((acc, r) => acc + (r?.data?.balance || 0), 0);
        if (active) setNetWorthCents(sum);
      } catch (err) {
        addToast(`Failed to compute historical net worth: ${err.message}`, 'error');
      }
    }
    computeNetWorth();
    return () => {
      active = false;
    };
  }, [accounts, asOfDate, api, addToast]);

  // Load 90-day projection preview & monthly report
  useEffect(() => {
    let active = true;
    async function loadDashboardWidgets() {
      try {
        const [projRes, repRes, budRes] = await Promise.all([
          api.projectBalance('ALL', 90),
          api.getMonthlyCategories(currentMonth),
          api.listBudgets(currentMonth)
        ]);
        if (!active) return;
        setProjectionData(projRes?.data || []);
        setMonthlyReport(repRes || { data: [], summary: { totalIncome: 0, totalExpense: 0 } });
        setBudgets(budRes?.data || []);
      } catch {
        // Silent fallback on dashboard widgets
      }
    }
    loadDashboardWidgets();
    return () => {
      active = false;
    };
  }, [api, currentMonth, accounts]);

  const activeProjects = projects.filter((p) => p.status === 'active');
  const activeProjectsSpend = activeProjects.reduce((s, p) => s + (p.currentSpend || 0), 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Financial Overview</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Real-time balances, monthly cash flow, and project tracking.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="primary" onClick={() => onNavigate('insights')}>
            <Sparkles className="w-4 h-4" />
            Generate AI Insights
          </Button>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Net Worth"
          value={formatCents(netWorthCents)}
          subtitle={asOfDate ? `As of ${formatDate(asOfDate + 'T00:00:00')}` : `${accounts.length} active accounts`}
          icon={Wallet}
          accent="indigo"
          action={
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-zinc-500 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Point-in-time:
              </span>
              <input
                type="date"
                value={asOfDate}
                onChange={(e) => setAsOfDate(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-0.5 text-[11px] text-zinc-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
          }
        />

        <StatCard
          title={`Income (${currentMonth})`}
          value={formatCents(monthlyReport.summary?.totalIncome || 0)}
          subtitle="Total inflows this month"
          icon={ArrowUpRight}
          accent="emerald"
        />

        <StatCard
          title={`Expenses (${currentMonth})`}
          value={formatCents(monthlyReport.summary?.totalExpense || 0)}
          subtitle="Total outflows this month"
          icon={ArrowDownRight}
          accent="rose"
        />

        <StatCard
          title="Active Projects Spend"
          value={formatCents(activeProjectsSpend)}
          subtitle={`${activeProjects.length} active project(s)`}
          icon={FolderKanban}
          accent="amber"
        />
      </div>

      {/* Main Grid: 90-Day Projection + Top Categories */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-100">90-Day Cash Flow Projection</h2>
              <p className="text-xs text-zinc-400">Combined trajectory across all active accounts</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('projection')}>
              Explore <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          <ProjectionChart data={projectionData} height={240} />
        </div>

        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-100">Top Spending Categories</h2>
              <p className="text-xs text-zinc-400">{currentMonth} vs. monthly budgets</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('budgets')}>
              Budgets <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          <div className="flex-1">
            <CategoryBreakdownChart
              categories={(monthlyReport.data || []).slice(0, 5)}
              budgets={budgets}
            />
          </div>
        </div>
      </div>

      {/* Bottom Grid: Active Projects + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Projects */}
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-zinc-100">Active Projects</h2>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('projects')}>
              View all <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          {activeProjects.length === 0 ? (
            <EmptyState icon={FolderKanban} title="No active projects" description="Create a project to track remodeling, travel, or special goals." />
          ) : (
            <div className="space-y-4">
              {activeProjects.map((p) => {
                const pct = p.budget ? Math.min(100, Math.round(((p.currentSpend || 0) / p.budget) * 100)) : 0;
                return (
                  <div key={p._id} className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-zinc-100">{p.name}</span>
                      <span className="text-xs tabular-nums text-zinc-400">
                        <strong className="text-zinc-100">{formatCents(p.currentSpend || 0)}</strong>
                        {p.budget ? ` / ${formatCents(p.budget)}` : ''}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${pct > 95 ? 'bg-rose-500' : 'bg-indigo-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-500">
                      <span>{p.transactionCount || 0} linked transactions</span>
                      <span>{pct}% of budget</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-zinc-100">Recent Transactions</h2>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('transactions')}>
              View all <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          <div className="divide-y divide-zinc-800/80">
            {transactions.slice(0, 6).map((tx) => (
              <div key={tx._id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-zinc-200 truncate">
                    {tx.merchant || tx.description}
                  </div>
                  <div className="text-xs text-zinc-500 flex items-center gap-2">
                    <span>{formatDate(tx.occurredAt)}</span>
                    <span>•</span>
                    <span>{capitalize(tx.category)}</span>
                  </div>
                </div>
                <div
                  className={`text-sm font-semibold tabular-nums shrink-0 ${tx.type === 'income'
                    ? 'text-emerald-400'
                    : tx.type === 'transfer'
                      ? 'text-indigo-400'
                      : 'text-zinc-100'
                    }`}
                >
                  {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                  {formatCents(tx.amount)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// VIEW 2: ACCOUNTS & POINT-IN-TIME BALANCE
// ============================================================================

function AccountsView({ api, accounts, onRefresh, addToast, requestConfirm }) {
  const [pointInTime, setPointInTime] = useState('');
  const [historicalBalances, setHistoricalBalances] = useState({});
  const [loadingBalances, setLoadingBalances] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [form, setForm] = useState({
    name: '',
    type: 'checking',
    currency: 'USD',
    openingBalance: 0,
    notes: ''
  });

  // Fetch historical balances whenever pointInTime changes
  useEffect(() => {
    let active = true;
    async function fetchBalances() {
      if (!pointInTime) {
        setHistoricalBalances({});
        return;
      }
      setLoadingBalances(true);
      try {
        const iso = new Date(pointInTime).toISOString();
        const entries = await Promise.all(
          accounts.map(async (a) => {
            const res = await api.getAccountBalance(a._id, iso);
            return [a._id, res?.data];
          })
        );
        if (active) setHistoricalBalances(Object.fromEntries(entries));
      } catch (err) {
        addToast(`Balance lookup failed: ${err.message}`, 'error');
      } finally {
        if (active) setLoadingBalances(false);
      }
    }
    fetchBalances();
    return () => {
      active = false;
    };
  }, [pointInTime, accounts, api, addToast]);

  const applyPreset = (daysAgo) => {
    if (daysAgo === 0) {
      setPointInTime('');
      return;
    }
    const d = new Date();
    if (daysAgo === 'monthStart') {
      d.setDate(1);
      d.setHours(0, 0, 0, 0);
    } else {
      d.setDate(d.getDate() - daysAgo);
    }
    setPointInTime(toDateTimeLocalValue(d.toISOString()));
  };

  const openCreate = () => {
    setEditingAccount(null);
    setForm({ name: '', type: 'checking', currency: 'USD', openingBalance: 0, notes: '' });
    setModalOpen(true);
  };

  const openEdit = (acc) => {
    setEditingAccount(acc);
    setForm({
      name: acc.name,
      type: acc.type,
      currency: acc.currency,
      openingBalance: acc.openingBalance,
      notes: acc.notes || ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingAccount) {
        await api.updateAccount(editingAccount._id, {
          name: form.name,
          type: form.type,
          openingBalance: form.openingBalance,
          notes: form.notes
        });
        addToast('Account updated successfully', 'success');
      } else {
        await api.createAccount(form);
        addToast('Account created successfully', 'success');
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDelete = (acc) => {
    requestConfirm(
      'Delete Account',
      `Are you sure you want to archive "${acc.name}"? This performs a soft delete.`,
      async () => {
        try {
          await api.deleteAccount(acc._id);
          addToast('Account deleted', 'success');
          onRefresh();
        } catch (err) {
          addToast(err.message, 'error');
        }
      }
    );
  };

  const getAccountIcon = (type) => {
    switch (type) {
      case 'credit':
        return CreditCard;
      case 'savings':
        return Landmark;
      case 'investment':
        return TrendingUp;
      case 'wallet':
        return Banknote;
      case 'loan':
        return Building2;
      default:
        return Wallet;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Accounts</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Manage bank accounts, cards, wallets, and inspect point-in-time balances.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> New Account
        </Button>
      </div>

      {/* Point-in-Time Balance Explorer */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-zinc-100">Point-in-Time Balance Explorer</div>
            <div className="text-xs text-zinc-400">
              {pointInTime
                ? `Showing historical balances as of ${new Date(pointInTime).toLocaleString()}`
                : 'Showing real-time current balances'}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={!pointInTime ? 'primary' : 'secondary'} size="sm" onClick={() => applyPreset(0)}>
            Now
          </Button>
          <Button variant="secondary" size="sm" onClick={() => applyPreset(7)}>
            7d ago
          </Button>
          <Button variant="secondary" size="sm" onClick={() => applyPreset(30)}>
            30d ago
          </Button>
          <Button variant="secondary" size="sm" onClick={() => applyPreset('monthStart')}>
            Start of Month
          </Button>
          <input
            type="datetime-local"
            value={pointInTime}
            onChange={(e) => setPointInTime(e.target.value)}
            className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Accounts Grid */}
      {accounts.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No accounts yet"
          description="Create your first checking, savings, or credit card account."
          action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> Create Account</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {accounts.map((acc) => {
            const Icon = getAccountIcon(acc.type);
            const hist = historicalBalances[acc._id];
            const displayedBalance = pointInTime && hist ? hist.balance : acc.currentBalance;
            const isNegative = displayedBalance < 0;

            return (
              <div
                key={acc._id}
                className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-zinc-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2.5 rounded-xl bg-zinc-800/90 text-indigo-400 border border-zinc-700/60">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-zinc-100 truncate">{acc.name}</h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Badge variant="zinc">{capitalize(acc.type)}</Badge>
                        <Badge variant="indigo">{acc.currency}</Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(acc)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                      title="Edit account"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(acc)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 cursor-pointer"
                      title="Delete account"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="text-xs text-zinc-500 mb-0.5">
                    {pointInTime ? 'Historical Balance' : 'Current Balance'}
                  </div>
                  <div
                    className={`text-2xl font-semibold tabular-nums tracking-tight ${loadingBalances
                      ? 'opacity-50'
                      : isNegative
                        ? 'text-rose-400'
                        : 'text-emerald-400'
                      }`}
                  >
                    {formatCents(displayedBalance, acc.currency)}
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500">
                  <span>Opening: {formatCents(acc.openingBalance, acc.currency)}</span>
                  {acc.notes && <span className="truncate max-w-[160px]" title={acc.notes}>{acc.notes}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Account Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingAccount ? 'Edit Account' : 'Create New Account'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Account Name</label>
            <input
              type="text"
              required
              maxLength={255}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Primary Checking"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Account Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t} value={t}>{capitalize(t)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Currency</label>
              <select
                value={form.currency}
                disabled={Boolean(editingAccount)}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Opening Balance</label>
            <CurrencyInput
              valueCents={form.openingBalance}
              onChangeCents={(val) => setForm({ ...form, openingBalance: val })}
              currency={form.currency}
              allowNegative
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Optional account details..."
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingAccount ? 'Save Changes' : 'Create Account'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// VIEW 3: TRANSACTIONS
// ============================================================================

function TransactionsView({ api, accounts, projects, onRefreshCore, addToast, requestConfirm, demoTick }) {
  const [filters, setFilters] = useState({
    accountId: '',
    type: '',
    category: '',
    projectId: '',
    startDate: '',
    endDate: '',
    search: '',
    page: 1,
    limit: 15
  });

  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15 });
  const [loading, setLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [form, setForm] = useState({
    accountId: '',
    amount: 0,
    type: 'expense',
    category: 'groceries',
    occurredAt: toDateTimeLocalValue(new Date().toISOString()),
    description: '',
    merchant: '',
    projectId: '',
    notes: '',
    isReconciled: false
  });

  const accountMap = useMemo(() => Object.fromEntries(accounts.map((a) => [a._id, a])), [accounts]);
  const projectMap = useMemo(() => Object.fromEntries(projects.map((p) => [p._id, p])), [projects]);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listTransactions({
        accountId: filters.accountId || undefined,
        type: filters.type || undefined,
        category: filters.category || undefined,
        projectId: filters.projectId || undefined,
        startDate: filters.startDate ? new Date(filters.startDate + 'T00:00:00').toISOString() : undefined,
        endDate: filters.endDate ? new Date(filters.endDate + 'T23:59:59').toISOString() : undefined,
        page: filters.page,
        limit: filters.limit
      });
      setTransactions(res?.data || []);
      setPagination(res?.pagination || { total: 0, page: 1, limit: filters.limit });
    } catch (err) {
      addToast(`Failed to load transactions: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  }, [api, filters.accountId, filters.type, filters.category, filters.projectId, filters.startDate, filters.endDate, filters.page, filters.limit, addToast]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions, demoTick]);

  const displayedTransactions = useMemo(() => {
    if (!filters.search.trim()) return transactions;
    const q = filters.search.toLowerCase();
    return transactions.filter(
      (t) =>
        (t.description || '').toLowerCase().includes(q) ||
        (t.merchant || '').toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q)
    );
  }, [transactions, filters.search]);

  const openCreate = () => {
    setEditingTx(null);
    setForm({
      accountId: accounts[0]?._id || '',
      amount: 0,
      type: 'expense',
      category: 'groceries',
      occurredAt: toDateTimeLocalValue(new Date().toISOString()),
      description: '',
      merchant: '',
      projectId: '',
      notes: '',
      isReconciled: false
    });
    setModalOpen(true);
  };

  const openEdit = (tx) => {
    setEditingTx(tx);
    setForm({
      accountId: tx.accountId,
      amount: tx.amount,
      type: tx.type,
      category: tx.category,
      occurredAt: toDateTimeLocalValue(tx.occurredAt),
      description: tx.description,
      merchant: tx.merchant || '',
      projectId: tx.projectId || '',
      notes: tx.notes || '',
      isReconciled: Boolean(tx.isReconciled)
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.amount < 1) {
      addToast('Amount must be greater than 0', 'warning');
      return;
    }
    const payload = {
      accountId: form.accountId,
      amount: form.amount,
      type: form.type,
      category: form.category,
      occurredAt: new Date(form.occurredAt).toISOString(),
      description: form.description,
      merchant: form.merchant || undefined,
      projectId: form.projectId || undefined,
      notes: form.notes || undefined,
      isReconciled: form.isReconciled
    };
    try {
      if (editingTx) {
        const { accountId, ...updatePayload } = payload;
        await api.updateTransaction(editingTx._id, updatePayload);
        addToast('Transaction updated', 'success');
      } else {
        await api.createTransaction(payload);
        addToast('Transaction recorded', 'success');
      }
      setModalOpen(false);
      fetchTransactions();
      onRefreshCore();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const toggleReconciled = async (tx) => {
    try {
      await api.updateTransaction(tx._id, { isReconciled: !tx.isReconciled });
      fetchTransactions();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDelete = (tx) => {
    requestConfirm(
      'Delete Transaction',
      `Delete "${tx.description}" (${formatCents(tx.amount)})? This cannot be undone.`,
      async () => {
        try {
          await api.deleteTransaction(tx._id);
          addToast('Transaction deleted', 'success');
          fetchTransactions();
          onRefreshCore();
        } catch (err) {
          addToast(err.message, 'error');
        }
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Transactions</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Filter, reconcile, and categorize all income, expenses, and transfers.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> Add Transaction
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search merchant or description..."
              className="w-full pl-9 pr-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={filters.accountId}
            onChange={(e) => setFilters({ ...filters, accountId: e.target.value, page: 1 })}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Accounts</option>
            {accounts.map((a) => (
              <option key={a._id} value={a._id}>{a.name}</option>
            ))}
          </select>

          <select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value, page: 1 })}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Types</option>
            {TRANSACTION_TYPES.map((t) => (
              <option key={t} value={t}>{capitalize(t)}</option>
            ))}
          </select>

          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{capitalize(c)}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 items-center">
          <select
            value={filters.projectId}
            onChange={(e) => setFilters({ ...filters, projectId: e.target.value, page: 1 })}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>{p.name}</option>
            ))}
          </select>

          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value, page: 1 })}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
            title="Start Date"
          />

          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value, page: 1 })}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
            title="End Date"
          />

          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setFilters({
                accountId: '',
                type: '',
                category: '',
                projectId: '',
                startDate: '',
                endDate: '',
                search: '',
                page: 1,
                limit: 15
              })
            }
          >
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 sm:p-5 overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-sm text-zinc-400">Loading transactions...</div>
        ) : displayedTransactions.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title="No matching transactions"
            description="Try adjusting your filters or add a new transaction."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-500">
                    <th className="py-2.5 px-2 w-10 text-center">Rec</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Merchant / Description</th>
                    <th className="py-2.5 px-3">Account</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Project</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70 text-sm">
                  {displayedTransactions.map((tx) => {
                    const acc = accountMap[tx.accountId];
                    const proj = tx.projectId ? projectMap[tx.projectId] : null;
                    return (
                      <tr key={tx._id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="py-3 px-2 text-center">
                          <button
                            onClick={() => toggleReconciled(tx)}
                            className="text-zinc-500 hover:text-emerald-400 transition-colors cursor-pointer"
                            title={tx.isReconciled ? 'Reconciled' : 'Mark reconciled'}
                          >
                            {tx.isReconciled ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" />
                            ) : (
                              <Circle className="w-4 h-4 mx-auto" />
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-3 text-xs text-zinc-400 whitespace-nowrap">
                          {formatDate(tx.occurredAt)}
                        </td>
                        <td className="py-3 px-3 min-w-[180px]">
                          <div className="font-medium text-zinc-100">{tx.merchant || tx.description}</div>
                          {tx.merchant && <div className="text-xs text-zinc-500 truncate max-w-[240px]">{tx.description}</div>}
                        </td>
                        <td className="py-3 px-3 text-xs text-zinc-300 whitespace-nowrap">
                          {acc?.name || '—'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <Badge variant={tx.type === 'income' ? 'emerald' : tx.type === 'transfer' ? 'indigo' : 'zinc'}>
                            {capitalize(tx.category)}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {proj ? <Badge variant="violet">{proj.name}</Badge> : <span className="text-zinc-600 text-xs">—</span>}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-semibold tabular-nums whitespace-nowrap ${tx.type === 'income'
                            ? 'text-emerald-400'
                            : tx.type === 'transfer'
                              ? 'text-indigo-400'
                              : 'text-zinc-100'
                            }`}
                        >
                          {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                          {formatCents(tx.amount, acc?.currency || 'USD')}
                        </td>
                        <td className="py-3 px-2 text-right whitespace-nowrap">
                          <button
                            onClick={() => openEdit(tx)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(tx)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              page={pagination.page}
              limit={pagination.limit}
              total={pagination.total}
              onPageChange={(p) => setFilters({ ...filters, page: p })}
            />
          </>
        )}
      </div>

      {/* Create / Edit Transaction Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTx ? 'Edit Transaction' : 'Record Transaction'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Account</label>
              <select
                required
                disabled={Boolean(editingTx)}
                value={form.accountId}
                onChange={(e) => setForm({ ...form, accountId: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
              >
                {accounts.map((a) => (
                  <option key={a._id} value={a._id}>{a.name} ({a.currency})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
              >
                {TRANSACTION_TYPES.map((t) => (
                  <option key={t} value={t}>{capitalize(t)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Amount</label>
              <CurrencyInput
                valueCents={form.amount}
                onChangeCents={(val) => setForm({ ...form, amount: val })}
                currency={accountMap[form.accountId]?.currency || 'USD'}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{capitalize(c)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Merchant</label>
              <input
                type="text"
                maxLength={255}
                value={form.merchant}
                onChange={(e) => setForm({ ...form, merchant: e.target.value })}
                placeholder="e.g., Whole Foods"
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Date &amp; Time</label>
              <input
                type="datetime-local"
                required
                value={form.occurredAt}
                onChange={(e) => setForm({ ...form, occurredAt: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Description</label>
            <input
              type="text"
              required
              maxLength={500}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brief description of transaction"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Project (Optional)</label>
            <select
              value={form.projectId}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
            >
              <option value="">None</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isReconciled}
              onChange={(e) => setForm({ ...form, isReconciled: e.target.checked })}
              className="rounded border-zinc-700 bg-zinc-950 text-indigo-500 focus:ring-indigo-500"
            />
            Mark as reconciled with bank statement
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingTx ? 'Save Changes' : 'Save Transaction'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// VIEW 4: BUDGETS & MONTHLY CATEGORY REPORTS
// ============================================================================

function BudgetsView({ api, addToast, demoTick }) {
  const [month, setMonth] = useState(getCurrentMonthStr());
  const [budgets, setBudgets] = useState([]);
  const [report, setReport] = useState({ data: [], summary: { totalIncome: 0, totalExpense: 0, categories: 0 } });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ month: getCurrentMonthStr(), category: 'groceries', limit: 50000, notes: '' });

  const loadData = useCallback(async () => {
    try {
      const [budRes, repRes] = await Promise.all([
        api.listBudgets(month),
        api.getMonthlyCategories(month)
      ]);
      setBudgets(budRes?.data || []);
      setReport(repRes || { data: [], summary: { totalIncome: 0, totalExpense: 0, categories: 0 } });
    } catch (err) {
      addToast(`Failed to load monthly report: ${err.message}`, 'error');
    }
  }, [api, month, addToast]);

  useEffect(() => {
    loadData();
  }, [loadData, demoTick]);

  const handleCreateBudget = async (e) => {
    e.preventDefault();
    if (form.limit < 1) {
      addToast('Budget limit must be greater than 0', 'warning');
      return;
    }
    try {
      await api.createBudget({ ...form, month });
      addToast(`Budget saved for ${capitalize(form.category)}`, 'success');
      setModalOpen(false);
      loadData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const netSavings = (report.summary?.totalIncome || 0) - (report.summary?.totalExpense || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Budgets &amp; Monthly Reports</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Track monthly expenses classified by category against your spending limits.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3.5 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
          />
          <Button onClick={() => { setForm({ month, category: 'groceries', limit: 50000, notes: '' }); setModalOpen(true); }}>
            <Plus className="w-4 h-4" /> Set Budget
          </Button>
        </div>
      </div>

      {/* Monthly Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Monthly Income"
          value={formatCents(report.summary?.totalIncome || 0)}
          subtitle={`Month: ${month}`}
          icon={ArrowUpRight}
          accent="emerald"
        />
        <StatCard
          title="Monthly Expenses"
          value={formatCents(report.summary?.totalExpense || 0)}
          subtitle={`${report.summary?.categories || 0} active categories`}
          icon={ArrowDownRight}
          accent="rose"
        />
        <StatCard
          title="Net Savings"
          value={formatCents(netSavings, 'USD', true)}
          subtitle={netSavings >= 0 ? 'Positive monthly cash flow' : 'Spending exceeded income'}
          icon={PieChart}
          accent={netSavings >= 0 ? 'emerald' : 'rose'}
        />
      </div>

      {/* Category Breakdown Chart & Detailed Table */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <h2 className="text-base font-semibold text-zinc-100 mb-4">Spending vs. Budget Limits</h2>
          <CategoryBreakdownChart categories={report.data || []} budgets={budgets} />
        </div>

        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <h2 className="text-base font-semibold text-zinc-100 mb-4">Category Ledger ({month})</h2>
          {(report.data || []).length === 0 ? (
            <EmptyState icon={PieChart} title="No transactions in this month" description="Select another month or record transactions." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-500">
                    <th className="py-2 px-2">Category</th>
                    <th className="py-2 px-2 text-right">Income</th>
                    <th className="py-2 px-2 text-right">Expense</th>
                    <th className="py-2 px-2 text-right">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {report.data.map((row) => (
                    <tr key={row.category} className="hover:bg-zinc-800/30">
                      <td className="py-2.5 px-2 font-medium text-zinc-200">{capitalize(row.category)}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-emerald-400">
                        {row.income > 0 ? formatCents(row.income) : '—'}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-rose-400">
                        {row.expense > 0 ? formatCents(row.expense) : '—'}
                      </td>
                      <td className={`py-2.5 px-2 text-right tabular-nums font-semibold ${row.net >= 0 ? 'text-emerald-400' : 'text-zinc-200'}`}>
                        {formatCents(row.net, 'USD', true)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create Budget Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={`Set Budget (${month})`}>
        <form onSubmit={handleCreateBudget} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{capitalize(c)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Monthly Limit</label>
            <CurrencyInput
              valueCents={form.limit}
              onChangeCents={(val) => setForm({ ...form, limit: val })}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Notes</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Optional notes"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Budget</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// VIEW 5: SCHEDULED ITEMS & CASH FLOW PROJECTION
// ============================================================================

function ProjectionView({ api, accounts, projects, addToast, requestConfirm, demoTick }) {
  const [selectedAccountId, setSelectedAccountId] = useState('ALL');
  const [days, setDays] = useState(90);
  const [includeInactive, setIncludeInactive] = useState(false);

  const [projection, setProjection] = useState({ data: [], summary: {} });
  const [scheduledItems, setScheduledItems] = useState([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    accountId: '',
    description: '',
    amount: 0,
    type: 'bill',
    category: 'utilities',
    startDate: toDateInputValue(new Date().toISOString()),
    nextOccurrence: toDateInputValue(daysFromNowISO(7)),
    recurrence: 'monthly',
    projectId: '',
    notes: '',
    isActive: true
  });

  const accountMap = useMemo(() => Object.fromEntries(accounts.map((a) => [a._id, a])), [accounts]);

  const loadProjectionData = useCallback(async () => {
    try {
      const [projRes, itemsRes] = await Promise.all([
        api.projectBalance(selectedAccountId, days),
        api.listScheduledItems({
          accountId: selectedAccountId === 'ALL' ? undefined : selectedAccountId,
          includeInactive
        })
      ]);
      setProjection(projRes || { data: [], summary: {} });
      setScheduledItems(itemsRes?.data || []);
    } catch (err) {
      addToast(`Failed to load projection: ${err.message}`, 'error');
    }
  }, [api, selectedAccountId, days, includeInactive, addToast]);

  useEffect(() => {
    loadProjectionData();
  }, [loadProjectionData, demoTick]);

  const openCreate = () => {
    setEditingItem(null);
    setForm({
      accountId: selectedAccountId !== 'ALL' ? selectedAccountId : accounts[0]?._id || '',
      description: '',
      amount: 0,
      type: 'bill',
      category: 'utilities',
      startDate: toDateInputValue(new Date().toISOString()),
      nextOccurrence: toDateInputValue(daysFromNowISO(7)),
      recurrence: 'monthly',
      projectId: '',
      notes: '',
      isActive: true
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      accountId: item.accountId,
      description: item.description,
      amount: item.amount,
      type: item.type,
      category: item.category || 'other',
      startDate: toDateInputValue(item.startDate),
      nextOccurrence: toDateInputValue(item.nextOccurrence),
      recurrence: item.recurrence,
      projectId: item.projectId || '',
      notes: item.notes || '',
      isActive: item.isActive !== false
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.amount < 1) {
      addToast('Amount must be greater than 0', 'warning');
      return;
    }
    const payload = {
      accountId: form.accountId,
      description: form.description,
      amount: form.amount,
      type: form.type,
      category: form.category,
      startDate: new Date(form.startDate + 'T09:00:00').toISOString(),
      nextOccurrence: new Date(form.nextOccurrence + 'T09:00:00').toISOString(),
      recurrence: form.recurrence,
      projectId: form.projectId || undefined,
      notes: form.notes || undefined,
      isActive: form.isActive
    };
    try {
      if (editingItem) {
        const { accountId, ...updatePayload } = payload;
        await api.updateScheduledItem(editingItem._id, updatePayload);
        addToast('Scheduled item updated', 'success');
      } else {
        await api.createScheduledItem(payload);
        addToast('Scheduled item created', 'success');
      }
      setModalOpen(false);
      loadProjectionData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDelete = (item) => {
    requestConfirm(
      'Delete Scheduled Item',
      `Remove "${item.description}" from your future cash flow schedule?`,
      async () => {
        try {
          await api.deleteScheduledItem(item._id);
          addToast('Scheduled item deleted', 'success');
          loadProjectionData();
        } catch (err) {
          addToast(err.message, 'error');
        }
      }
    );
  };

  const selectedCurrency =
    selectedAccountId === 'ALL' ? 'USD' : accountMap[selectedAccountId]?.currency || 'USD';

  const upcomingEvents = (projection.data || []).filter((pt) => pt.items && pt.items.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Cash Flow &amp; Projections</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Forecast future balances using recurring bills, paychecks, and upcoming one-time items.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> Add Scheduled Item
        </Button>
      </div>

      {/* Controls */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Accounts Combined</option>
            {accounts.map((a) => (
              <option key={a._id} value={a._id}>{a.name} ({a.currency})</option>
            ))}
          </select>

          <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded-xl p-1">
            {[30, 60, 90, 180, 365].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${days === d ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-zinc-400">
          {upcomingEvents.length} projected balance-changing day(s) in next {days} days
        </div>
      </div>

      {/* Interactive Chart */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-zinc-100">Projected Balance Trajectory</h2>
          {projection.data?.length > 0 && (
            <div className="text-xs text-zinc-400">
              End Balance:{' '}
              <strong className="text-zinc-100 tabular-nums">
                {formatCents(projection.data[projection.data.length - 1].projectedBalance, selectedCurrency)}
              </strong>
            </div>
          )}
        </div>
        <ProjectionChart data={projection.data} currency={selectedCurrency} height={280} />
      </div>

      {/* Scheduled Items Manager + Upcoming Events */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-zinc-100">Scheduled Items</h2>
            <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
                className="rounded border-zinc-700 bg-zinc-950 text-indigo-500"
              />
              Show inactive
            </label>
          </div>

          {scheduledItems.length === 0 ? (
            <EmptyState icon={Repeat} title="No scheduled items" description="Add recurring income or bills to project your balance." />
          ) : (
            <div className="divide-y divide-zinc-800/80">
              {scheduledItems.map((item) => {
                const acc = accountMap[item.accountId];
                return (
                  <div key={item._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium ${item.isActive === false ? 'text-zinc-500 line-through' : 'text-zinc-100'}`}>
                          {item.description}
                        </span>
                        <Badge variant={item.type === 'income' ? 'emerald' : item.type === 'bill' ? 'rose' : 'indigo'}>
                          {capitalize(item.type)}
                        </Badge>
                        <Badge variant="zinc">{capitalize(item.recurrence)}</Badge>
                      </div>
                      <div className="text-xs text-zinc-500 mt-0.5">
                        {acc?.name || 'Account'} • Next: {formatDate(item.nextOccurrence)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-sm font-semibold tabular-nums ${item.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                      >
                        {item.type === 'income' ? '+' : '-'}
                        {formatCents(item.amount, acc?.currency || 'USD')}
                      </span>
                      <button
                        onClick={() => openEdit(item)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Chronological Upcoming Events */}
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <h2 className="text-base font-semibold text-zinc-100 mb-4">Upcoming Events</h2>
          {upcomingEvents.length === 0 ? (
            <p className="text-xs text-zinc-500">No upcoming events in this window.</p>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {upcomingEvents.slice(0, 15).map((ev) => (
                <div key={ev.date} className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800/80 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-300">{formatDate(ev.date + 'T00:00:00')}</span>
                    <span className="tabular-nums text-zinc-400">
                      Bal: <strong className="text-zinc-100">{formatCents(ev.projectedBalance, selectedCurrency)}</strong>
                    </span>
                  </div>
                  {ev.items.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="text-zinc-400 truncate max-w-[170px]">{it.description}</span>
                      <span className={`tabular-nums font-medium ${it.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {it.type === 'income' ? '+' : '-'}{formatCents(it.amount, selectedCurrency)}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Scheduled Item Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Scheduled Item' : 'New Scheduled Item'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Account</label>
              <select
                required
                disabled={Boolean(editingItem)}
                value={form.accountId}
                onChange={(e) => setForm({ ...form, accountId: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 disabled:opacity-50"
              >
                {accounts.map((a) => (
                  <option key={a._id} value={a._id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
              >
                {SCHEDULED_TYPES.map((t) => (
                  <option key={t} value={t}>{capitalize(t)}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Description</label>
            <input
              type="text"
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="e.g., Monthly Rent or Biweekly Salary"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Amount</label>
              <CurrencyInput
                valueCents={form.amount}
                onChangeCents={(val) => setForm({ ...form, amount: val })}
                currency={accountMap[form.accountId]?.currency || 'USD'}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Recurrence</label>
              <select
                value={form.recurrence}
                onChange={(e) => setForm({ ...form, recurrence: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
              >
                {RECURRENCES.map((r) => (
                  <option key={r} value={r}>{capitalize(r)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Start Date</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Next Occurrence</label>
              <input
                type="date"
                required
                value={form.nextOccurrence}
                onChange={(e) => setForm({ ...form, nextOccurrence: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="rounded border-zinc-700 bg-zinc-950 text-indigo-500"
            />
            Active in cash flow projections
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingItem ? 'Save Changes' : 'Create Item'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// VIEW 6: PROJECTS
// ============================================================================

function ProjectsView({ api, projects, accounts, onRefresh, addToast, requestConfirm }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProj, setEditingProj] = useState(null);
  const [detailProject, setDetailProject] = useState(null);
  const [detailTxs, setDetailTxs] = useState([]);
  const [conflictBanner, setConflictBanner] = useState('');

  const [form, setForm] = useState({
    name: '',
    description: '',
    budget: 0,
    status: 'active',
    startDate: toDateInputValue(new Date().toISOString()),
    endDate: '',
    notes: ''
  });

  const openCreate = () => {
    setEditingProj(null);
    setForm({
      name: '',
      description: '',
      budget: 500000,
      status: 'active',
      startDate: toDateInputValue(new Date().toISOString()),
      endDate: '',
      notes: ''
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingProj(p);
    setForm({
      name: p.name,
      description: p.description || '',
      budget: p.budget || 0,
      status: p.status || 'active',
      startDate: toDateInputValue(p.startDate),
      endDate: toDateInputValue(p.endDate),
      notes: p.notes || ''
    });
    setModalOpen(true);
  };

  const openDetail = async (p) => {
    setDetailProject(p);
    try {
      const res = await api.listTransactions({ projectId: p._id, limit: 100 });
      setDetailTxs(res?.data || []);
    } catch {
      setDetailTxs([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      description: form.description || undefined,
      budget: form.budget > 0 ? form.budget : undefined,
      status: form.status,
      startDate: new Date(form.startDate + 'T00:00:00').toISOString(),
      endDate: form.endDate ? new Date(form.endDate + 'T00:00:00').toISOString() : undefined,
      notes: form.notes || undefined
    };
    try {
      if (editingProj) {
        await api.updateProject(editingProj._id, payload);
        addToast('Project updated', 'success');
      } else {
        await api.createProject(payload);
        addToast('Project created', 'success');
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDelete = (p) => {
    setConflictBanner('');
    requestConfirm(
      'Delete Project',
      `Attempt to delete "${p.name}"? Note: Projects with linked transactions cannot be deleted.`,
      async () => {
        try {
          await api.deleteProject(p._id);
          addToast('Project deleted', 'success');
          onRefresh();
        } catch (err) {
          if (err.status === 409) {
            setConflictBanner(err.message);
            addToast(err.message, 'warning');
          } else {
            addToast(err.message, 'error');
          }
        }
      }
    );
  };

  const statusBadge = (status) => {
    switch (status) {
      case 'active':
        return <Badge variant="emerald">Active</Badge>;
      case 'completed':
        return <Badge variant="indigo">Completed</Badge>;
      case 'paused':
        return <Badge variant="amber">Paused</Badge>;
      default:
        return <Badge variant="zinc">Archived</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Projects</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Track dedicated budgets and expenses for initiatives like remodeling or travel.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> New Project
        </Button>
      </div>

      {conflictBanner && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1">{conflictBanner}</div>
          <button onClick={() => setConflictBanner('')} className="text-amber-400 hover:text-amber-200 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create a project to group related expenses and monitor budget progress."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((p) => {
            const pct = p.budget ? Math.min(100, Math.round(((p.currentSpend || 0) / p.budget) * 100)) : 0;
            const isOver = p.budget && (p.currentSpend || 0) > p.budget;

            return (
              <div
                key={p._id}
                className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-zinc-700 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      onClick={() => openDetail(p)}
                      className="text-left font-semibold text-base text-zinc-100 hover:text-indigo-400 transition-colors cursor-pointer"
                    >
                      {p.name}
                    </button>
                    {statusBadge(p.status)}
                  </div>
                  {p.description && <p className="text-xs text-zinc-400 line-clamp-2">{p.description}</p>}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Spent</span>
                    <span className="tabular-nums">
                      <strong className={isOver ? 'text-rose-400' : 'text-zinc-100'}>
                        {formatCents(p.currentSpend || 0)}
                      </strong>
                      {p.budget ? <span className="text-zinc-500"> / {formatCents(p.budget)}</span> : null}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isOver ? 'bg-rose-500' : 'bg-indigo-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-500">
                    <span>{formatDate(p.startDate)}{p.endDate ? ` → ${formatDate(p.endDate)}` : ''}</span>
                    <span>{p.transactionCount || 0} txns</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                  <Button variant="ghost" size="sm" onClick={() => openDetail(p)}>
                    View Transactions
                  </Button>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(p)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(p)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Project Detail Modal */}
      <Modal
        isOpen={Boolean(detailProject)}
        onClose={() => setDetailProject(null)}
        title={detailProject?.name || 'Project Details'}
        subtitle={detailProject?.description}
        maxWidth="max-w-2xl"
      >
        {detailProject && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                <div className="text-[11px] text-zinc-500">Total Spend</div>
                <div className="text-lg font-semibold text-zinc-100 tabular-nums mt-0.5">
                  {formatCents(detailProject.currentSpend || 0)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                <div className="text-[11px] text-zinc-500">Target Budget</div>
                <div className="text-lg font-semibold text-zinc-100 tabular-nums mt-0.5">
                  {detailProject.budget ? formatCents(detailProject.budget) : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                <div className="text-[11px] text-zinc-500">Transactions</div>
                <div className="text-lg font-semibold text-zinc-100 tabular-nums mt-0.5">
                  {detailTxs.length}
                </div>
              </div>
            </div>

            <div className="divide-y divide-zinc-800/80 max-h-80 overflow-y-auto">
              {detailTxs.length === 0 ? (
                <p className="text-xs text-zinc-500 py-6 text-center">No transactions linked to this project yet.</p>
              ) : (
                detailTxs.map((tx) => (
                  <div key={tx._id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <div className="font-medium text-zinc-200">{tx.merchant || tx.description}</div>
                      <div className="text-xs text-zinc-500">{formatDate(tx.occurredAt)} • {capitalize(tx.category)}</div>
                    </div>
                    <div className="font-semibold tabular-nums text-zinc-100">{formatCents(tx.amount)}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Project Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProj ? 'Edit Project' : 'New Project'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Project Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., House Remodeling"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Target Budget</label>
              <CurrencyInput
                valueCents={form.budget}
                onChangeCents={(val) => setForm({ ...form, budget: val })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>{capitalize(s)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Start Date</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Target End Date</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingProj ? 'Save Changes' : 'Create Project'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// VIEW 7: AI INSIGHTS REPORT (BONUS)
// ============================================================================

function InsightsView({ api, transactions, addToast }) {
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [apiReportText, setApiReportText] = useState('');

  // Client-side analytical grouping (merchant & category) + top expensive highlights
  const analytics = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === 'expense');
    const totalExpense = expenses.reduce((s, t) => s + t.amount, 0);

    // Group by Merchant
    const merchantMap = {};
    expenses.forEach((t) => {
      const key = (t.merchant || t.description || 'Unknown').trim();
      if (!merchantMap[key]) {
        merchantMap[key] = { name: key, category: t.category, count: 0, total: 0, max: 0 };
      }
      merchantMap[key].count += 1;
      merchantMap[key].total += t.amount;
      merchantMap[key].max = Math.max(merchantMap[key].max, t.amount);
    });
    const merchantGroups = Object.values(merchantMap).sort((a, b) => b.total - a.total);

    // Group by Category
    const categoryMap = {};
    expenses.forEach((t) => {
      if (!categoryMap[t.category]) {
        categoryMap[t.category] = { category: t.category, count: 0, total: 0 };
      }
      categoryMap[t.category].count += 1;
      categoryMap[t.category].total += t.amount;
    });
    const categoryGroups = Object.values(categoryMap).sort((a, b) => b.total - a.total);

    // Most expensive individual transactions
    const mostExpensive = [...expenses].sort((a, b) => b.amount - a.amount).slice(0, 5);

    return { totalExpense, expenseCount: expenses.length, merchantGroups, categoryGroups, mostExpensive };
  }, [transactions]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await api.generateInsightsReport();
      setApiReportText(res?.report || '');
      setGenerated(true);
      addToast('AI Spending Insights Report generated', 'success');
    } catch (err) {
      addToast(`Failed to generate report: ${err.message}`, 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-violet-400" />
            AI Spending Insights
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Group similar transactions by merchant &amp; category and highlight your most expensive outflows.
          </p>
        </div>
        <Button variant="primary" size="lg" onClick={handleGenerate} disabled={generating}>
          {generating ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" /> Analyzing Transactions...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" /> Generate Spending Insights
            </>
          )}
        </Button>
      </div>

      {!generated ? (
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-10 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-violet-500/10 border border-violet-500/25 flex items-center justify-center text-violet-400">
            <Sparkles className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto">
            <h2 className="text-lg font-semibold text-zinc-100">Ready to analyze {analytics.expenseCount} expenses</h2>
            <p className="text-sm text-zinc-400 mt-1">
              Click the button above to call <code className="text-indigo-400">POST /insights/report</code>, group recurring merchants, and surface your highest-cost transactions.
            </p>
          </div>
          <Button onClick={handleGenerate} disabled={generating}>
            <Sparkles className="w-4 h-4" /> Generate Report Now
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* AI Summary Box */}
          {apiReportText && (
            <div className="bg-gradient-to-br from-indigo-950/50 via-zinc-900 to-violet-950/30 border border-indigo-500/30 rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                <Sparkles className="w-4 h-4" /> Executive Summary
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm text-zinc-200 leading-relaxed">
                {apiReportText}
              </pre>
            </div>
          )}

          {/* Highlight: Most Expensive Transactions */}
          <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-zinc-100 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                Most Expensive Transactions
              </h2>
              <Badge variant="rose">Top 5 Outflows</Badge>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {analytics.mostExpensive.map((tx, i) => (
                <div
                  key={tx._id}
                  className="p-3.5 rounded-xl bg-zinc-950/80 border border-rose-500/20 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-rose-400">#{i + 1}</span>
                    <Badge variant="zinc">{capitalize(tx.category)}</Badge>
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-zinc-100 truncate" title={tx.merchant || tx.description}>
                      {tx.merchant || tx.description}
                    </div>
                    <div className="text-[11px] text-zinc-500">{formatDate(tx.occurredAt)}</div>
                  </div>
                  <div className="text-lg font-bold text-rose-400 tabular-nums">
                    {formatCents(tx.amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Grouped Similar Transactions: By Merchant & By Category */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
              <h2 className="text-base font-semibold text-zinc-100 mb-4">Grouped by Similar Merchant</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-500">
                      <th className="py-2 px-2">Merchant</th>
                      <th className="py-2 px-2 text-center">Count</th>
                      <th className="py-2 px-2 text-right">Avg</th>
                      <th className="py-2 px-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70">
                    {analytics.merchantGroups.slice(0, 10).map((g) => (
                      <tr key={g.name} className="hover:bg-zinc-800/30">
                        <td className="py-2.5 px-2">
                          <div className="font-medium text-zinc-200">{g.name}</div>
                          <div className="text-[11px] text-zinc-500">{capitalize(g.category)}</div>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <Badge variant={g.count > 1 ? 'indigo' : 'zinc'}>{g.count}x</Badge>
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-zinc-400">
                          {formatCents(Math.round(g.total / g.count))}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums font-semibold text-zinc-100">
                          {formatCents(g.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
              <h2 className="text-base font-semibold text-zinc-100 mb-4">Grouped by Category</h2>
              <div className="space-y-3.5">
                {analytics.categoryGroups.map((c) => {
                  const share = analytics.totalExpense > 0 ? Math.round((c.total / analytics.totalExpense) * 100) : 0;
                  return (
                    <div key={c.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-zinc-200">
                          {capitalize(c.category)} <span className="text-zinc-500">({c.count} txns)</span>
                        </span>
                        <span className="tabular-nums text-zinc-100 font-semibold">
                          {formatCents(c.total)} <span className="text-zinc-500 font-normal">({share}%)</span>
                        </span>
                      </div>
                      <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
                        <div className="h-full bg-violet-500 rounded-full" style={{ width: `${share}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}