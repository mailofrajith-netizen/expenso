import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CategoryBadge } from '../../components/CategoryBadge';
import { DateRangeFilter } from '../../components/DateRangeFilter';
import { useCurrentMonthFilters } from '../../hooks/useCurrentMonthFilters';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { Pagination } from '../../components/Pagination';
import { PaymentMethodBadge } from '../../components/PaymentMethodBadge';
import { useCategories } from '../../hooks/useCategories';
import { useDeleteExpense, useExpenses } from '../../hooks/useExpenses';
import type { Expense, ExpenseFilters, PaymentMethod } from '../../types';
import { formatDate } from '../../utils/dateFormat';

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'card', label: 'Card' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
];

export const ExpensesPage = () => {
  const navigate = useNavigate();
  // Opens on the current month; the period picker reaches any other.
  const [filters, setFilters, filtersReady] = useCurrentMonthFilters<ExpenseFilters>({ page: 1 });
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

  const { data, isLoading: listLoading, error } = useExpenses(filters, filtersReady);
  const isLoading = listLoading || !filtersReady;
  const { data: categories } = useCategories();
  const deleteMutation = useDeleteExpense();

  const updateFilter = (key: keyof ExpenseFilters, value: string | number) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      // error is surfaced via deleteMutation.error in ConfirmDialog
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/expenses/new')}
          className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Expense
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative col-span-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search expenses..."
              onChange={(e) => updateFilter('search', e.target.value)}
              className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <select
            onChange={(e) => updateFilter('category_id', e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          >
            <option value="">All Categories</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            onChange={(e) => updateFilter('payment_method', e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          >
            <option value="">All Methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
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
          <ErrorMessage message="Failed to load expenses." className="m-4" />
        ) : !data?.data?.length ? (
          <EmptyState
            title="No expenses found"
            description="Try adjusting your filters or add a new expense."
            action={
              <button
                onClick={() => navigate('/expenses/new')}
                className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
              >
                Add Expense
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
                  <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Description</th>
                  <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Category</th>
                  <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Payment</th>
                  <th className="px-4 py-3 text-right text-[13px] font-semibold uppercase tracking-wide text-gray-500">Amount</th>
                  <th className="px-4 py-3 text-center text-[13px] font-semibold uppercase tracking-wide text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {data.data.map((expense) => (
                  <tr key={expense.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-gray-600">{formatDate(expense.expense_date)}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{expense.notes || '—'}</td>
                    <td className="px-4 py-3">
                      {expense.category && <CategoryBadge category={expense.category} />}
                    </td>
                    <td className="px-4 py-3">
                      <PaymentMethodBadge method={expense.payment_method} />
                    </td>
                    <td className="px-4 py-3 text-right text-base font-semibold text-gray-900">
                      {Number(expense.amount).toLocaleString('en-IN', {
                        style: 'currency',
                        currency: 'INR',
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => navigate(`/expenses/${expense.id}/edit`)}
                          className="rounded-md px-2.5 py-1 text-xs font-medium text-primary-600 hover:bg-primary-50 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget(expense)}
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
        title="Delete Expense"
        message="Are you sure you want to delete this expense? This action cannot be undone."
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};
