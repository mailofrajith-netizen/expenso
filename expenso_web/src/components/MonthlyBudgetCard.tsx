import { ChevronLeft, ChevronRight, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserBudgets } from '../hooks/useBudgets';
import type { BudgetStatus } from '../types';

type BudgetTotals = {
  count:          number;
  limit:          number;
  spent:          number;
  pct:            number;
  actualRequired: number;
  netBalance:     number;
  excess:         number;
  exceededCount:  number;
};

type BudgetView = {
  label:    string;
  value:    (b: BudgetTotals) => number;
  subtitle: (b: BudgetTotals) => string;
  /** Rendered with a leading "+" when non-zero. */
  isExcess?: boolean;
};

/**
 * The same figures the Budgets page shows as its summary tiles. Five rather than
 * four because that page's third tile itself switches between Actual Required
 * and Net Balance.
 */
const BUDGET_VIEWS: BudgetView[] = [
  {
    label:    'Total Budget',
    value:    (b) => b.limit,
    subtitle: (b) => `${b.count} categor${b.count === 1 ? 'y' : 'ies'}`,
  },
  {
    label:    'Total Spent',
    value:    (b) => b.spent,
    subtitle: (b) => `${b.pct}% of budget`,
  },
  {
    label:    'Actual Required',
    value:    (b) => b.actualRequired,
    subtitle: () => 'Still needed this period',
  },
  {
    label:    'Net Balance',
    value:    (b) => b.netBalance,
    subtitle: (b) => (b.netBalance < 0 ? 'Over total budget' : 'Total budget remaining'),
  },
  {
    label:    'Excess Spent',
    value:    (b) => b.excess,
    subtitle: (b) =>
      b.excess > 0
        ? `${b.exceededCount} categor${b.exceededCount > 1 ? 'ies' : 'y'} exceeded`
        : 'All within budget',
    isExcess: true,
  },
];

const formatCurrency = (value: number | string) =>
  `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

interface MonthlyBudgetCardProps {
  /** Card heading — the admin dashboard prefixes its cards with "Family". */
  title?: string;
  /** Where the icon navigates to. */
  href?:  string;
}

/**
 * Dashboard card that steps through the Budgets page summary figures.
 *
 * Reads from useUserBudgets() — the same hook and query key the Budgets page
 * uses — so React Query serves both from one cache entry and the numbers can
 * never drift apart. Deliberately not using the dashboard endpoint's own
 * budget_statuses, which is capped at 10 categories and would under-report the
 * totals for anyone with more budgets than that.
 *
 * Budgets are family-scoped server-side, so the user and admin dashboards show
 * the same underlying figures; only the heading differs.
 */
export const MonthlyBudgetCard = ({
  title = 'Monthly Budget',
  href  = '/budgets',
}: MonthlyBudgetCardProps) => {
  const navigate = useNavigate();
  const { data: budgets } = useUserBudgets();
  const [viewIndex, setViewIndex] = useState(0);

  const budgetList: BudgetStatus[] = budgets ?? [];
  const limit    = budgetList.reduce((s, b) => s + b.limit, 0);
  const spent    = budgetList.reduce((s, b) => s + b.spent, 0);
  const exceeded = budgetList.filter((b) => b.status === 'exceeded');

  // Same expressions as BudgetsPage, so the two always agree.
  const totals: BudgetTotals = {
    count:          budgetList.length,
    limit,
    spent,
    pct:            limit > 0 ? Math.min(Math.round((spent / limit) * 100), 100) : 0,
    actualRequired: budgetList.reduce((s, b) => s + b.remaining, 0),
    netBalance:     limit - spent,
    excess:         exceeded.reduce((s, b) => s + (b.spent - b.limit), 0),
    exceededCount:  exceeded.length,
  };

  const view  = BUDGET_VIEWS[viewIndex];
  const value = view.value(totals);
  const step  = (dir: 1 | -1) =>
    setViewIndex((i) => (i + dir + BUDGET_VIEWS.length) % BUDGET_VIEWS.length);

  return (
    <div
      className="rounded-xl p-6 flex flex-col"
      style={{ background: 'var(--card-budget-color, #4F46E5)', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-white/75">{title}</p>

          {budgetList.length > 0 ? (
            <>
              <p className="mt-1 text-2xl font-bold text-white">
                {view.isExcess && value > 0
                  ? `+${formatCurrency(value)}`
                  : value < 0
                  ? `-${formatCurrency(Math.abs(value))}`
                  : formatCurrency(value)}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-white/85">{view.label}</p>
              <p className="text-xs text-white/60">{view.subtitle(totals)}</p>
            </>
          ) : (
            <>
              <p className="mt-1 text-2xl font-bold text-white">{formatCurrency(0)}</p>
              <p className="mt-0.5 text-xs text-white/60">No budgets set yet</p>
            </>
          )}
        </div>
        <div
          onClick={() => navigate(href)}
          className="flex h-12 w-12 items-center justify-center rounded-lg bg-white/20 shrink-0 hover:bg-white/30 transition-colors cursor-pointer"
          title="Go to Budgets"
        >
          <Wallet className="h-6 w-6 text-white" />
        </div>
      </div>

      {/* Switcher — chevrons either side of a clickable dot for each view. */}
      {budgetList.length > 0 && (
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 border-t border-white/20 pt-3">
            <button
              onClick={() => step(-1)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white/80 hover:bg-white/30 hover:text-white active:scale-90 transition-all"
              aria-label="Previous budget figure"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1.5">
              {BUDGET_VIEWS.map((v, i) => (
                <button
                  key={v.label}
                  onClick={() => setViewIndex(i)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === viewIndex
                      ? 'w-6 bg-white'
                      : 'w-1.5 bg-white/40 hover:bg-white/70 hover:scale-125'
                  }`}
                  title={v.label}
                  aria-label={v.label}
                  aria-current={i === viewIndex}
                />
              ))}
            </div>

            <button
              onClick={() => step(1)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white/80 hover:bg-white/30 hover:text-white active:scale-90 transition-all"
              aria-label="Next budget figure"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
