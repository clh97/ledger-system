import { useMemo } from 'react';
import { PieChart } from 'lucide-react';
import { capitalize, formatCents } from '../utils';
import { Badge } from './Badge';
import { EmptyState } from './EmptyState';

export function CategoryBreakdownChart({ categories, budgets = [] }) {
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
