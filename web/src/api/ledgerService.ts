import { API_BASE_URL, capitalize, formatCents, formatDate, generateObjectId } from '../utils';
import { advanceDateByRecurrence, recomputeDerivedDemoState } from '../demo';
import type { MutableRefObject } from 'react';
import type { Account, Budget, DemoStore, Project, ScheduledItem, Transaction } from './types';

interface HttpError extends Error {
  status?: number;
  code?: string;
}

type Payload = Record<string, any>;
type TransactionFilters = Record<string, string | number | undefined>;

export function createLedgerService(
  mode: 'demo' | 'live',
  demoStoreRef: MutableRefObject<DemoStore>,
  onDemoMutate: () => void
) {
  const isDemo = mode === 'demo';

  async function liveRequest(path: string, options: RequestInit = {}): Promise<any> {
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
      const err = new Error(json?.error?.message || json?.message || `HTTP ${res.status}`) as HttpError;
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
    async createAccount(payload: Payload) {
      if (isDemo) {
        const now = new Date().toISOString();
        const acc = {
          _id: generateObjectId(),
          ...payload,
          currentBalance: payload.openingBalance,
          isActive: true,
          createdAt: now,
          updatedAt: now
        } as Account;
        demoStoreRef.current.accounts = [acc, ...demoStoreRef.current.accounts];
        onDemoMutate();
        return { data: acc };
      }
      return liveRequest('/accounts', { method: 'POST', body: JSON.stringify(payload) });
    },

    // PATCH /accounts/{id}
    async updateAccount(id: string, payload: Payload) {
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
    async deleteAccount(id: string) {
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
    async getAccountBalance(id: string, atIso?: string) {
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
    async listTransactions(params: TransactionFilters = {}) {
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
        list.sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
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
    async createTransaction(payload: Payload) {
      if (isDemo) {
        const now = new Date().toISOString();
        const tx = {
          _id: generateObjectId(),
          ...payload,
          isReconciled: Boolean(payload.isReconciled),
          createdAt: now,
          updatedAt: now
        } as Transaction;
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
    async updateTransaction(id: string, payload: Payload) {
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
    async deleteTransaction(id: string) {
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
    async listBudgets(month?: string) {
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
    async createBudget(payload: Payload) {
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
        } as Budget;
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
    async getMonthlyCategories(month: string) {
      if (isDemo) {
        const txs = demoStoreRef.current.transactions.filter((t) => {
          const d = new Date(t.occurredAt);
          const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          return m === month;
        });
        const map: Record<string, { category: string; income: number; expense: number; net: number }> = {};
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
    async listScheduledItems({ accountId, includeInactive = false }: { accountId?: string; includeInactive?: boolean } = {}) {
      if (isDemo) {
        let list = [...demoStoreRef.current.scheduledItems];
        if (accountId) list = list.filter((s) => s.accountId === accountId);
        if (!includeInactive) list = list.filter((s) => s.isActive !== false);
        list.sort((a, b) => new Date(a.nextOccurrence).getTime() - new Date(b.nextOccurrence).getTime());
        return { data: list };
      }
      const sp = new URLSearchParams();
      if (accountId) sp.set('accountId', accountId);
      if (includeInactive) sp.set('includeInactive', 'true');
      const qs = sp.toString();
      return liveRequest(`/budgets/scheduled-items${qs ? `?${qs}` : ''}`);
    },

    // POST /budgets/scheduled-items
    async createScheduledItem(payload: Payload) {
      if (isDemo) {
        const now = new Date().toISOString();
        const item = {
          _id: generateObjectId(),
          ...payload,
          isActive: payload.isActive !== false,
          createdAt: now,
          updatedAt: now
        } as ScheduledItem;
        demoStoreRef.current.scheduledItems = [item, ...demoStoreRef.current.scheduledItems];
        onDemoMutate();
        return { data: item };
      }
      return liveRequest('/budgets/scheduled-items', { method: 'POST', body: JSON.stringify(payload) });
    },

    // PATCH /budgets/scheduled-items/{id}
    async updateScheduledItem(id: string, payload: Payload) {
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
    async deleteScheduledItem(id: string) {
      if (isDemo) {
        demoStoreRef.current.scheduledItems = demoStoreRef.current.scheduledItems.filter((s) => s._id !== id);
        onDemoMutate();
        return null;
      }
      return liveRequest(`/budgets/scheduled-items/${id}`, { method: 'DELETE' });
    },

    // GET /budgets/projection?accountId=...&days=90
    async projectBalance(accountId: string, days = 90) {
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
        const dateMap: Record<string, { date: string; projectedBalance: number; items: any[] }> = {};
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
    async getProject(id: string) {
      if (isDemo) {
        const proj = demoStoreRef.current.projects.find((p) => p._id === id);
        if (!proj) throw Object.assign(new Error('Project not found'), { status: 404 });
        return { data: proj };
      }
      return liveRequest(`/projects/${id}`);
    },

    // POST /projects
    async createProject(payload: Payload) {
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
        } as Project;
        demoStoreRef.current.projects = [proj, ...demoStoreRef.current.projects];
        onDemoMutate();
        return { data: proj };
      }
      return liveRequest('/projects', { method: 'POST', body: JSON.stringify(payload) });
    },

    // PATCH /projects/{id}
    async updateProject(id: string, payload: Payload) {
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
    async deleteProject(id: string) {
      if (isDemo) {
        const linked = demoStoreRef.current.transactions.filter((t) => t.projectId === id);
        if (linked.length > 0) {
          const err = new Error(
            `Cannot delete project: ${linked.length} transaction(s) are still linked to it. Reassign or delete them first.`
          );
          (err as HttpError).status = 409;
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
