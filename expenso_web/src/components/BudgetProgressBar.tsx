import { AlertTriangle } from 'lucide-react';
import type { BudgetStatus } from '../types';

interface Props {
  budget: BudgetStatus;
  compact?: boolean;
}

const fmt = (v: number) =>
  `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export const BudgetProgressBar = ({ budget, compact = false }: Props) => {
  const barWidth = Math.min(budget.percentage, 100);
  const isOver   = budget.status === 'exceeded';
  const isWarn   = budget.status === 'warning';
  const overage  = budget.spent - budget.limit;

  if (compact) {
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>{fmt(budget.spent)} / {fmt(budget.limit)}</span>
          <span className={isOver ? 'font-semibold text-red-600' : ''}>{budget.percentage.toFixed(0)}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className={`h-full rounded-full transition-all ${isOver ? 'bg-red-500' : isWarn ? 'bg-amber-400' : 'bg-green-500'}`}
            style={{ width: `${barWidth}%` }}
          />
        </div>
        <p className={`text-xs ${isOver ? 'font-medium text-red-600' : 'text-gray-400'}`}>
          {isOver ? `Over by ${fmt(overage)}` : `${fmt(budget.remaining)} remaining`}
        </p>
      </div>
    );
  }

  /* ── Exceeded card ───────────────────────────────────────────────── */
  if (isOver) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50/40 p-4 shadow-sm">
        {/* Header */}
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xl">{budget.category_icon}</span>
            <p className="text-sm font-semibold text-gray-900">{budget.category_name}</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
            <AlertTriangle className="h-3 w-3" />
            Exceeded
          </span>
        </div>

        {/* Full red bar */}
        <div className="mb-3 h-2.5 w-full overflow-hidden rounded-full bg-red-200">
          <div className="h-full w-full rounded-full bg-red-500" />
        </div>

        {/* Overage callout */}
        <div className="mb-2 flex items-center justify-between rounded-lg bg-red-100 px-3 py-2">
          <span className="text-xs text-red-700">
            Spent <span className="font-bold">{fmt(budget.spent)}</span> of <span className="font-semibold">{fmt(budget.limit)}</span>
          </span>
          <span className="text-xs font-bold text-red-700">+{fmt(overage)} over</span>
        </div>

        <div className="text-right text-[11px] text-red-400">{budget.period.charAt(0).toUpperCase() + budget.period.slice(1)} budget · {budget.percentage.toFixed(0)}% used</div>
      </div>
    );
  }

  /* ── Warning card ────────────────────────────────────────────────── */
  if (isWarn) {
    return (
      <div className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">{budget.category_icon}</span>
            <p className="text-sm font-medium text-gray-900">{budget.category_name}</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700">
            <AlertTriangle className="h-3 w-3" />
            Warning
          </span>
        </div>
        <div className="mb-2 h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${barWidth}%` }} />
        </div>
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>
            <span className="font-semibold text-gray-700">{fmt(budget.spent)}</span>
            {' '}/{' '}
            <span>{fmt(budget.limit)}</span>
          </span>
          <span className="font-medium text-amber-600">{fmt(budget.remaining)} remaining</span>
        </div>
        <div className="mt-1 text-right text-[11px] text-gray-400">{budget.percentage.toFixed(0)}% used</div>
      </div>
    );
  }

  /* ── OK card ─────────────────────────────────────────────────────── */
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">{budget.category_icon}</span>
          <p className="text-sm font-medium text-gray-900">{budget.category_name}</p>
        </div>
        <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700">On Track</span>
      </div>
      <div className="mb-2 h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
        <div className="h-full rounded-full bg-green-500 transition-all" style={{ width: `${barWidth}%` }} />
      </div>
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>
          <span className="font-semibold text-gray-700">{fmt(budget.spent)}</span>
          {' '}/{' '}
          <span>{fmt(budget.limit)}</span>
        </span>
        <span className="font-medium text-green-600">{fmt(budget.remaining)} remaining</span>
      </div>
      <div className="mt-1 text-right text-[11px] text-gray-400">{budget.percentage.toFixed(0)}% used</div>
    </div>
  );
};
