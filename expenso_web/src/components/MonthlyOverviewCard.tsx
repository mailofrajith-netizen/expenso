import { IndianRupee, Receipt, TrendingUp, Users } from 'lucide-react';
import { useDashboard } from '../hooks/useDashboard';
import { SlidingStatCard } from './SlidingStatCard';
import type { SlidingView } from './SlidingStatCard';

const formatCurrency = (value: number | string) =>
  `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;


interface MonthlyOverviewCardProps {
  /**
   * 'user'   — the signed-in member's own figures (user dashboard).
   * 'family' — the whole family's, headings prefixed "Family" (admin dashboard).
   */
  scope?: 'user' | 'family';
  /** Adds a family-expenses slide on the user dashboard. Ignored when scope is 'family'. */
  isAdmin?: boolean;
}

/**
 * Income, Expenses and Balance for the month in one sliding card.
 *
 * Each slide carries its own colour, so the card still reads as three distinct
 * figures rather than one number that changes. The colours are the same
 * card_*_color settings the separate cards used, so existing theme choices
 * carry over untouched.
 *
 * The individual/family expenses toggle the old Monthly Expenses card had is now
 * simply an extra slide for admins, rather than a second control competing with
 * the slider.
 */
export const MonthlyOverviewCard = ({ scope = 'user', isAdmin = false }: MonthlyOverviewCardProps) => {
  const { data } = useDashboard();
  if (!data) return null;

  const family = scope === 'family';
  const prefix = family ? 'Family ' : '';

  const income = family ? data.family_month_income : data.this_month_income;
  const spend  = family ? data.family_month_total  : data.this_month_total;

  // Income − (expenses + EMIs debited so far + savings). Computed server-side so
  // the EMI half is counted exactly once; see DashboardService.
  const balance = Number(
    family
      ? data.family_monthly_balance ?? data.family_net_balance ?? 0
      : data.monthly_balance ?? 0
  );
  const positive = balance >= 0;

  const fh          = data.financial_health ?? null;
  const incomeAlert = isAdmin && !!fh?.income_alert;

  const views: SlidingView[] = [
    {
      label: `${prefix}Monthly Income`,
      value: formatCurrency(income ?? '0.00'),
      color: 'var(--card-income-color, #138A7E)',
      icon:  TrendingUp,
      href:  family ? '/admin/income' : '/income',
    },
    {
      label:    `${prefix}Monthly Expenses`,
      value:    formatCurrency(spend ?? '0.00'),
      subtitle: family ? 'All family members' : 'Your expenses only',
      color:    'var(--card-expenses-color, #1565C0)',
      icon:     Receipt,
      href:     family ? '/admin/expenses' : '/expenses',
    },
  ];

  // Admins on their own dashboard keep access to the family total, which used to
  // be a toggle on the Monthly Expenses card.
  if (!family && isAdmin) {
    views.push({
      label:    'Family Monthly Expenses',
      value:    formatCurrency(data.family_month_total ?? '0.00'),
      subtitle: 'All family members',
      color:    'var(--card-expenses-color, #1565C0)',
      icon:     Users,
      href:     '/admin/expenses',
    });
  }

  views.push({
    label:    `${prefix}Monthly Balance`,
    value:    `${positive ? '' : '-'}${formatCurrency(Math.abs(balance))}`,
    subtitle: incomeAlert
      ? `⚠ ${fh?.income_used_pct?.toFixed(1)}% of income used this month`
      : positive
      ? 'After expenses, EMIs & savings'
      : 'Overspent this month',
    color:    incomeAlert ? '#F97316' : 'var(--card-balance-color, #374151)',
    icon:     IndianRupee,
    href:     family ? '/admin/expenses' : '/reports',
  });

  return <SlidingStatCard views={views} />;
};
