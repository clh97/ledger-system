import type { ReactNode } from 'react';

type BadgeVariant = 'zinc' | 'emerald' | 'rose' | 'indigo' | 'amber' | 'violet';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({ children, variant = 'zinc', className = '' }: BadgeProps) {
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
