import { useState } from 'react';
import { formatCompactCurrency, formatCurrency } from '../utils/format';

export interface StackedBarDatum {
  label: string;
  cash: number;
  upi: number;
  target?: number;
  sublabel?: string;
}

export function StackedCollectionBarChart({
  data,
  emptyText = 'No collection data yet',
}: {
  data: StackedBarDatum[];
  emptyText?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-xs text-slate-400">
        {emptyText}
      </div>
    );
  }

  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.cash + d.upi, d.target || 0))
  );

  return (
    <div className="relative">
      {hoveredIdx !== null && data[hoveredIdx] && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs text-white shadow-sm transition-all">
          <div className="font-semibold">
            {data[hoveredIdx].label}{' '}
            {data[hoveredIdx].sublabel && (
              <span className="font-normal text-slate-300">
                ({data[hoveredIdx].sublabel})
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-3 font-mono-num">
            <span className="text-emerald-300">
              Cash: {formatCurrency(data[hoveredIdx].cash)}
            </span>
            <span className="text-violet-300">
              UPI: {formatCurrency(data[hoveredIdx].upi)}
            </span>
            <span className="font-bold text-white">
              Total: {formatCurrency(data[hoveredIdx].cash + data[hoveredIdx].upi)}
            </span>
            {data[hoveredIdx].target ? (
              <span className="text-slate-300">
                Target: {formatCurrency(data[hoveredIdx].target)}
              </span>
            ) : null}
          </div>
        </div>
      )}

      <div className="overflow-x-auto pb-1">
        <div
          className="flex h-56 items-end gap-2.5 border-b border-slate-200 px-2 pt-6 pb-2 sm:gap-4"
          style={{ minWidth: `${Math.max(data.length * 52, 280)}px` }}
        >
        {data.map((item, idx) => {
          const total = item.cash + item.upi;
          const totalPct = Math.max((total / maxVal) * 100, total > 0 ? 4 : 0);
          const cashRatio = total > 0 ? (item.cash / total) * 100 : 0;
          const upiRatio = total > 0 ? 100 - cashRatio : 0;
          const targetPct =
            item.target && item.target > 0
              ? Math.min((item.target / maxVal) * 100, 100)
              : 0;
          const active = hoveredIdx === idx;

          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="group relative flex h-full flex-1 cursor-pointer flex-col items-center justify-end"
            >
              <div className="mb-1.5 font-mono-num text-[10px] font-semibold text-slate-500 transition-colors group-hover:text-slate-900">
                {formatCompactCurrency(total)}
              </div>

              <div className="relative flex h-40 w-full max-w-[44px] items-end justify-center rounded-t-lg bg-slate-100/80">
                {targetPct > 0 && (
                  <div
                    className="pointer-events-none absolute right-0 left-0 z-10 border-t-2 border-dashed border-amber-500/80"
                    style={{ bottom: `${targetPct}%` }}
                    title={`Target: ${formatCurrency(item.target)}`}
                  />
                )}

                <div
                  className={`animate-bar-y flex w-full flex-col-reverse overflow-hidden rounded-t-lg transition-opacity ${
                    hoveredIdx !== null && !active ? 'opacity-55' : 'opacity-100'
                  }`}
                  style={{
                    height: `${totalPct}%`,
                    animationDelay: `${idx * 45}ms`,
                  }}
                >
                  {item.cash > 0 && (
                    <div
                      className="w-full bg-emerald-500 transition-all group-hover:bg-emerald-400"
                      style={{ height: `${cashRatio}%` }}
                    />
                  )}
                  {item.upi > 0 && (
                    <div
                      className="w-full bg-violet-600 transition-all group-hover:bg-violet-500"
                      style={{ height: `${upiRatio}%` }}
                    />
                  )}
                </div>
              </div>

              <div className="mt-2 max-w-full truncate text-center text-[11px] font-semibold text-slate-700 group-hover:text-blue-700">
                {item.label}
              </div>
            </div>
          );
        })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
            Cash
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-xs bg-violet-600" />
            UPI
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 border-t-2 border-dashed border-amber-500" />
            Target
          </span>
        </div>
        <span>Hover any bar for exact figures</span>
      </div>
    </div>
  );
}

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({
  segments,
  centerLabel,
  centerValue,
  formatAsCurrency = true,
  stacked = false,
}: {
  segments: DonutSegment[];
  centerLabel: string;
  centerValue: string;
  formatAsCurrency?: boolean;
  stacked?: boolean;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const total = segments.reduce((sum, s) => sum + Math.max(s.value, 0), 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;

  return (
    <div
      className={`flex flex-col items-center gap-4 ${
        stacked ? '' : 'sm:flex-row sm:gap-5'
      }`}
    >
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 148 148" className="h-full w-full -rotate-90">
          <circle
            cx="74"
            cy="74"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="18"
          />
          {total > 0 &&
            segments.map((seg, idx) => {
              if (seg.value <= 0) return null;
              const frac = seg.value / total;
              const dash = frac * circumference;
              const offset = -cumulative * circumference;
              cumulative += frac;
              const isHovered = hovered === idx;

              return (
                <circle
                  key={seg.label}
                  cx="74"
                  cy="74"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHovered ? 22 : 18}
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                  strokeLinecap="butt"
                  onMouseEnter={() => setHovered(idx)}
                  onMouseLeave={() => setHovered(null)}
                  className="cursor-pointer transition-all duration-200"
                  style={{
                    opacity: hovered !== null && !isHovered ? 0.5 : 1,
                  }}
                />
              );
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {hovered !== null && segments[hovered]
              ? segments[hovered].label
              : centerLabel}
          </span>
          <span className="mt-0.5 max-w-[92px] truncate font-mono-num text-sm font-bold text-slate-900">
            {hovered !== null && segments[hovered]
              ? formatAsCurrency
                ? formatCompactCurrency(segments[hovered].value)
                : segments[hovered].value
              : centerValue}
          </span>
        </div>
      </div>

      <div className="w-full min-w-0 flex-1 space-y-2">
        {segments.map((seg, idx) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div
              key={seg.label}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className={`flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                hovered === idx ? 'bg-slate-100' : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate font-medium text-slate-700">
                  {seg.label}
                </span>
              </div>
              <div className="ml-2 shrink-0 font-mono-num font-semibold text-slate-900">
                {formatAsCurrency
                  ? formatCompactCurrency(seg.value)
                  : seg.value}{' '}
                <span className="text-slate-400">({pct}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DailyCashflowChart({
  data,
}: {
  data: Array<{ date: string; collected: number; spent: number }>;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-xs text-slate-400">
        Record collections or expenses to view the daily cashflow graph
      </div>
    );
  }

  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.collected, d.spent))
  );

  return (
    <div>
      {hoveredIdx !== null && data[hoveredIdx] && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs text-white">
          <span className="font-semibold">{data[hoveredIdx].date}</span>
          <div className="flex gap-4 font-mono-num">
            <span className="text-blue-300">
              Inflow: {formatCurrency(data[hoveredIdx].collected)}
            </span>
            <span className="text-rose-300">
              Expense: {formatCurrency(data[hoveredIdx].spent)}
            </span>
          </div>
        </div>
      )}

      <div className="flex h-44 items-end gap-2 border-b border-slate-200 px-1 pt-4 pb-2">
        {data.map((d, idx) => {
          const inPct = Math.max(
            (d.collected / maxVal) * 100,
            d.collected > 0 ? 5 : 0
          );
          const outPct = Math.max(
            (d.spent / maxVal) * 100,
            d.spent > 0 ? 5 : 0
          );
          return (
            <div
              key={d.date}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="group flex h-full flex-1 cursor-pointer flex-col items-center justify-end"
            >
              <div className="flex h-32 w-full max-w-[38px] items-end justify-center gap-1">
                <div
                  className="animate-bar-y w-1/2 rounded-t-md bg-blue-600 transition-opacity group-hover:bg-blue-500"
                  style={{ height: `${inPct}%`, animationDelay: `${idx * 35}ms` }}
                  title={`Collected: ${formatCurrency(d.collected)}`}
                />
                <div
                  className="animate-bar-y w-1/2 rounded-t-md bg-rose-500 transition-opacity group-hover:bg-rose-400"
                  style={{ height: `${outPct}%`, animationDelay: `${idx * 35 + 40}ms` }}
                  title={`Spent: ${formatCurrency(d.spent)}`}
                />
              </div>
              <div className="mt-1.5 font-mono-num text-[10px] font-medium text-slate-500">
                {d.date.slice(5)}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-5 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" />
          Collections Inflow
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
          Expenses Outflow
        </span>
      </div>
    </div>
  );
}

export function HorizontalBarList({
  items,
}: {
  items: Array<{
    label: string;
    value: number;
    max: number;
    color: string;
    rightText: string;
    subtext?: string;
  }>;
}) {
  if (items.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-slate-400">
        No data available
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const pct = item.max > 0 ? Math.min((item.value / item.max) * 100, 100) : 0;
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="font-semibold text-slate-800">{item.label}</span>
                {item.subtext && (
                  <span className="text-slate-400">{item.subtext}</span>
                )}
              </div>
              <span className="font-mono-num font-bold text-slate-900">
                {item.rightText}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="animate-bar-x h-full rounded-full"
                style={{
                  width: `${pct}%`,
                  backgroundColor: item.color,
                  animationDelay: `${idx * 50}ms`,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
