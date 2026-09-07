import { Landmark, LineChart, Repeat, ShieldCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useDashboard } from '../hooks/useDashboard';
import type { SavingsBreakdown, SavingsGroupTotals } from '../types';
import { SlidingStatCard } from './SlidingStatCard';
import type { SlidingView } from './SlidingStatCard';

const formatCurrency = (value: number | string) =>
  `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

const SAVINGS_COLOR = 'var(--card-savings-color, #008000)';

const GROUPS: { key: keyof SavingsBreakdown; label: string; icon: LucideIcon }[] = [
  { key: 'sip',       label: 'SIPs',       icon: LineChart },
  { key: 'rd',        label: 'RDs',        icon: Repeat },
  { key: 'fd',        label: 'FDs',        icon: Landmark },
  { key: 'insurance', label: 'Insurances', icon: ShieldCheck },
];

const EMPTY: SavingsGroupTotals = { monthly: '0.00', total: '0.00', count: 0 };

interface MonthlySavingsCardProps {
  /** 'family' uses the whole family's figures and prefixes the heading. */
  scope?: 'user' | 'family';
}

/**
 * Savings card that slides through SIPs, RDs, FDs and Insurances.
 *
 * The headline figure is all-time invested, since that is the number that
 * matters for a holding; the month's contribution is the subtitle.
 *
 * Grouping happens server-side, matching on either the saving category or the
 * type — the two entry paths in this app populate different columns. See
 * DashboardService::SAVINGS_GROUPS.
 */
export const MonthlySavingsCard = ({ scope = 'user' }: MonthlySavingsCardProps) => {
  const { data } = useDashboard();
  if (!data) return null;

  const family    = scope === 'family';
  const breakdown = (family ? data.family_savings_breakdown : data.savings_breakdown) ?? null;
  const prefix    = family ? 'Family ' : '';

  const views: SlidingView[] = GROUPS.map(({ key, label, icon }) => {
    const g       = breakdown?.[key] ?? EMPTY;
    const monthly = Number(g.monthly);

    return {
      label: `${prefix}${label}`,
      value: formatCurrency(g.total),
      subtitle: g.count === 0
        ? 'Nothing recorded yet'
        : monthly > 0
        ? `${formatCurrency(monthly)} this month · ${g.count} entr${g.count === 1 ? 'y' : 'ies'}`
        : `${g.count} entr${g.count === 1 ? 'y' : 'ies'} · nothing this month`,
      color: SAVINGS_COLOR,
      icon,
      href:  '/savings',
    };
  });

  return <SlidingStatCard title={`${prefix}Savings`} views={views} />;
};
