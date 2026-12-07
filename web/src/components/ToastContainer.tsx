import { X } from 'lucide-react';
import type { ToastMessage } from '../utils';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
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


/**
 * Interactive SVG Area/Line Chart for Cash Flow Projections.
 */
