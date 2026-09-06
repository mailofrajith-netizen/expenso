import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { useDeleteDebt, useDebts } from '../../hooks/useDebts';
import type { DebtSummary } from '../../types';
import { formatDate } from '../../utils/dateFormat';

const formatCurrency = (value: number | string) =>
  `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function getOrdinalSuffix(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return s[(v - 20) % 10] ?? s[v] ?? s[0];
}

type TabFilter = 'active' | 'all';

export const DebtsPage = () => {
  const navigate = useNavigate();
  const [tab, setTab]           = useState<TabFilter>('active');
  const [deleteTarget, setDeleteTarget] = useState<DebtSummary | null>(null);

  const isActive = tab === 'active' ? true : undefined;
  const { data: debts, isLoading, error } = useDebts(isActive);
  const deleteMutation = useDeleteDebt();

  const totalOutstanding = (debts ?? []).reduce(
    (acc, d) => acc + Number(d.remaining_amount),
    0
  );
  const totalMonthlyEmi = (debts ?? []).reduce(
    (acc, d) => acc + Number(d.monthly_emi),
    0
  );
  const activeCount = (debts ?? []).filter((d) => d.is_active).length;

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      // error surfaces via deleteMutation.error
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/debts/new')}
          className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Debt
        </button>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Total Outstanding</p>
          <p className={`mt-1 text-2xl font-bold ${totalOutstanding > 0 ? 'text-red-600' : 'text-gray-400'}`}>
            {formatCurrency(totalOutstanding)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Monthly EMI Burden</p>
          <p className="mt-1 text-2xl font-bold text-primary-600">
            {formatCurrency(totalMonthlyEmi)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Active Loans</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{activeCount}</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1 rounded-lg bg-gray-100 p-1 w-fit">
        {(['active', 'all'] as TabFilter[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors capitalize ${
              tab === t
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t === 'active' ? 'Active' : 'All'}
          </button>
        ))}
      </div>

      {/* Debt Cards */}
      {isLoading ? (
        <PageLoader />
      ) : error ? (
        <ErrorMessage message="Failed to load debts." />
      ) : !debts?.length ? (
        <EmptyState
          title="No debts found"
          description={tab === 'active' ? 'No active debts. Great job!' : 'No debt entries yet.'}
          action={
            <button
              onClick={() => navigate('/debts/new')}
              className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
            >
              Add Debt
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {debts.map((debt) => {
            const fullyPaid = debt.paid_emis >= debt.total_emis;
            return (
              <div key={debt.id} className="rounded-xl bg-white p-5 shadow-sm space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">{debt.name}</h3>
                    {debt.lender && (
                      <p className="text-xs text-gray-500 mt-0.5">{debt.lender}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                    {fullyPaid ? (
                      <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
                        Fully Paid
                      </span>
                    ) : (
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        debt.is_active ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {debt.is_active ? 'Active' : 'Inactive'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                    <span>{debt.paid_emis} of {debt.total_emis} EMIs paid</span>
                    <span>{debt.remaining_emis} remaining</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-green-500 transition-all duration-500"
                      style={{ width: `${Math.min(debt.completion_percentage, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-1 text-right">
                    {debt.completion_percentage.toFixed(1)}% complete
                  </p>
                </div>

                {/* Info Row */}
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-gray-500">Monthly EMI</p>
                    <p className="font-semibold text-primary-700">{formatCurrency(debt.monthly_emi)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Remaining Amount</p>
                    <p className="font-semibold text-red-600">{formatCurrency(debt.remaining_amount)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Start Date</p>
                    <p className="font-medium text-gray-700">{formatDate(debt.start_date)}</p>
                  </div>
                  {debt.emi_debit_day != null && (
                    <div>
                      <p className="text-xs text-gray-500">Auto-Debit Day</p>
                      <p className="text-sm font-medium text-gray-700">
                        {debt.emi_debit_day}{getOrdinalSuffix(debt.emi_debit_day)} of every month
                      </p>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1 border-t border-gray-100">
                  {fullyPaid && (
                    <span className="flex-1 text-center text-xs font-medium text-green-600 py-1">
                      All EMIs cleared
                    </span>
                  )}
                  <Link
                    to={`/debts/${debt.id}/edit`}
                    className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-center text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => setDeleteTarget(debt)}
                    className="rounded-lg border border-red-100 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Debt"
        message="Are you sure you want to delete this debt entry? This action cannot be undone."
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};
