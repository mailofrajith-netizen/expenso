import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DateRangeFilter } from '../../components/DateRangeFilter';
import { useCurrentMonthFilters } from '../../hooks/useCurrentMonthFilters';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { useAdminIncome } from '../../hooks/useAdmin';
import { useCreateIncome, useDeleteIncome, useUpdateIncome } from '../../hooks/useIncome';
import type { AdminIncomeFilters, Income, IncomeType } from '../../types';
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
  salary:     'bg-green-100 text-green-700',
  freelance:  'bg-blue-100 text-blue-700',
  business:   'bg-blue-200 text-blue-800',
  investment: 'bg-indigo-100 text-indigo-700',
  rental:     'bg-sky-100 text-sky-700',
  bonus:      'bg-primary-200 text-primary-800',
  gift:       'bg-blue-50 text-blue-500',
  other:      'bg-gray-100 text-gray-600',
};

const schema = z.object({
  source:       z.string().min(1, 'Source is required').max(255),
  amount:       z.number({ invalid_type_error: 'Enter a valid amount' }).positive('Must be positive'),
  income_type:  z.enum(['salary','freelance','business','investment','rental','bonus','gift','other'], {
    errorMap: () => ({ message: 'Select a type' }),
  }),
  income_date:  z.string().min(1, 'Date is required'),
  notes:        z.string().max(500).optional().default(''),
  is_recurring: z.boolean().default(false),
});

type FormData = z.infer<typeof schema>;

const formatCurrency = (value: number | string) =>
  `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const AdminIncomePage = () => {
  // Opens on the current month; the period picker reaches any other.
  const [filters, setFilters, filtersReady] = useCurrentMonthFilters<AdminIncomeFilters>({ page: 1 });
  const [modalOpen, setModalOpen]     = useState(false);
  const [editTarget, setEditTarget]   = useState<Income | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Income | null>(null);

  const { data, isLoading: listLoading, error } = useAdminIncome(filters, filtersReady);
  const isLoading = listLoading || !filtersReady;
  const createMutation = useCreateIncome();
  const updateMutation = useUpdateIncome();
  const deleteMutation = useDeleteIncome();

  const isEditing = !!editTarget;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      income_date:  new Date().toISOString().split('T')[0],
      income_type:  'salary',
      is_recurring: false,
    },
  });

  useEffect(() => {
    if (editTarget) {
      reset({
        source:       editTarget.source,
        amount:       Number(editTarget.amount),
        income_type:  editTarget.income_type,
        income_date:  editTarget.income_date,
        notes:        editTarget.notes || '',
        is_recurring: editTarget.is_recurring,
      });
    }
  }, [editTarget, reset]);

  const updateFilter = (key: keyof AdminIncomeFilters, value: string | number) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
  };

  const openAddModal = () => {
    setEditTarget(null);
    reset({
      source: '', notes: '', income_date: new Date().toISOString().split('T')[0],
      income_type: 'salary', is_recurring: false,
    });
    setModalOpen(true);
  };

  const openEditModal = (income: Income) => {
    setEditTarget(income);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditTarget(null);
  };

  const onSubmit = async (data: FormData) => {
    try {
      if (isEditing && editTarget) {
        await updateMutation.mutateAsync({ id: editTarget.id, data });
      } else {
        await createMutation.mutateAsync(data);
      }
      closeModal();
    } catch {
      // error shown inline
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      // error surfaced via deleteMutation.error
    }
  };

  const visibleTotal = data?.data?.reduce((sum, item) => sum + Number(item.amount), 0) ?? 0;
  const mutationError = (isEditing ? updateMutation.error : createMutation.error) as
    { response?: { data?: { message?: string } } } | null;

  const inputClass =
    'w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 transition-colors';
  const labelClass = 'mb-1.5 block text-sm font-medium text-gray-700';
  const errClass   = 'mt-1 text-xs text-red-600';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={openAddModal}
          className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Income
        </button>
      </div>

      {/* Summary */}
      {data && data.data.length > 0 && (
        <div className="rounded-xl bg-white p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">Total Income (visible)</p>
            <p className="mt-1 text-2xl font-bold text-green-600">{formatCurrency(visibleTotal)}</p>
          </div>
          <div className="text-sm text-gray-400">
            {data.total} record{data.total !== 1 ? 's' : ''} total
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by source..."
              onChange={(e) => updateFilter('search', e.target.value)}
              className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <select
            onChange={(e) => updateFilter('income_type', e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500"
          >
            <option value="">All Types</option>
            {INCOME_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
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
            description="No income records match the selected filters."
            action={
              <button
                onClick={openAddModal}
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
                  {['User', 'Date', 'Source', 'Type', 'Recurring', 'Amount', 'Actions'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {data.data.map((income) => (
                  <tr key={income.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      {income.user ? (
                        <>
                          <p className="text-sm font-medium text-gray-900">{income.user.name}</p>
                          <p className="text-xs text-gray-400">{income.user.email}</p>
                        </>
                      ) : (
                        <span className="text-sm text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{formatDate(income.income_date)}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{income.source}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${TYPE_BADGE_CLASS[income.income_type as IncomeType] ?? 'bg-gray-100 text-gray-600'}`}>
                        {income.income_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {income.is_recurring ? (
                        <span className="inline-flex items-center gap-1 text-primary-600">
                          <RefreshCw className="h-3.5 w-3.5" />
                          Yes
                        </span>
                      ) : (
                        <span className="text-gray-400">No</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-base font-semibold text-green-600">
                      {formatCurrency(income.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditModal(income)}
                          className="rounded-md p-1.5 text-gray-400 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(income)}
                          className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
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

      {/* Add / Edit Modal */}
      <Modal isOpen={modalOpen} onClose={closeModal} title={isEditing ? 'Edit Income' : 'Add Income'}>
        {mutationError && (
          <ErrorMessage
            message={mutationError?.response?.data?.message || 'Failed to save income.'}
            className="mb-4"
          />
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className={labelClass}>Income Source <span className="text-red-500">*</span></label>
            <input
              {...register('source')}
              type="text"
              placeholder="e.g. Monthly Salary, Freelance Project"
              className={inputClass}
            />
            {errors.source && <p className={errClass}>{errors.source.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Amount <span className="text-red-500">*</span></label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-500">₹</span>
                <input
                  {...register('amount', { valueAsNumber: true })}
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  className={`${inputClass} pl-7`}
                />
              </div>
              {errors.amount && <p className={errClass}>{errors.amount.message}</p>}
            </div>
            <div>
              <label className={labelClass}>Date <span className="text-red-500">*</span></label>
              <input
                {...register('income_date')}
                type="date"
                max={new Date().toISOString().split('T')[0]}
                className={inputClass}
              />
              {errors.income_date && <p className={errClass}>{errors.income_date.message}</p>}
            </div>
          </div>

          <div>
            <label className={labelClass}>Income Type <span className="text-red-500">*</span></label>
            <select {...register('income_type')} className={inputClass}>
              {INCOME_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            {errors.income_type && <p className={errClass}>{errors.income_type.message}</p>}
          </div>

          <div>
            <label className={labelClass}>Notes (optional)</label>
            <textarea
              {...register('notes')}
              rows={2}
              placeholder="Any additional details..."
              className={`${inputClass} resize-none`}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-3">
            <div className="relative">
              <input
                type="checkbox"
                className="sr-only"
                checked={watch('is_recurring')}
                onChange={(e) => setValue('is_recurring', e.target.checked)}
              />
              <div className={`h-5 w-9 rounded-full transition-colors ${watch('is_recurring') ? 'bg-primary-600' : 'bg-gray-300'}`} />
              <div className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${watch('is_recurring') ? 'translate-x-4' : 'translate-x-0.5'}`} />
            </div>
            <span className="text-sm text-gray-700">This is a recurring income</span>
          </label>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={closeModal}
              className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60 transition-colors"
            >
              {isSubmitting ? 'Saving...' : isEditing ? 'Update Income' : 'Add Income'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Income"
        message={`Are you sure you want to delete "${deleteTarget?.source}"? This cannot be undone.`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
        variant="danger"
      />
    </div>
  );
};
