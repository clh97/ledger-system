import { useMemo, useState } from 'react';
import { AlertTriangle, RefreshCw, Sparkles } from 'lucide-react';
import type { InsightsViewProps } from './types';
import { useGenerateInsightsReportMutation } from '../api/queries';
import { capitalize, formatCents, formatDate } from '../utils';
import { Badge, Button } from '../components';

export function InsightsView({ api, transactions, addToast }: InsightsViewProps) {
  const [generated, setGenerated] = useState(false);
  const [apiReportText, setApiReportText] = useState('');
  const generateInsightsMutation = useGenerateInsightsReportMutation(api);

  // Client-side analytical grouping (merchant & category) + top expensive highlights
  const analytics = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === 'expense');
    const totalExpense = expenses.reduce((s, t) => s + t.amount, 0);

    // Group by Merchant
    const merchantMap: Record<string, { name: string; category: string; count: number; total: number; max: number }> = {};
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
    const categoryMap: Record<string, { category: string; count: number; total: number }> = {};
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
    try {
      const res = await generateInsightsMutation.mutateAsync();
      setApiReportText(res?.report || '');
      setGenerated(true);
      addToast('AI Spending Insights Report generated', 'success');
    } catch (err) {
      addToast(`Failed to generate report: ${err.message}`, 'error');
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
        <Button variant="primary" size="lg" onClick={handleGenerate} disabled={generateInsightsMutation.isPending}>
          {generateInsightsMutation.isPending ? (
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
          <Button onClick={handleGenerate} disabled={generateInsightsMutation.isPending}>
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
