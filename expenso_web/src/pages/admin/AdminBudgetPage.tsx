import { AlertTriangle, CheckCircle2, TrendingUp, Wallet, X } from 'lucide-react';
import { useState } from 'react';
import { BudgetMonthPicker } from '../../components/BudgetMonthPicker';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { useAdminBudgetBreakdown } from '../../hooks/useAdmin';
import type { BudgetUserBreakdown } from '../../api/admin';

const USER_PALETTE = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316', '#ec4899'];

const fmt = (v: number) =>
  `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

const PERIOD_LABEL: Record<string, string> = { weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' };

function StatusBadge({ status }: { status: BudgetUserBreakdown['status'] }) {
  if (status === 'exceeded') return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
      <AlertTriangle className="h-3 w-3" /> Exceeded
    </span>
  );
  if (status === 'warning') return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
      <TrendingUp className="h-3 w-3" /> Warning
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
      <CheckCircle2 className="h-3 w-3" /> On Track
    </span>
  );
}

function CategoryCard({ cat, colorMap }: { cat: BudgetUserBreakdown; colorMap: Record<number, string> }) {
  const barWidth  = Math.min(cat.percentage, 100);
  const isOver    = cat.status === 'exceeded';
  const isWarn    = cat.status === 'warning';
  const barColor  = isOver ? 'bg-red-500' : isWarn ? 'bg-amber-400' : 'bg-green-500';
  const cardBorder = isOver ? 'border-red-200' : isWarn ? 'border-amber-200' : 'border-gray-100';
  const cardBg    = isOver ? 'bg-red-50/30' : 'bg-white';
  const totalUserSpent = cat.users.reduce((s, u) => s + u.spent, 0);

  return (
    <div className={`rounded-xl border ${cardBorder} ${cardBg} p-4 shadow-sm`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          {cat.category_icon && <span className="text-xl shrink-0">{cat.category_icon}</span>}
          {!cat.category_icon && cat.category_color && (
            <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: cat.category_color }} />
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{cat.category_name}</p>
            <span className="text-[11px] text-gray-400">{PERIOD_LABEL[cat.period] ?? cat.period}</span>
          </div>
        </div>
        <StatusBadge status={cat.status} />
      </div>

      {/* Progress bar */}
      <div className="mb-1.5 h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${barWidth}%` }}
        />
      </div>

      {/* Spent / limit */}
      <div className="flex items-center justify-between text-xs mb-3">
        <span className="text-gray-600">
          <span className={`font-semibold ${isOver ? 'text-red-600' : 'text-gray-800'}`}>{fmt(cat.total_spent)}</span>
          <span className="text-gray-400"> / {fmt(cat.limit)}</span>
        </span>
        {isOver ? (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">
            Over by {fmt(cat.total_spent - cat.limit)}
          </span>
        ) : (
          <span className="text-gray-400">{fmt(cat.remaining)} left</span>
        )}
      </div>

      {/* User distribution */}
      {cat.users.length > 0 && (
        <div>
          <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wide mb-1.5">User Distribution</p>

          {/* Stacked bar */}
          <div className="flex h-2 w-full overflow-hidden rounded-full mb-2">
            {cat.users.map((u) => {
              const pct = totalUserSpent > 0 ? (u.spent / totalUserSpent) * 100 : 0;
              return (
                <div
                  key={u.user_id}
                  className="h-full transition-all"
                  style={{ width: `${pct}%`, backgroundColor: colorMap[u.user_id] }}
                  title={`${u.name}: ${fmt(u.spent)}`}
                />
              );
            })}
          </div>

          {/* Legend */}
          <div className="space-y-1">
            {cat.users.map((u) => {
              const pct = totalUserSpent > 0 ? Math.round((u.spent / totalUserSpent) * 100) : 0;
              const color = colorMap[u.user_id];
              return (
                <div key={u.user_id} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                    <span className="text-gray-600 truncate">{u.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-medium text-gray-800">{fmt(u.spent)}</span>
                    <span className="text-gray-400 w-8 text-right">{pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {cat.users.length === 0 && (
        <p className="text-xs text-gray-400 italic">No spending recorded in this period.</p>
      )}
    </div>
  );
}

export const AdminBudgetPage = () => {
  // Start date of the month being viewed; undefined is the current one.
  const [month, setMonth] = useState<string | undefined>();
  const isPast = month !== undefined;
  const { data: breakdown, isLoading, error } = useAdminBudgetBreakdown(month);
  const [showExcessModal, setShowExcessModal] = useState(false);
  const [showNetBalance, setShowNetBalance]   = useState(false);

  const totalLimit        = breakdown?.reduce((s, c) => s + c.limit, 0) ?? 0;
  const totalSpent        = breakdown?.reduce((s, c) => s + c.total_spent, 0) ?? 0;
  const overallPct        = totalLimit > 0 ? Math.min(Math.round((totalSpent / totalLimit) * 100), 100) : 0;
  const overallStatus     = totalSpent >= totalLimit ? 'exceeded' : overallPct >= 70 ? 'warning' : 'ok';
  const exceededCats      = breakdown?.filter((c) => c.status === 'exceeded') ?? [];
  const exceededCount     = exceededCats.length;
  const warningCount      = breakdown?.filter((c) => c.status === 'warning').length ?? 0;
  const totalExcess         = exceededCats.reduce((s, c) => s + (c.total_spent - c.limit), 0);
  const totalActualRequired = breakdown?.reduce((s, c) => s + c.remaining, 0) ?? 0;
  const netBalance          = totalLimit - totalSpent;

  // Stable color map: same user always gets the same color across all categories
  const userColorMap: Record<number, string> = (() => {
    const allIds = [...new Set((breakdown ?? []).flatMap((c) => c.users.map((u) => u.user_id)))].sort((a, b) => a - b);
    return Object.fromEntries(allIds.map((id, i) => [id, USER_PALETTE[i % USER_PALETTE.length]]));
  })();

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <Wallet className="h-6 w-6 text-primary-600 shrink-0" />
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Budget Tracker</h1>
          <p className="text-sm text-gray-500 mt-0.5">Family spending vs budget limits</p>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <BudgetMonthPicker value={month} onChange={setMonth} />
        {isPast && <p className="text-xs text-gray-500">Earlier month: budgets and spending as they were.</p>}
      </div>

      {isLoading ? (
        <PageLoader />
      ) : error ? (
        <ErrorMessage message="Failed to load budget data." />
      ) : !breakdown || breakdown.length === 0 ? (
        <EmptyState
          title={isPast ? 'No budgets were set for this month' : 'No active budgets'}
          description={isPast ? 'Pick another month above.' : 'Set budget limits in Budget Planner to start tracking family spending here.'}
        />
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-white p-4 shadow-sm text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-1">Total Budget</p>
              <p className="text-xl font-bold text-gray-900">{fmt(totalLimit)}</p>
              <p className="text-xs text-gray-400 mt-0.5">{breakdown.length} categor{breakdown.length === 1 ? 'y' : 'ies'}</p>
            </div>

            <div className="rounded-xl bg-orange-50 p-4 shadow-sm text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-1">Total Spent</p>
              <p className="text-xl font-bold text-orange-600">{fmt(totalSpent)}</p>
              <p className="text-xs text-gray-400 mt-0.5">{overallPct}% of budget</p>
            </div>

            <div className="rounded-xl bg-blue-50 p-4 shadow-sm text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-1">
                {showNetBalance ? 'Net Balance' : isPast ? 'Unspent Budget' : 'Actual Required'}
              </p>
              <p className={`text-xl font-bold mb-1 ${showNetBalance && netBalance < 0 ? 'text-red-600' : 'text-blue-600'}`}>
                {showNetBalance
                  ? (netBalance < 0 ? `-${fmt(Math.abs(netBalance))}` : fmt(netBalance))
                  : fmt(totalActualRequired)}
              </p>
              <p className="text-xs text-gray-400 mb-2">
                {showNetBalance ? (netBalance < 0 ? 'Over total budget' : 'Total budget remaining') : isPast ? 'Left unspent' : 'Still needed this period'}
              </p>
              {/* Segmented toggle */}
              <div className="flex rounded-lg bg-blue-100 p-0.5 gap-0.5">
                <button
                  onClick={() => setShowNetBalance(false)}
                  className={`flex-1 rounded-md py-1 text-[10px] font-semibold transition-all ${
                    !showNetBalance
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-blue-400 hover:text-blue-600'
                  }`}
                >
                  {isPast ? 'Unspent' : 'Required'}
                </button>
                <button
                  onClick={() => setShowNetBalance(true)}
                  className={`flex-1 rounded-md py-1 text-[10px] font-semibold transition-all ${
                    showNetBalance
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-blue-400 hover:text-blue-600'
                  }`}
                >
                  Balance
                </button>
              </div>
            </div>

            <button
              onClick={() => exceededCount > 0 && setShowExcessModal(true)}
              className={`rounded-xl p-4 shadow-sm text-center transition-all ${
                totalExcess > 0
                  ? 'bg-red-50 hover:bg-red-100 cursor-pointer ring-1 ring-red-200'
                  : 'bg-green-50 cursor-default'
              }`}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-1">Excess Spent</p>
              <p className={`text-xl font-bold ${totalExcess > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {totalExcess > 0 ? `+${fmt(totalExcess)}` : fmt(0)}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {totalExcess > 0 ? `${exceededCount} categor${exceededCount > 1 ? 'ies' : 'y'} exceeded` : 'All within budget'}
              </p>
            </button>
          </div>

          {/* Alerts row */}
          {(exceededCount > 0 || warningCount > 0) && (
            <div className="flex flex-wrap gap-3">
              {exceededCount > 0 && (
                <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-100 px-3 py-2">
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                  <span className="text-sm font-medium text-red-700">
                    {exceededCount} budget{exceededCount > 1 ? 's' : ''} exceeded
                  </span>
                </div>
              )}
              {warningCount > 0 && (
                <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-100 px-3 py-2">
                  <TrendingUp className="h-4 w-4 text-amber-500" />
                  <span className="text-sm font-medium text-amber-700">
                    {warningCount} budget{warningCount > 1 ? 's' : ''} near limit
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Overall progress bar */}
          <div className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
              <span className="font-medium">Overall budget usage</span>
              <span className={`font-bold text-sm ${overallStatus === 'exceeded' ? 'text-red-600' : overallStatus === 'warning' ? 'text-amber-600' : 'text-green-600'}`}>
                {overallPct}%
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${overallStatus === 'exceeded' ? 'bg-red-500' : overallStatus === 'warning' ? 'bg-amber-400' : 'bg-green-500'}`}
                style={{ width: `${overallPct}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-400 mt-1.5">
              <span>{fmt(totalSpent)} spent</span>
              <span>{fmt(totalLimit)} limit</span>
            </div>
          </div>

          {/* Per-category grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {breakdown.map((cat) => (
              <CategoryCard key={cat.category_id} cat={cat} colorMap={userColorMap} />
            ))}
          </div>

          {/* Excess Spending Modal */}
          {showExcessModal && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4">
              <div className="w-full max-w-md rounded-2xl bg-white shadow-xl overflow-hidden">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100">
                      <AlertTriangle className="h-4 w-4 text-red-600" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900">Budget Exceeded</h3>
                      <p className="text-xs text-gray-400">{exceededCount} categor{exceededCount > 1 ? 'ies' : 'y'} over limit</p>
                    </div>
                  </div>
                  <button onClick={() => setShowExcessModal(false)} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 transition-colors">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
                  {exceededCats.map((c) => {
                    const overage = c.total_spent - c.limit;
                    const pct     = c.limit > 0 ? Math.round((c.total_spent / c.limit) * 100) : 0;
                    return (
                      <div key={c.category_id} className="flex items-center gap-3 px-5 py-3.5">
                        {c.category_icon ? (
                          <span className="text-2xl shrink-0">{c.category_icon}</span>
                        ) : (
                          <span className="h-6 w-6 rounded-full shrink-0" style={{ backgroundColor: c.category_color ?? '#ccc' }} />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900">{c.category_name}</p>
                          <p className="text-xs text-gray-400">
                            Spent {fmt(c.total_spent)} of {fmt(c.limit)} limit · {pct}% used
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">
                          +{fmt(overage)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="border-t border-gray-100 px-5 py-3 flex items-center justify-between bg-red-50">
                  <span className="text-xs font-medium text-red-700">Total excess</span>
                  <span className="text-sm font-bold text-red-700">+{fmt(totalExcess)}</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
