import { useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { ArrowDownRight, ArrowUpRight, ChevronRight, Clock, FolderKanban, Sparkles, Wallet } from 'lucide-react';
import type { OverviewViewProps } from './types';
import { ledgerKeys, useBudgetsQuery, useMonthlyCategoriesQuery, useProjectionQuery } from '../api/queries';
import { capitalize, formatCents, formatDate, getCurrentMonthStr } from '../utils';
import { Button, CategoryBreakdownChart, EmptyState, ProjectionChart, StatCard } from '../components';

export function OverviewView({ api, accounts, projects, transactions, onNavigate, addToast: _addToast }: OverviewViewProps) {
  const [asOfDate, setAsOfDate] = useState('');

  const currentMonth = getCurrentMonthStr();
  const asOfIso = asOfDate ? new Date(asOfDate + 'T23:59:59').toISOString() : '';
  const pointInTimeQueries = useQueries({
    queries: asOfIso
      ? accounts.map((account) => ({
        queryKey: ledgerKeys.accounts.balanceAt(account._id, asOfIso),
        queryFn: async () => {
          const res = await api.getAccountBalance(account._id, asOfIso);
          return res?.data;
        }
      }))
      : []
  });
  const projectionQuery = useProjectionQuery(api, 'ALL', 90);
  const monthlyReportQuery = useMonthlyCategoriesQuery(api, currentMonth);
  const budgetsQuery = useBudgetsQuery(api, currentMonth);

  const pointInTimeLoadError = asOfIso && pointInTimeQueries.some((query) => query.isError);
  const pointInTimeLoading = asOfIso && pointInTimeQueries.some((query) => query.isLoading);
  const pointInTimeFetching = asOfIso && pointInTimeQueries.some((query) => query.isFetching);
  const pointInTimeStale = asOfIso && pointInTimeQueries.some((query) => query.isStale);
  const netWorthCents = useMemo(() => {
    if (!asOfIso) {
      return accounts.reduce((sum, account) => sum + (account.currentBalance || 0), 0);
    }
    return pointInTimeQueries.reduce((sum, query) => sum + (query.data?.balance || 0), 0);
  }, [accounts, asOfIso, pointInTimeQueries]);
  const projectionData = projectionQuery.data?.data ?? [];
  const monthlyReport = monthlyReportQuery.data || { data: [], summary: { totalIncome: 0, totalExpense: 0 } };
  const budgets = budgetsQuery.data ?? [];
  const widgetsFetching = projectionQuery.isFetching || monthlyReportQuery.isFetching || budgetsQuery.isFetching;
  const widgetsStale = projectionQuery.isStale || monthlyReportQuery.isStale || budgetsQuery.isStale;
  const widgetsError = projectionQuery.isError || monthlyReportQuery.isError || budgetsQuery.isError;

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
          {widgetsFetching && !(projectionQuery.isLoading || monthlyReportQuery.isLoading || budgetsQuery.isLoading) ? (
            <p className="text-[11px] text-zinc-500 mt-1">Refreshing dashboard widgets…</p>
          ) : null}
          {!widgetsFetching && widgetsStale ? <p className="text-[11px] text-amber-300 mt-1">Showing stale dashboard data.</p> : null}
          {widgetsError ? (
            <p className="text-[11px] text-rose-300 mt-1">
              Some dashboard widgets failed to load.
              <button
                type="button"
                onClick={() => {
                  projectionQuery.refetch();
                  monthlyReportQuery.refetch();
                  budgetsQuery.refetch();
                }}
                className="underline ml-1 cursor-pointer"
              >
                Retry
              </button>
            </p>
          ) : null}
          {pointInTimeLoadError ? (
            <p className="text-[11px] text-rose-300 mt-1">
              Failed to compute historical balances.
              <button type="button" onClick={() => pointInTimeQueries.forEach((query) => query.refetch())} className="underline ml-1 cursor-pointer">
                Retry
              </button>
            </p>
          ) : null}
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
            <div>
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
              {pointInTimeLoading ? <div className="text-[11px] text-zinc-500 mt-1">Loading historical balances…</div> : null}
              {pointInTimeFetching && !pointInTimeLoading ? <div className="text-[11px] text-zinc-500 mt-1">Refreshing historical balances…</div> : null}
              {pointInTimeStale && !pointInTimeFetching ? <div className="text-[11px] text-amber-300 mt-1">Historical balances may be stale.</div> : null}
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
          {projectionQuery.isLoading ? <p className="text-sm text-zinc-400 mb-3">Loading projection...</p> : null}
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
