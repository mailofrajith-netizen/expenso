import { Plus, RefreshCw, Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DateRangeFilter } from '../../components/DateRangeFilter';
import { useCurrentMonthFilters } from '../../hooks/useCurrentMonthFilters';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { Pagination } from '../../components/Pagination';
import { useDeleteIncome, useIncomes } from '../../hooks/useIncome';
import type { Income, IncomeFilters, IncomeType } from '../../types';
import { formatDate } from '../../utils/dateFormat';

const INCOME_TYPES: { value: IncomeType; label: string }[] = [
  { value: 'salary',     label: 'Salary' },
  { value: 'freelance',  label: 'Freelance' },
  { value: 'business',   label: 'Business' },
  { value: 'investment', label: 'Investment' },
  { value: 'rental',     label: 'Rental' },
  { value: 'bonus',      label: 'Bonus' },
  { value: 'gift',       label: 'Gift' },
  { value: 'other',      label: 'Other' },
];

const TYPE_BADGE_CLASS: Record<IncomeType, string> = {
  salary:     'bg-primary-100 text-primary-700',
  freelance:  'bg-blue-100 text-blue-700',
  business:   'bg-blue-200 text-blue-800',
  investment: 'bg-indigo-100 text-indigo-700',
  rental:     'bg-sky-100 text-sky-700',
  bonus:      'bg-primary-200 text-primary-800',
  gift:       'bg-blue-50 text-blue-500',
  other:      'bg-gray-100 text-gray-600',
};

const formatCurrency = (value: number | string) =>
  `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const IncomePage = () => {
  const navigate = useNavigate();
  // Opens on the current month; the period picker reaches any other.
  const [filters, setFilters, filtersReady] = useCurrentMonthFilters<IncomeFilters>({ page: 1 });
  const [deleteTarget, setDeleteTarget] = useState<Income | null>(null);

  const { data, isLoading: listLoading, error } = useIncomes(filters, filtersReady);
  const isLoading = listLoading || !filtersReady;
  const deleteMutation = useDeleteIncome();

  const updateFilter = (key: keyof IncomeFilters, value: string | number) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
  };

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
          onClick={() => navigate('/income/new')}
          className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Income
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative col-span-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search income..."
              onChange={(e) => updateFilter('search', e.target.value)}
              className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <select
            onChange={(e) => updateFilter('income_type', e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          >
            <option value="">All Types</option>
            {INCOME_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <div className="col-span-full border-t border-gray-100 pt-3">
            <DateRangeFilter
              from={filters.date_from}
              to={filters.date_to}
              onChange={(date_from, date_to) => setFilters((prev) => ({ ...prev, date_from, date_to, page: 1 }))}
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <PageLoader />
        ) : error ? (
          <ErrorMessage message="Failed to load income." className="m-4" />
        ) : !data?.data?.length ? (
          <EmptyState
            title="No income found"
            description="Try adjusting your filters or add a new income entry."
            action={
              <button
                onClick={() => navigate('/income/new')}
                className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
              >
                Add Income
              </button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Date</th>
                  <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Source</th>
                  <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Type</th>
                  <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Recurring</th>
                  <th className="px-4 py-3 text-right text-[13px] font-semibold uppercase tracking-wide text-gray-500">Amount</th>
                  <th className="px-4 py-3 text-center text-[13px] font-semibold uppercase tracking-wide text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {data.data.map((income) => (
                  <tr key={income.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-gray-600">{formatDate(income.income_date)}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{income.source}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          TYPE_BADGE_CLASS[income.income_type] ?? 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {income.income_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {income.is_recurring ? (
                        <span className="inline-flex items-center gap-1 text-primary-600">
                          <RefreshCw className="h-3.5 w-3.5" />
                          Yes
                        </span>
                      ) : (
                        <span className="text-gray-400">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-base font-semibold text-green-600">
                      {formatCurrency(income.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => navigate(`/income/${income.id}/edit`)}
                          className="rounded-md px-2.5 py-1 text-xs font-medium text-primary-600 hover:bg-primary-50 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget(income)}
                          className="rounded-md px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            <div className="px-4 py-3">
              <Pagination
                currentPage={data.current_page}
                lastPage={data.last_page}
                total={data.total}
                perPage={data.per_page}
                onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
              />
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Income"
        message="Are you sure you want to delete this income entry? This action cannot be undone."
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};
