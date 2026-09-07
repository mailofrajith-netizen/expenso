import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  Receipt,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BudgetProgressBar } from '../../components/BudgetProgressBar';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { ExpenseCard } from '../../components/ExpenseCard';
import { PageLoader } from '../../components/LoadingSpinner';
import { StatCard } from '../../components/StatCard';
import { useAuth } from '../../hooks/useAuth';
import { useUserBudgets } from '../../hooks/useBudgets';
import { useDashboard } from '../../hooks/useDashboard';
import { useEmiAlerts } from '../../hooks/useDebts';
import { getActiveEmiAlerts } from '../../utils/emiAlerts';


const INCOME_TYPE_COLORS: Record<string, string> = {
  salary:     'bg-green-100 text-green-700',
  freelance:  'bg-teal-100 text-teal-700',
  business:   'bg-blue-100 text-blue-700',
  investment: 'bg-purple-100 text-purple-700',
  rental:     'bg-amber-100 text-amber-700',
  bonus:      'bg-orange-100 text-orange-700',
  gift:       'bg-pink-100 text-pink-700',
  other:      'bg-gray-100 text-gray-600',
};

const formatCurrency = (value: number | string) =>
  `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

/**
 * The Monthly Budget card steps through the same figures the Budgets page shows
 * as its four summary tiles (its third tile toggles between two, so there are
 * five views in all). Computed from the same useUserBudgets() data with the same
 * expressions, so the numbers always agree with that page.
 */
type BudgetView = {
  label:    string;
  value:    (b: BudgetTotals) => number;
  subtitle: (b: BudgetTotals) => string;
  /** Shown with a leading "+" and in a warning tone when non-zero. */
  isExcess?: boolean;
};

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

export const DashboardPage = () => {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const { data, isLoading, error } = useDashboard();
  // Same query key as the Budgets page, so React Query serves both from one cache
  // entry and the dashboard figures can never drift from that page.
  const { data: budgets } = useUserBudgets();
  const [budgetView, setBudgetView] = useState(0);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [expensesView, setExpensesView] = useState<'individual' | 'family'>('individual');

  const { data: emiAlerts } = useEmiAlerts();
  const activeAlerts = getActiveEmiAlerts(emiAlerts ?? []);

  if (isLoading) return <PageLoader />;
  if (error) return <ErrorMessage message="Failed to load dashboard data." />;
  if (!data) return null;

  // Monthly Balance = income − (expenses + EMIs debited so far + savings).
  // Computed server-side so the EMI half can be counted exactly once; see
  // DashboardService::getDashboardData.
  const monthlyBalance  = Number(data.monthly_balance ?? 0);
  const monthlyPositive = monthlyBalance >= 0;
  // Budget totals — identical expressions to BudgetsPage so the two always match.
  const budgetList      = budgets ?? [];
  const budgetLimit     = budgetList.reduce((s, b) => s + b.limit, 0);
  const budgetSpent     = budgetList.reduce((s, b) => s + b.spent, 0);
  const exceeded        = budgetList.filter((b) => b.status === 'exceeded');
  const budgetTotals: BudgetTotals = {
    count:          budgetList.length,
    limit:          budgetLimit,
    spent:          budgetSpent,
    pct:            budgetLimit > 0 ? Math.min(Math.round((budgetSpent / budgetLimit) * 100), 100) : 0,
    actualRequired: budgetList.reduce((s, b) => s + b.remaining, 0),
    netBalance:     budgetLimit - budgetSpent,
    excess:         exceeded.reduce((s, b) => s + (b.spent - b.limit), 0),
    exceededCount:  exceeded.length,
  };
  const view        = BUDGET_VIEWS[budgetView];
  const viewValue   = view.value(budgetTotals);
  const stepBudget  = (dir: 1 | -1) =>
    setBudgetView((i) => (i + dir + BUDGET_VIEWS.length) % BUDGET_VIEWS.length);

  const budgetStatuses    = data.budget_statuses ?? [];
  const budgetAlertsCount = data.budget_alerts_count ?? 0;
  const activeDebts       = data.active_debts ?? [];
  const categoryTrend     = data.category_trend ?? [];

  // ── Financial health alerts (admin only) ──────────────────────────────────
  const fh            = data.financial_health ?? null;
  const incomeAlert   = isAdmin && !!fh?.income_alert;
  const networthAlert = isAdmin && !!fh?.networth_alert;
  // ─────────────────────────────────────────────────────────────────────────

  const pieData = data.category_totals?.map((c) => ({
    name:  c.category_name,
    total: Number(c.total),
    color: c.category_color || '#1a73e8',
  })) ?? [];

  return (
    <div className="space-y-6">

      {/* ===== Section 1: Financial Overview — 2×2 grid ===== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Row 1 */}
        <StatCard
          title="Monthly Income"
          value={formatCurrency(data.this_month_income ?? '0.00')}
          icon={TrendingUp}
          gradient="var(--card-income-color, #138A7E)"
          href="/income"
        />
        {/* Monthly Expenses — individual / family toggle */}
        <div
          className="rounded-xl p-6 relative"
          style={{ background: 'var(--card-expenses-color, #1565C0)', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
        >
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-white/75">Monthly Expenses</p>
                {isAdmin && (
                  <button
                    onClick={() => setExpensesView(expensesView === 'individual' ? 'family' : 'individual')}
                    className="flex items-center gap-1"
                    title={expensesView === 'individual' ? 'Switch to Family' : 'Switch to Individual'}
                  >
                    <div className="relative">
                      <div className={`h-3.5 w-6 rounded-full transition-colors ${expensesView === 'individual' ? 'bg-white' : 'bg-white/30'}`} />
                      <div
                        className={`absolute top-0.5 h-2.5 w-2.5 rounded-full shadow transition-transform ${expensesView === 'individual' ? 'translate-x-3' : 'bg-white translate-x-0.5'}`}
                        style={expensesView === 'individual' ? { backgroundColor: 'var(--card-expenses-color, #1565C0)' } : undefined}
                      />
                    </div>
                    <span className="text-[10px] text-white/60 ml-1">
                      {expensesView === 'individual' ? 'Mine' : 'Family'}
                    </span>
                  </button>
                )}
              </div>
              <p className="text-2xl font-bold text-white">
                {formatCurrency(
                  isAdmin && expensesView === 'family'
                    ? data.family_month_total ?? '0.00'
                    : data.this_month_total ?? '0.00'
                )}
              </p>
              <p className="mt-0.5 text-xs text-white/60">
                {isAdmin && expensesView === 'family' ? 'All family members' : 'Your expenses only'}
              </p>
            </div>
            <div
              onClick={() => navigate('/expenses')}
              className="flex h-12 w-12 items-center justify-center rounded-lg bg-white/20 shrink-0 hover:bg-white/30 transition-colors cursor-pointer"
              title="Go to Expenses"
            >
              <Receipt className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        {/* Row 2 */}
        <StatCard
          title="Monthly Balance"
          value={`${monthlyPositive ? '' : '-'}${formatCurrency(Math.abs(monthlyBalance))}`}
          icon={IndianRupee}
          subtitle={
            incomeAlert
              ? `⚠ ${fh?.income_used_pct?.toFixed(1)}% of income used this month`
              : monthlyPositive ? 'After expenses, EMIs & savings' : 'Overspent this month'
          }
          gradient={incomeAlert ? '#F97316' : 'var(--card-balance-color, #374151)'}
          href="/reports"
        />

        {/* Monthly Budget — steps through the Budgets page summary figures */}
        <div
          className="rounded-xl p-6"
          style={{ background: 'var(--card-budget-color, #4F46E5)', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
        >
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-white/75">Monthly Budget</p>
                {budgetList.length > 0 && (
                  <div className="flex items-center gap-0.5">
                    <button
                      onClick={() => stepBudget(-1)}
                      className="rounded p-0.5 text-white/60 hover:bg-white/20 hover:text-white transition-colors"
                      aria-label="Previous budget figure"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-[10px] text-white/60 tabular-nums">
                      {budgetView + 1}/{BUDGET_VIEWS.length}
                    </span>
                    <button
                      onClick={() => stepBudget(1)}
                      className="rounded p-0.5 text-white/60 hover:bg-white/20 hover:text-white transition-colors"
                      aria-label="Next budget figure"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {budgetList.length > 0 ? (
                <>
                  <p className="mt-1 text-2xl font-bold text-white">
                    {view.isExcess && viewValue > 0
                      ? `+${formatCurrency(viewValue)}`
                      : viewValue < 0
                      ? `-${formatCurrency(Math.abs(viewValue))}`
                      : formatCurrency(viewValue)}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-white/75">{view.label}</p>
                  <p className="text-xs text-white/60">{view.subtitle(budgetTotals)}</p>
                </>
              ) : (
                <>
                  <p className="mt-1 text-2xl font-bold text-white">{formatCurrency(0)}</p>
                  <p className="mt-0.5 text-xs text-white/60">No budgets set yet</p>
                </>
              )}
            </div>
            <div
              onClick={() => navigate('/budgets')}
              className="flex h-12 w-12 items-center justify-center rounded-lg bg-white/20 shrink-0 hover:bg-white/30 transition-colors cursor-pointer"
              title="Go to Budgets"
            >
              <Wallet className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* ===== Financial Health Alert Banners (admin only) ===== */}
      {isAdmin && (incomeAlert || networthAlert) && (
        <div className="space-y-2">
          {incomeAlert && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-orange-500" />
                <div>
                  <p className="text-sm font-semibold text-orange-800">
                    Income Alert — {fh?.income_used_pct?.toFixed(1)}% of family income spent this month
                  </p>
                  <p className="text-xs text-orange-600 mt-0.5">
                    Family has consumed 95% or more of monthly income. Review spending to avoid a deficit.
                  </p>
                </div>
              </div>
            </div>
          )}
          {networthAlert && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                <div>
                  <p className="text-sm font-semibold text-red-800">
                    Balance Alert — Remaining balance may be insufficient
                  </p>
                  <p className="text-xs text-red-600 mt-0.5">
                    Remaining balance ₹{Number(fh?.remaining_balance).toLocaleString('en-IN')} is below
                    budget requirements ₹{Number(fh?.remaining_budget).toLocaleString('en-IN')}
                    {Number(fh?.upcoming_emi_total) > 0
                      ? ` + upcoming EMIs ₹${Number(fh?.upcoming_emi_total).toLocaleString('en-IN')} (due within 7 days)`
                      : ''
                    } (total needed: ₹{Number(fh?.safety_threshold).toLocaleString('en-IN')}).
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===== EMI Alert Banner ===== */}
      {activeAlerts.length > 0 && (
        <div className="space-y-2">
          {activeAlerts.map(({ alert, status }) => (
            <div key={alert.id} className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl px-4 py-3 ${
              status === 'due_today'
                ? 'bg-red-50 border border-red-200'
                : 'bg-amber-50 border border-amber-200'
            }`}>
              <div className="flex items-center gap-3">
                <span className="text-lg">{status === 'due_today' ? '🚨' : '⏰'}</span>
                <div>
                  <p className={`text-sm font-semibold ${status === 'due_today' ? 'text-red-800' : 'text-amber-800'}`}>
                    {status === 'due_today'
                      ? `${alert.name} EMI auto-debits TODAY`
                      : `${alert.name} EMI auto-debits TOMORROW`}
                  </p>
                  <p className={`text-xs ${status === 'due_today' ? 'text-red-600' : 'text-amber-600'}`}>
                    ₹{alert.monthly_emi} — {alert.remaining_emis} EMIs remaining
                    {status === 'due_tomorrow' && ' — Ensure sufficient balance in your account'}
                  </p>
                </div>
              </div>
              {status === 'due_today' && (
                <span className="shrink-0 rounded-lg bg-red-100 px-3 py-1.5 text-xs font-medium text-red-700">
                  Auto-debit active
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ===== Section 2: Spending by Category + Recent Expenses ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white p-6 shadow-sm flex flex-col">
          <h2 className="mb-1 text-lg font-semibold text-gray-900">Spending by Category</h2>
          <p className="mb-4 text-xs text-gray-400">Family combined — {data.period?.label ?? 'this month'}</p>
          {pieData.length > 0 ? (
            <div className="flex flex-col sm:flex-row items-start gap-4">
              {/* Donut chart — fixed size, left side */}
              {/* Donut chart with hover interaction */}
              <div className="shrink-0 w-full sm:w-[200px] h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="total"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      innerRadius={28}
                      paddingAngle={1}
                      label={false}
                      labelLine={false}
                      onMouseEnter={(data: any) => setHoveredCategory(data.name)}
                      onMouseLeave={() => setHoveredCategory(null)}
                    >
                      {pieData.map((entry, index) => (
                        <Cell
                          key={index}
                          fill={entry.color}
                          opacity={hoveredCategory && hoveredCategory !== entry.name ? 0.35 : 1}
                          stroke={hoveredCategory === entry.name ? '#fff' : 'none'}
                          strokeWidth={hoveredCategory === entry.name ? 2 : 0}
                          style={{ cursor: 'pointer', transition: 'opacity 0.15s' }}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Category list — max 15 rows visible, scroll beyond that */}
              <div className="flex-1 min-w-0 w-full h-[200px] overflow-y-auto space-y-0.5 pr-0.5">
                {pieData
                  .slice()
                  .sort((a, b) => b.total - a.total)
                  .map((entry) => {
                    const total      = pieData.reduce((s, e) => s + e.total, 0);
                    const pct        = total > 0 ? ((entry.total / total) * 100).toFixed(1) : '0';
                    const isHovered  = hoveredCategory === entry.name;
                    return (
                      <div
                        key={entry.name}
                        onMouseEnter={() => setHoveredCategory(entry.name)}
                        onMouseLeave={() => setHoveredCategory(null)}
                        className={`flex items-center gap-2 rounded-md px-2 py-1 cursor-default transition-colors ${
                          isHovered ? 'bg-gray-100' : 'hover:bg-gray-50'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0 transition-transform"
                          style={{
                            backgroundColor: entry.color,
                            transform: isHovered ? 'scale(1.3)' : 'scale(1)',
                          }}
                        />
                        <span className={`flex-1 text-xs truncate transition-colors ${isHovered ? 'text-gray-900 font-semibold' : 'text-gray-600'}`}>
                          {entry.name}
                        </span>
                        <span className={`text-xs shrink-0 transition-colors ${isHovered ? 'font-bold text-gray-900' : 'font-semibold text-gray-800'}`}>
                          {formatCurrency(entry.total)}
                        </span>
                        <span className={`w-9 text-right text-[10px] shrink-0 transition-colors ${isHovered ? 'text-gray-700 font-semibold' : 'text-gray-400'}`}>
                          {pct}%
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          ) : (
            <EmptyState title="No data" description="No category data available yet." />
          )}
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm flex flex-col">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Recent Expenses</h2>
          {data.recent_expenses?.length > 0 ? (
            <div className="flex-1 overflow-y-auto space-y-1.5">
              {data.recent_expenses.map((expense) => (
                <ExpenseCard key={expense.id} expense={expense} compact />
              ))}
            </div>
          ) : (
            <EmptyState title="No recent expenses" description="You haven't recorded any expenses yet." />
          )}
        </div>
      </div>

      {/* ===== Section 3: Budget Overview ===== */}
      {budgetStatuses.length > 0 && (
        <div className="space-y-3">
          {budgetAlertsCount > 0 && (
            <div className="flex items-center gap-3 rounded-lg bg-red-50 border border-red-200 px-4 py-3">
              <span className="text-red-600 font-semibold text-sm">
                {budgetAlertsCount} category budget{budgetAlertsCount !== 1 ? 's' : ''} exceeded this period
              </span>
              <Link to="/budgets" className="ml-auto text-xs text-red-600 underline hover:text-red-700">
                View Budgets
              </Link>
            </div>
          )}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Family Budget Overview</h2>
              <p className="text-xs text-gray-400 mt-0.5">Combined spending across all family members</p>
            </div>
            <Link to="/budgets" className="text-xs text-primary-600 hover:underline">
              View Budgets
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {budgetStatuses.map((budget) => (
              <BudgetProgressBar key={budget.category_id} budget={budget} />
            ))}
          </div>
        </div>
      )}

      {budgetStatuses.length === 0 && (
        <div className="rounded-xl bg-white p-4 shadow-sm text-sm text-gray-500">
          Set budget limits to track your spending —{' '}
          <Link to="/budgets" className="text-primary-600 hover:underline font-medium">
            Go to Budgets
          </Link>
        </div>
      )}

      {/* ===== Section 4: Charts ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left — Monthly Trend (ComposedChart: bars + savings line) */}
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Monthly Trend</h2>
          {data.monthly_trend?.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={data.monthly_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => `₹${v}`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Line
                  type="monotone"
                  dataKey="savings"
                  name="Savings"
                  stroke="#1558c0"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No data" description="No monthly data available yet." />
          )}
        </div>

        {/* Right — Category Spending Trend (LineChart) */}
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Category Spending Trend</h2>
          {categoryTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart
                data={(() => {
                  // Flatten category_trend into [{month: string, Cat1: number, ...}] format
                  type TrendRow = { month: string } & Record<string, number | string>;
                  const monthSet = new Map<string, TrendRow>();
                  categoryTrend.forEach((cat) => {
                    cat.data.forEach((point) => {
                      if (!monthSet.has(point.month)) {
                        monthSet.set(point.month, { month: point.month });
                      }
                      const entry = monthSet.get(point.month)!;
                      entry[cat.category_name] = point.total;
                    });
                  });
                  return Array.from(monthSet.values());
                })()}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => `₹${v}`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                {categoryTrend.map((cat) => (
                  <Line
                    key={cat.category_id}
                    type="monotone"
                    dataKey={cat.category_name}
                    stroke={cat.color}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No data" description="No category trend data available yet." />
          )}
        </div>
      </div>

      {/* ===== Section 5: Income by Type pills ===== */}
      {data.income_by_type?.length > 0 && (
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-gray-700">Income by Type — {data.period?.label}</h2>
          <div className="flex flex-wrap gap-2">
            {data.income_by_type.map((item) => (
              <span
                key={item.income_type}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium capitalize ${
                  INCOME_TYPE_COLORS[item.income_type] ?? 'bg-gray-100 text-gray-600'
                }`}
              >
                {item.income_type}
                <span className="font-semibold">{formatCurrency(item.total)}</span>
                <span className="opacity-60">({item.count})</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ===== Active Loans (moved here) ===== */}
      {activeDebts.length > 0 && (
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Active Loans</h2>
            <Link to="/debts" className="text-xs text-primary-600 hover:underline">View All</Link>
          </div>
          <div className="space-y-3">
            {activeDebts.map((debt) => (
              <div key={debt.id} className="flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-800 truncate">{debt.name}</span>
                    <span className="text-xs text-gray-500 shrink-0 ml-2">{debt.remaining_emis} EMIs left</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                    <div className="h-full rounded-full bg-primary-500 transition-all duration-500" style={{ width: `${Math.min(debt.completion_percentage, 100)}%` }} />
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xs font-semibold text-primary-700">
                    ₹{Number(debt.monthly_emi).toLocaleString('en-IN')}
                    <span className="font-normal text-gray-400">/mo</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
