import { ArrowDownUp, CreditCard, HandCoins, IndianRupee, Receipt, TrendingDown, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import {
  CartesianGrid,
  Cell,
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
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { StatCard } from '../../components/StatCard';
import { useAdminAnalytics } from '../../hooks/useAdmin';
import { useDashboard } from '../../hooks/useDashboard';

const formatCurrency = (value: number | string) =>
  `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

const fmt = (v: string | number | undefined) =>
  `₹${Number(v ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

type TrendPeriod = '3M' | '6M';

export const AdminDashboardPage = () => {
  const { data: analytics, isLoading: analyticsLoading, error } = useAdminAnalytics();
  const { data: dash, isLoading: dashLoading } = useDashboard();
  const [trendPeriod, setTrendPeriod]       = useState<TrendPeriod>('3M');
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  const isLoading = analyticsLoading || dashLoading;

  if (isLoading) return <PageLoader />;
  if (error)     return <ErrorMessage message="Failed to load analytics data." />;
  if (!analytics || !dash) return null;

  const familyNetWorth   = Number(dash.family_net_worth   ?? 0);
  const familyNetBalance = Number(dash.family_net_balance  ?? 0);
  const networthPositive = familyNetWorth   >= 0;
  const balancePositive  = familyNetBalance >= 0;

  // ── Category trend data ──────────────────────────────────────────────────
  const categoryTrend = dash.category_trend ?? [];
  const monthsToShow  = trendPeriod === '3M' ? 3 : 6;

  // Build chart rows: [{month, Cat1, Cat2, ...}]
  type TrendRow = { month: string } & Record<string, number | string>;
  const monthSet = new Map<string, TrendRow>();
  categoryTrend.forEach((cat) => {
    cat.data.forEach((pt) => {
      if (!monthSet.has(pt.month)) monthSet.set(pt.month, { month: pt.month });
      const entry = monthSet.get(pt.month)!;
      entry[cat.category_name] = pt.total;
    });
  });
  const allTrendRows = Array.from(monthSet.values());
  const trendRows    = allTrendRows.slice(-monthsToShow);

  // Compute % change for each category (last month vs second-to-last month)
  const categoryChanges = categoryTrend.map((cat) => {
    const pts = cat.data.slice(-2);
    const prev = pts[0]?.total ?? 0;
    const curr = pts[1]?.total ?? 0;
    const change = prev > 0 ? ((curr - prev) / prev) * 100 : null;
    return { name: cat.category_name, color: cat.color, current: curr, change };
  }).sort((a, b) => Math.abs(b.change ?? 0) - Math.abs(a.change ?? 0)).slice(0, 6);

  // ── Spending by Category (donut) ─────────────────────────────────────────
  const pieData = (dash.category_totals ?? []).map((c) => ({
    name:  c.category_name,
    total: Number(c.total),
    color: c.category_color || '#1a73e8',
  }));
  const totalSpent = pieData.reduce((s, e) => s + e.total, 0);

  // ── Top spenders ─────────────────────────────────────────────────────────
  const spenders = analytics.top_spenders ?? [];

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Family Net Worth" value={`${networthPositive ? '' : '-'}${fmt(Math.abs(familyNetWorth))}`} icon={ArrowDownUp} subtitle={networthPositive ? 'Positive balance' : 'Negative balance'} gradient={networthPositive ? 'var(--card-networth-color, #40B5AD)' : '#991b1b'} href="/admin/expenses" />
        <StatCard title="Family Monthly Income" value={fmt(dash.family_month_income)} icon={TrendingUp} gradient="var(--card-income-color, #138A7E)" href="/admin/income" />
        <StatCard title="Family Monthly Expenses" value={fmt(dash.family_month_total)} icon={Receipt} gradient="var(--card-expenses-color, #1565C0)" href="/admin/expenses" />
        <StatCard title="Family Monthly Balance" value={`${balancePositive ? '' : '-'}${fmt(Math.abs(familyNetBalance))}`} icon={IndianRupee} subtitle={balancePositive ? 'Positive this month' : 'Negative this month'} gradient={balancePositive ? 'var(--card-balance-color, #2AAA8A)' : '#991b1b'} />
        <StatCard title="Family Savings" value={fmt(dash.family_month_savings)} icon={HandCoins} subtitle="This month" gradient="var(--card-savings-color, #008000)" />
        <StatCard title="Family Monthly EMI" value={fmt(dash.family_monthly_emi)} icon={CreditCard} subtitle="Pending this month" gradient="var(--card-emi-color, #4B5563)" />
      </div>

      {/* Charts row — Spending by Category LEFT, Trend RIGHT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* 1. Spending by Category — donut + list */}
        <div className="rounded-xl bg-white p-6 shadow-sm flex flex-col">
          <h2 className="mb-1 text-lg font-semibold text-gray-900">Spending by Category</h2>
          <p className="mb-4 text-xs text-gray-400">Family combined — {dash.period?.label}</p>
          {pieData.length > 0 ? (
            <div className="flex flex-col sm:flex-row items-start gap-4 flex-1">
              <div className="shrink-0 w-full sm:w-[180px] h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="total" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={24} paddingAngle={1} label={false} labelLine={false}
                      onMouseEnter={(d: any) => setHoveredCategory(d.name)} onMouseLeave={() => setHoveredCategory(null)}>
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} opacity={hoveredCategory && hoveredCategory !== entry.name ? 0.35 : 1} stroke={hoveredCategory === entry.name ? '#fff' : 'none'} strokeWidth={hoveredCategory === entry.name ? 2 : 0} style={{ cursor: 'pointer', transition: 'opacity 0.15s' }} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 min-w-0 w-full max-h-[200px] overflow-y-auto space-y-0.5 pr-0.5">
                {pieData.slice().sort((a, b) => b.total - a.total).map((entry) => {
                  const pct   = totalSpent > 0 ? ((entry.total / totalSpent) * 100).toFixed(1) : '0';
                  const isHov = hoveredCategory === entry.name;
                  return (
                    <div key={entry.name} onMouseEnter={() => setHoveredCategory(entry.name)} onMouseLeave={() => setHoveredCategory(null)}
                      className={`flex items-center gap-2 rounded-md px-2 py-1 cursor-default transition-colors ${isHov ? 'bg-gray-100' : 'hover:bg-gray-50'}`}>
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color, transform: isHov ? 'scale(1.3)' : 'scale(1)', transition: 'transform 0.15s' }} />
                      <span className={`flex-1 text-xs truncate ${isHov ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>{entry.name}</span>
                      <span className={`text-xs shrink-0 ${isHov ? 'font-bold text-gray-900' : 'font-semibold text-gray-800'}`}>{formatCurrency(entry.total)}</span>
                      <span className={`w-9 text-right text-[10px] shrink-0 ${isHov ? 'font-semibold text-gray-700' : 'text-gray-400'}`}>{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <EmptyState title="No data" description="No category data available yet." />
          )}
        </div>

        {/* 2. Category Spending Trend */}
        <div className="rounded-xl bg-white p-6 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-900">Category Spending Trend</h2>
            {/* Smaller 3M/6M buttons */}
            <div className="flex gap-0.5 rounded-md bg-gray-100 p-0.5">
              {(['3M', '6M'] as TrendPeriod[]).map((p) => (
                <button key={p} onClick={() => setTrendPeriod(p)}
                  className={`rounded px-2 py-0.5 text-[10px] font-semibold transition-colors ${trendPeriod === p ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Smaller % change badges */}
          {categoryChanges.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {categoryChanges.map((c) => (
                <span key={c.name} className="flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-medium border" style={{ borderColor: c.color + '55', backgroundColor: c.color + '15', color: c.color }}>
                  {c.name.length > 8 ? c.name.slice(0, 7) + '…' : c.name}
                  {c.change !== null && (
                    <span className={`flex items-center ${c.change >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                      {c.change >= 0 ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
                      {Math.abs(c.change).toFixed(1)}%
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}

          {trendRows.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trendRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ fontSize: '11px' }} />
                {categoryTrend.map((cat) => (
                  <Line key={cat.category_id} type="monotone" dataKey={cat.category_name} stroke={cat.color || '#1a73e8'} strokeWidth={2} dot={{ r: 3 }} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No trend data" description="Add expenses to see category trends." />
          )}
        </div>

      </div>

      {/* 3. Top Spenders — accent-colored headers, 3 top categories */}
      <div className="rounded-xl bg-white shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b" style={{ borderColor: 'var(--accent-ring, rgba(15,122,153,.2))' }}>
          <h2 className="text-lg font-semibold" style={{ color: 'var(--accent, #0F7A99)' }}>Top Spenders — {analytics.period.label}</h2>
          <p className="text-xs text-gray-400 mt-0.5">Family member spending breakdown</p>
        </div>
        {spenders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-gray-500 w-12">#</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-gray-500">Member</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-gray-500">Top Category</th>
                  <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-gray-500">Transactions</th>
                  <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-gray-500">Family Share</th>
                  <th className="px-4 py-3 text-right text-[11px] font-bold uppercase tracking-wider text-gray-500">Total Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(spenders as any[]).map((s, idx) => (
                  <tr key={s.user_id} className="hover:bg-gray-50 transition-colors">
                    {/* Rank */}
                    <td className="px-4 py-4">
                      <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${idx === 0 ? 'bg-amber-100 text-amber-700' : idx === 1 ? 'bg-gray-100 text-gray-600' : 'bg-gray-50 text-gray-400'}`}>
                        {idx + 1}
                      </span>
                    </td>
                    {/* Member */}
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-600">
                          {s.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-medium text-gray-900">{s.name}</span>
                      </div>
                    </td>
                    {/* Top 3 Categories */}
                    <td className="px-4 py-4">
                      {s.top_categories?.length > 0 ? (
                        <div className="space-y-1">
                          {s.top_categories.map((cat: any, ci: number) => (
                            <div key={ci} className="flex items-center gap-1.5">
                              <span className="text-sm">{cat.icon}</span>
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-gray-800 truncate">{cat.name}</p>
                                <p className="text-[10px] text-gray-400">{formatCurrency(cat.amount)}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : <span className="text-xs text-gray-400">—</span>}
                    </td>
                    {/* Transactions */}
                    <td className="px-4 py-4 text-right">
                      <span className="text-sm text-gray-600">{s.count}</span>
                    </td>
                    {/* Family Share */}
                    <td className="px-4 py-4 text-right">
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-xs font-semibold text-gray-700">{s.share_pct}%</span>
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-gray-100">
                          <div className="h-full rounded-full" style={{ width: `${Math.min(s.share_pct, 100)}%`, backgroundColor: 'var(--accent, #0F7A99)' }} />
                        </div>
                      </div>
                    </td>
                    {/* Total Spent */}
                    <td className="px-4 py-4 text-right">
                      <span className="text-base font-bold text-gray-900">{formatCurrency(s.total)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No spending data" description="No data available for this period." />
        )}
      </div>
    </div>
  );
};
