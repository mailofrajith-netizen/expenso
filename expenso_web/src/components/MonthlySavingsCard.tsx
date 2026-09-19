import { PiggyBank } from 'lucide-react';
import { useDashboard } from '../hooks/useDashboard';
import { SlidingStatCard } from './SlidingStatCard';
import type { SlidingView } from './SlidingStatCard';

const formatCurrency = (value: number | string) =>
  `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

const SAVINGS_COLOR = 'var(--card-savings-color, #008000)';

interface MonthlySavingsCardProps {
  /** 'family' uses the whole family's figures; the section heading says so. */
  scope?: 'user' | 'family';
}

/**
 * Savings card, one slide per saving category that actually holds savings.
 *
 * The categories are whatever has been recorded against — including any the
 * family added themselves — so nothing here is hard-coded and an unused
 * category never takes up a slide. The server sends them largest first.
 *
 * The headline figure is all-time invested, since that is the number that
 * matters for a holding; the month's contribution is the subtitle.
 */
export const MonthlySavingsCard = ({ scope = 'user' }: MonthlySavingsCardProps) => {
  const { data } = useDashboard();
  if (!data) return null;

  const family    = scope === 'family';
  const breakdown = (family ? data.family_savings_breakdown : data.savings_breakdown) ?? [];

  // Nothing saved yet — one slide saying so beats an empty card.
  if (breakdown.length === 0) {
    return (
      <SlidingStatCard
        views={[{
          label:    'Savings',
          value:    formatCurrency(0),
          subtitle: 'Nothing recorded yet',
          color:    SAVINGS_COLOR,
          icon:     PiggyBank,
          href:     '/savings',
        }]}
      />
    );
  }

  const views: SlidingView[] = breakdown.map((group) => {
    const monthly = Number(group.monthly);

    return {
      label:    group.label,
      value:    formatCurrency(group.total),
      subtitle: monthly > 0
        ? `${formatCurrency(monthly)} this month · ${group.count} entr${group.count === 1 ? 'y' : 'ies'}`
        : `${group.count} entr${group.count === 1 ? 'y' : 'ies'} · nothing this month`,
      color: SAVINGS_COLOR,
      icon:  group.icon || PiggyBank,
      href:  '/savings',
    };
  });

  return <SlidingStatCard views={views} />;
};
