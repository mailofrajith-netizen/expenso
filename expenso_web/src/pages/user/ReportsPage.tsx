import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { useState } from 'react';
import { CategoryBadge } from '../../components/CategoryBadge';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { PaymentMethodBadge } from '../../components/PaymentMethodBadge';
import { StatCard } from '../../components/StatCard';
import { useCategories } from '../../hooks/useCategories';
import { useReports, downloadFile } from '../../hooks/useReports';
import { reportsApi } from '../../api/reports';
import type { ReportFilters } from '../../types';
import { formatDate } from '../../utils/dateFormat';
import { Receipt, IndianRupee } from 'lucide-react';

type Period = 'daily' | 'weekly' | 'monthly' | 'custom';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'custom', label: 'Custom Range' },
];

export const ReportsPage = () => {
  const [filters, setFilters] = useState<ReportFilters>({ period: 'monthly' });
  const [isExporting, setIsExporting] = useState<'pdf' | 'excel' | null>(null);

  const { data: categories } = useCategories();
  const { data, isLoading, error } = useReports(filters);

  const handleExport = async (type: 'pdf' | 'excel') => {
    setIsExporting(type);
    try {
      if (type === 'pdf') {
        const blob = await reportsApi.exportPdf(filters);
        downloadFile(blob, `expenso-report-${Date.now()}.pdf`);
      } else {
        const blob = await reportsApi.exportExcel(filters);
        downloadFile(blob, `expenso-report-${Date.now()}.xlsx`);
      }
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(null);
    }
  };

  const formatCurrency = (value: number | string) =>
    Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => handleExport('pdf')}
            disabled={isExporting !== null}
            className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-60 transition-colors"
          >
            <FileText className="h-4 w-4" />
            {isExporting === 'pdf' ? 'Exporting...' : 'Export PDF'}
          </button>
          <button
            onClick={() => handleExport('excel')}
            disabled={isExporting !== null}
            className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm font-medium text-green-700 hover:bg-green-100 disabled:opacity-60 transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {isExporting === 'excel' ? 'Exporting...' : 'Export Excel'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-600">Period</label>
            <select
              value={filters.period || 'monthly'}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, period: e.target.value as Period }))
              }
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            >
              {PERIODS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-600">Category</label>
            <select
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, category_id: e.target.value || undefined }))
              }
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            >
              <option value="">All Categories</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-600">From Date</label>
            <input
              type="date"
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, date_from: e.target.value || undefined }))
              }
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-600">To Date</label>
            <input
              type="date"
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, date_to: e.target.value || undefined }))
              }
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard
            title="Total Amount"
            value={formatCurrency(data.summary.total_amount)}
            icon={IndianRupee}
            iconColor="text-green-600"
            iconBg="bg-green-100"
          />
          <StatCard
            title="Total Transactions"
            value={data.summary.total_count}
            icon={Receipt}
            iconColor="text-primary-600"
            iconBg="bg-primary-100"
          />
        </div>
      )}

      {/* Expenses Table */}
      <div className="rounded-xl bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <PageLoader />
        ) : error ? (
          <ErrorMessage message="Failed to load report data." className="m-4" />
        ) : !data?.expenses?.length ? (
          <EmptyState
            title="No expenses found"
            description="No expenses match the selected filters."
          />
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Date</th>
                <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Description</th>
                <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Category</th>
                <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Payment</th>
                <th className="px-4 py-3 text-right text-[13px] font-semibold uppercase tracking-wide text-gray-500">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {data.expenses.map((expense) => (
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
                    {formatCurrency(Number(expense.amount))}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-gray-200 bg-gray-50">
              <tr>
                <td colSpan={4} className="px-4 py-3 text-sm font-semibold text-gray-700">Total</td>
                <td className="px-4 py-3 text-right text-sm font-bold text-gray-900">
                  {formatCurrency(data.summary.total_amount)}
                </td>
              </tr>
            </tfoot>
          </table>
          </div>
        )}
      </div>
    </div>
  );
};
