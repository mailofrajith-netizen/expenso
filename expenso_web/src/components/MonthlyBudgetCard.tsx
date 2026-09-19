import { Wallet } from 'lucide-react';
import { useUserBudgets } from '../hooks/useBudgets';
import type { BudgetStatus } from '../types';
import { SlidingStatCard } from './SlidingStatCard';
import type { SlidingView } from './SlidingStatCard';

const formatCurrency = (value: number | string) =>
  `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

const BUDGET_COLOR = 'var(--card-budget-color, #4F46E5)';

interface MonthlyBudgetCardProps {
  /** Where the icon navigates to. */
  href?: string;
}

/**
 * Dashboard card that slides through the Budgets page summary figures — five of
 * them, because that page's third tile itself switches between Actual Required
 * and Net Balance — which this card calls Remaining Budget.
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
export const MonthlyBudgetCard = ({ href = '/budgets' }: MonthlyBudgetCardProps) => {
  const { data: budgets } = useUserBudgets();

  const budgetList: BudgetStatus[] = budgets ?? [];

  if (budgetList.length === 0) {
    return (
      <SlidingStatCard
        views={[{
          label:    'No budgets set yet',
          value:    formatCurrency(0),
          color:    BUDGET_COLOR,
          icon:     Wallet,
          href,
        }]}
      />
    );
  }

  // Same expressions as BudgetsPage, so the two always agree.
  const limit          = budgetList.reduce((s, b) => s + b.limit, 0);
  const spent          = budgetList.reduce((s, b) => s + b.spent, 0);
  const exceeded       = budgetList.filter((b) => b.status === 'exceeded');
  const pct            = limit > 0 ? Math.min(Math.round((spent / limit) * 100), 100) : 0;
  const actualRequired = budgetList.reduce((s, b) => s + b.remaining, 0);
  const netBalance     = limit - spent;
  const excess         = exceeded.reduce((s, b) => s + (b.spent - b.limit), 0);

  const signed = (v: number) => (v < 0 ? `-${formatCurrency(Math.abs(v))}` : formatCurrency(v));

  // A budget carries its own period, so these figures are only a monthly view
  // when every budget is monthly (the default). Rather than call a yearly
  // budget "this month", the card says which it is — and says so plainly when
  // the periods are mixed, since that is the case worth noticing.
  const allMonthly  = budgetList.every((b) => (b.period ?? 'monthly') === 'monthly');
  const periodLabel = allMonthly ? 'this month' : 'this period';

  const views: SlidingView[] = [
    {
      label:    'Total Budget',
      value:    formatCurrency(limit),
      subtitle: `${budgetList.length} categor${budgetList.length === 1 ? 'y' : 'ies'} · ${allMonthly ? 'monthly' : 'mixed periods'}`,
      color:    BUDGET_COLOR,
      icon:     Wallet,
      href,
    },
    {
      label:    'Total Spent',
      value:    formatCurrency(spent),
      subtitle: `${pct}% of budget ${periodLabel}`,
      color:    BUDGET_COLOR,
      icon:     Wallet,
      href,
    },
    {
      label:    'Actual Required',
      value:    formatCurrency(actualRequired),
      subtitle: `Still needed ${periodLabel}`,
      color:    BUDGET_COLOR,
      icon:     Wallet,
      href,
    },
    {
      label:    'Remaining Budget',
      value:    signed(netBalance),
      // The label already says "remaining", so the subtitle earns its place by
      // saying what is left OF, and by naming the overspend case outright.
      subtitle: netBalance < 0
        ? `Over the ${formatCurrency(limit)} budget`
        : `of ${formatCurrency(limit)} budgeted`,
      color:    BUDGET_COLOR,
      icon:     Wallet,
      href,
    },
    {
      label:    'Excess Spent',
      value:    excess > 0 ? `+${formatCurrency(excess)}` : formatCurrency(0),
      subtitle: excess > 0
        ? `${exceeded.length} categor${exceeded.length > 1 ? 'ies' : 'y'} exceeded`
        : 'All within budget',
      color:    BUDGET_COLOR,
      icon:     Wallet,
      href,
    },
  ];

  return <SlidingStatCard views={views} />;
};
