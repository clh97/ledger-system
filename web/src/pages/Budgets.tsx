import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, PieChart, Plus } from 'lucide-react';
import type { BudgetsViewProps } from './types';
import { useBudgetsQuery, useCreateBudgetMutation, useMonthlyCategoriesQuery } from '../api/queries';
import { CATEGORIES, capitalize, formatCents, getCurrentMonthStr } from '../utils';
import { Button, CategoryBreakdownChart, CurrencyInput, EmptyState, Modal, StatCard } from '../components';

export function BudgetsView({ api, addToast }: BudgetsViewProps) {
  const [month, setMonth] = useState(getCurrentMonthStr());
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ month: getCurrentMonthStr(), category: 'groceries', limit: 50000, notes: '' });
  const budgetsQuery = useBudgetsQuery(api, month);
  const monthlyReportQuery = useMonthlyCategoriesQuery(api, month);
  const createBudgetMutation = useCreateBudgetMutation(api);
  const budgets = budgetsQuery.data ?? [];
  const report = monthlyReportQuery.data || { data: [], summary: { totalIncome: 0, totalExpense: 0, categories: 0 } };

  const handleCreateBudget = async (e) => {
    e.preventDefault();
    if (form.limit < 1) {
      addToast('Budget limit must be greater than 0', 'warning');
      return;
    }
    try {
      await createBudgetMutation.mutateAsync({ ...form, month });
      addToast(`Budget saved for ${capitalize(form.category)}`, 'success');
      setModalOpen(false);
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
          {monthlyReportQuery.isFetching && !monthlyReportQuery.isLoading && (
            <p className="text-[11px] text-zinc-500 mt-1">Refreshing report data…</p>
          )}
          {!monthlyReportQuery.isFetching && monthlyReportQuery.isStale && (
            <p className="text-[11px] text-amber-300 mt-1">Showing stale report data.</p>
          )}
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
      {monthlyReportQuery.isLoading ? (
        <div className="text-sm text-zinc-400">Loading monthly report...</div>
      ) : null}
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
          {monthlyReportQuery.isError ? (
            <div className="text-sm text-rose-300">
              Failed to load monthly report.
              <div className="mt-3">
                <Button size="sm" onClick={() => monthlyReportQuery.refetch()}>Retry</Button>
              </div>
            </div>
          ) : null}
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
