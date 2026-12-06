export interface Account {
  _id: string;
  name: string;
  type: string;
  currency: string;
  openingBalance: number;
  currentBalance: number;
  isActive: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  _id: string;
  accountId: string;
  amount: number;
  type: string;
  category: string;
  occurredAt: string;
  description?: string;
  merchant?: string;
  projectId?: string;
  notes?: string;
  isReconciled?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  _id: string;
  name: string;
  status: string;
  targetAmount?: number;
  currentSpend?: number;
  transactionCount?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LedgerApi {
  getHealth: () => Promise<any>;
  listAccounts: () => Promise<{ data: Account[] }>;
  createAccount: (payload: any) => Promise<{ data: Account }>;
  updateAccount: (id: string, payload: any) => Promise<{ data: Account }>;
  deleteAccount: (id: string) => Promise<null>;
  getAccountBalance: (id: string, atIso?: string) => Promise<any>;
  listTransactions: (params?: Record<string, any>) => Promise<any>;
  createTransaction: (payload: any) => Promise<any>;
  updateTransaction: (id: string, payload: any) => Promise<any>;
  deleteTransaction: (id: string) => Promise<null>;
  listBudgets: (month?: string) => Promise<any>;
  createBudget: (payload: any) => Promise<any>;
  getMonthlyCategories: (month: string) => Promise<any>;
  listScheduledItems: (params?: { accountId?: string; includeInactive?: boolean }) => Promise<any>;
  createScheduledItem: (payload: any) => Promise<any>;
  updateScheduledItem: (id: string, payload: any) => Promise<any>;
  deleteScheduledItem: (id: string) => Promise<null>;
  projectBalance: (accountId: string, days?: number) => Promise<any>;
  listProjects: () => Promise<{ data: Project[] }>;
  getProject: (id: string) => Promise<any>;
  createProject: (payload: any) => Promise<any>;
  updateProject: (id: string, payload: any) => Promise<any>;
  deleteProject: (id: string) => Promise<null>;
  generateInsightsReport: () => Promise<any>;
}
