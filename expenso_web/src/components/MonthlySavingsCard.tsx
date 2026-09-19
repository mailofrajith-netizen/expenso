import { PiggyBank } from 'lucide-react';
import { useDashboard } from '../hooks/useDashboard';
import { SlidingStatCard } from './SlidingStatCard';
import type { SlidingView } from './SlidingStatCard';

const formatCurrency = (value: number | string) =>
  `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

const SAVINGS_COLOR = 'var(--card-savings-color, #008000)';

const entries = (n: number) => `${n} entr${n === 1 ? 'y' : 'ies'}`;

interface MonthlySavingsCardProps {
  /** 'family' uses the whole family's figures; the section heading says so. */
  scope?: 'user' | 'family';
}

/**
 * Savings card: this month's saving, in total and then per category.
 *
 * Every figure on the face of the card is the CURRENT MONTH, matching the
 * Expense and Budget cards beside it — a dashboard where one card quietly
 * reports a lifetime total and its neighbours report a month is a dashboard
 * that gets misread. The all-time invested figure is still there, in the
 * subtitle, since it is what matters for a holding.
 *
 * The first slide totals the rest, so the card opens on "what did we save this
 * month" and only then breaks it down. Categories are whatever has actually
 * been recorded against — including any the family added themselves — and a
 * category with nothing this month still appears, because its holding has not
 * gone anywhere. The server sends them largest first.
 *
 * Lumpsum entries are left out server-side, the same as the headline savings
 * figures, so a category holding only lumpsums does not appear here at all.
 */
export const MonthlySavingsCard = ({ scope = 'user' }: MonthlySavingsCardProps) => {
  const { data } = useDashboard();
  if (!data) return null;

  const family    = scope === 'family';
  const breakdown = (family ? data.family_savings_breakdown : data.savings_breakdown) ?? [];

  // Summed from the slides rather than taken from this_month_savings: the two
  // treat a recurring entry differently, and a total that did not equal the
  // figures you swipe through would read as a bug.
  const monthTotal   = breakdown.reduce((sum, g) => sum + Number(g.monthly), 0);
  const allTimeTotal = breakdown.reduce((sum, g) => sum + Number(g.total), 0);

  const totalView: SlidingView = {
    label:    'Total Savings',
    value:    formatCurrency(monthTotal),
    subtitle: breakdown.length === 0
      ? 'Nothing recorded yet'
      : `this month · ${formatCurrency(allTimeTotal)} in total`,
    color: SAVINGS_COLOR,
    icon:  PiggyBank,
    href:  '/savings',
  };

  const categoryViews: SlidingView[] = breakdown.map((group) => {
    const monthly = Number(group.monthly);

    return {
      label:    group.label,
      value:    formatCurrency(monthly),
      subtitle: monthly > 0
        ? `this month · ${formatCurrency(group.total)} in total · ${entries(group.count)}`
        : `nothing this month · ${formatCurrency(group.total)} in total`,
      color: SAVINGS_COLOR,
      icon:  group.icon || PiggyBank,
      href:  '/savings',
    };
  });

  return <SlidingStatCard views={[totalView, ...categoryViews]} />;
};
