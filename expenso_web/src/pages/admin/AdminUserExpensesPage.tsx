import { ChevronRight, X } from 'lucide-react';
import { useState } from 'react';
import { CategoryBadge } from '../../components/CategoryBadge';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { Pagination } from '../../components/Pagination';
import { PaymentMethodBadge } from '../../components/PaymentMethodBadge';
import { useUserMonthlySummary, useUserExpenses } from '../../hooks/useAdmin';
import type { UserMonthlySummary } from '../../api/admin';
import type { ExpenseFilters } from '../../types';
import { formatDate } from '../../utils/dateFormat';

const formatCurrency = (v: string | number) =>
  `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

const now = new Date();
const MONTH_LABEL = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

export const AdminUserExpensesPage = () => {
  const { data: summary, isLoading, error } = useUserMonthlySummary();
  const [selectedUser, setSelectedUser] = useState<UserMonthlySummary | null>(null);
  const [detailFilters, setDetailFilters] = useState<ExpenseFilters>({ page: 1 });

  const { data: detailData, isLoading: detailLoading } = useUserExpenses(
    selectedUser?.id ?? null,
    detailFilters,
  );

  const openDetail = (user: UserMonthlySummary) => {
    setSelectedUser(user);
    setDetailFilters({ page: 1 });
  };

  const closeDetail = () => {
    setSelectedUser(null);
    setDetailFilters({ page: 1 });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">User Expenses</h1>
        <p className="text-sm text-gray-500 mt-0.5">Side-by-side monthly overview — {MONTH_LABEL}</p>
      </div>

      {isLoading ? (
        <PageLoader />
      ) : error ? (
        <ErrorMessage message="Failed to load user summary." />
      ) : !summary?.length ? (
        <EmptyState title="No users" description="No family members found." />
      ) : (
        <div className="rounded-xl bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {['User', 'Monthly Income', 'Monthly Expenses', 'Balance', 'Top Categories', ''].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[12px] font-semibold uppercase tracking-wide text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {summary.map((user) => {
                  const balance = Number(user.month_balance);
                  return (
                    <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="text-sm font-semibold text-gray-900">{user.name}</p>
                        <p className="text-xs text-gray-400">{user.email}</p>
                        <span className={`inline-block mt-0.5 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          user.role === 'admin' ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-green-700">
                        {formatCurrency(user.month_income)}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-red-700">
                        {formatCurrency(user.month_expenses)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-sm font-bold ${balance >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                          {balance < 0 ? '−' : ''}{formatCurrency(Math.abs(balance))}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {user.top_categories.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {user.top_categories.map((c) => (
                              <span
                                key={c.name}
                                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
                                style={{ backgroundColor: c.color || '#6b7280' }}
                              >
                                {c.name}
                                <span className="opacity-80 font-normal">{formatCurrency(c.total)}</span>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">No expenses</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => openDetail(user)}
                          className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-primary-400 hover:text-primary-700 transition-colors"
                        >
                          View
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User Expense Detail Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl bg-white shadow-xl mt-8 mb-8">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900">{selectedUser.name}</h3>
                <p className="text-xs text-gray-500">{selectedUser.email} · All expenses</p>
              </div>
              <button
                onClick={closeDetail}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Filters */}
            <div className="px-5 py-3 border-b border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="date"
                onChange={(e) => setDetailFilters((f) => ({ ...f, date_from: e.target.value || undefined, page: 1 }))}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500"
                placeholder="From"
              />
              <input
                type="date"
                onChange={(e) => setDetailFilters((f) => ({ ...f, date_to: e.target.value || undefined, page: 1 }))}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500"
                placeholder="To"
              />
            </div>

            {/* Table */}
            <div className="p-5">
              {detailLoading ? (
                <PageLoader />
              ) : !detailData?.data?.length ? (
                <EmptyState title="No expenses" description="No expenses found for this user." />
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-100">
                          {['Date', 'Description', 'Category', 'Payment', 'Amount'].map((h) => (
                            <th key={h} className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-400">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {detailData.data.map((expense) => (
                          <tr key={expense.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-3 py-2 text-xs text-gray-600">{formatDate(expense.expense_date)}</td>
                            <td className="px-3 py-2 text-sm font-medium text-gray-900">{expense.notes || '—'}</td>
                            <td className="px-3 py-2">
                              {expense.category && <CategoryBadge category={expense.category} />}
                            </td>
                            <td className="px-3 py-2">
                              <PaymentMethodBadge method={expense.payment_method} />
                            </td>
                            <td className="px-3 py-2 text-sm font-semibold text-gray-900">
                              {Number(expense.amount).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-3">
                    <Pagination
                      currentPage={detailData.current_page}
                      lastPage={detailData.last_page}
                      total={detailData.total}
                      perPage={detailData.per_page}
                      onPageChange={(page) => setDetailFilters((f) => ({ ...f, page }))}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
