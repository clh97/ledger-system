import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: ReactNode;
  value: ReactNode;
  subtitle?: ReactNode;
  icon?: LucideIcon;
  trend?: ReactNode;
  accent?: 'indigo' | 'emerald' | 'rose' | 'amber';
  action?: ReactNode;
}

export function StatCard({ title, value, subtitle, icon: Icon, trend, accent = 'indigo', action }: StatCardProps) {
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
