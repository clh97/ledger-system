import { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { formatCents, formatDate } from '../utils';
import { EmptyState } from './EmptyState';

export function ProjectionChart({ data, currency = 'USD', height = 260 }) {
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
