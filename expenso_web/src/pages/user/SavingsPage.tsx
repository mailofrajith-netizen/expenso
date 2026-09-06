import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, PencilLine, Plus, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { Pagination } from '../../components/Pagination';
import {
  useCreateLumpsum, useDeleteLumpsum, useDeleteSaving,
  useLumpsumSavings, useSavings, useUpdateLumpsum,
} from '../../hooks/useSavings';
import { useDashboard } from '../../hooks/useDashboard';
import type { LumpsumFormData, Saving, SavingFilters, SavingType } from '../../types';
import { formatDate } from '../../utils/dateFormat';

const SAVING_TYPES: { value: SavingType; label: string }[] = [
  { value: 'fd',              label: 'Fixed Deposit' },
  { value: 'rd',              label: 'Recurring Deposit' },
  { value: 'savings_account', label: 'Savings Account' },
  { value: 'ppf',             label: 'PPF' },
  { value: 'mutual_fund',     label: 'Mutual Fund' },
  { value: 'other',           label: 'Other' },
];

const LUMPSUM_TYPES: { value: SavingType; label: string }[] = [
  { value: 'fd',          label: 'Fixed Deposit (FD)' },
  { value: 'rd',          label: 'Recurring Deposit (RD)' },
  { value: 'ppf',         label: 'PPF' },
  { value: 'mutual_fund', label: 'Mutual Fund' },
  { value: 'gold_etf',    label: 'Gold ETF' },
  { value: 'stocks',      label: 'Stocks' },
  { value: 'other',       label: 'Other' },
];

const TYPE_LABEL: Record<string, string> = {
  fd:              'Fixed Deposit',
  rd:              'Recurring Deposit',
  savings_account: 'Savings Account',
  ppf:             'PPF',
  mutual_fund:     'Mutual Fund',
  gold_etf:        'Gold ETF',
  stocks:          'Stocks',
  other:           'Other',
};

const TYPE_BADGE_CLASS: Record<string, string> = {
  fd:              'bg-primary-100 text-primary-700',
  rd:              'bg-blue-100 text-blue-700',
  savings_account: 'bg-sky-100 text-sky-700',
  ppf:             'bg-indigo-100 text-indigo-700',
  mutual_fund:     'bg-blue-200 text-blue-800',
  gold_etf:        'bg-yellow-100 text-yellow-700',
  stocks:          'bg-green-100 text-green-700',
  other:           'bg-gray-100 text-gray-600',
};

const formatCurrency = (value: number | string) =>
  `₹${Number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const lumpsumSchema = z.object({
  type:        z.enum(['fd','rd','ppf','mutual_fund','gold_etf','stocks','other'] as const),
  amount:      z.coerce.number().positive('Amount must be positive'),
  description: z.string().min(1, 'Description is required').max(500),
  date:        z.string().min(1, 'Date is required'),
  notes:       z.string().max(500).optional(),
});
type LumpsumForm = z.infer<typeof lumpsumSchema>;

export const SavingsPage = () => {
  const navigate = useNavigate();

  const [filters, setFilters]             = useState<SavingFilters>({ page: 1, is_lumpsum: false });
  const [deleteTarget, setDeleteTarget]   = useState<Saving | null>(null);
  const [totalVisible, setTotalVisible]   = useState(false);
  const [lumpsumModal, setLumpsumModal]   = useState<'add' | 'edit' | null>(null);
  const [editLumpsum, setEditLumpsum]     = useState<Saving | null>(null);
  const [lumpsumDeleteTarget, setLumpsumDeleteTarget] = useState<Saving | null>(null);
  const [lumpsumError, setLumpsumError]   = useState('');

  const { data, isLoading, error }                      = useSavings(filters);
  const { data: lumpsumData, isLoading: lumpsumLoading} = useLumpsumSavings();
  const { data: dashboard }                             = useDashboard();
  const deleteMutation = useDeleteSaving();
  const createLumpsum  = useCreateLumpsum();
  const updateLumpsum  = useUpdateLumpsum();
  const deleteLumpsum  = useDeleteLumpsum();

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<LumpsumForm>({
    resolver: zodResolver(lumpsumSchema),
    defaultValues: { type: 'fd', date: new Date().toISOString().split('T')[0] },
  });

  const updateFilter = (key: keyof SavingFilters, value: string | number) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
  };

  const handleDeleteRegular = async () => {
    if (!deleteTarget) return;
    await deleteMutation.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  const openAddLumpsum = () => {
    setEditLumpsum(null);
    setLumpsumError('');
    reset({ type: 'fd', date: new Date().toISOString().split('T')[0], description: '', notes: '' });
    setLumpsumModal('add');
  };

  const openEditLumpsum = (saving: Saving) => {
    setEditLumpsum(saving);
    setLumpsumError('');
    reset({
      type:        (saving.type as LumpsumForm['type']) ?? 'fd',
      amount:      Number(saving.amount),
      description: saving.description ?? '',
      date:        saving.date,
      notes:       saving.notes ?? '',
    });
    setLumpsumModal('edit');
  };

  const closeLumpsumModal = () => {
    setLumpsumModal(null);
    setEditLumpsum(null);
    setLumpsumError('');
    reset();
  };

  const onLumpsumSubmit = async (formData: LumpsumForm) => {
    setLumpsumError('');
    try {
      if (lumpsumModal === 'edit' && editLumpsum) {
        await updateLumpsum.mutateAsync({ id: editLumpsum.id, data: formData });
      } else {
        await createLumpsum.mutateAsync(formData as LumpsumFormData);
      }
      closeLumpsumModal();
    } catch {
      setLumpsumError('Failed to save. Please try again.');
    }
  };

  const handleDeleteLumpsum = async () => {
    if (!lumpsumDeleteTarget) return;
    await deleteLumpsum.mutateAsync(lumpsumDeleteTarget.id);
    setLumpsumDeleteTarget(null);
  };

  const lumpsumList  = lumpsumData?.data ?? [];
  const lumpsumTotal = lumpsumList.reduce((s, l) => s + Number(l.amount), 0);

  return (
    <div className="space-y-5">

      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/savings/new')}
          className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Saving
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Total Savings (All-Time)</p>
          <p className="mt-1 text-2xl font-bold text-green-600">
            {formatCurrency(dashboard?.all_time_savings ?? '0.00')}
          </p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">This Month</p>
          <p className="mt-1 text-2xl font-bold text-primary-600">
            {formatCurrency(dashboard?.this_month_savings ?? '0.00')}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative col-span-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search savings..."
              onChange={(e) => updateFilter('search', e.target.value)}
              className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <select
            onChange={(e) => updateFilter('type', e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          >
            <option value="">All Types</option>
            {SAVING_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <input type="date" onChange={(e) => updateFilter('date_from', e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100" />
          <input type="date" onChange={(e) => updateFilter('date_to', e.target.value)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100" />
        </div>
      </div>

      {/* Regular Savings Table */}
      <div className="rounded-xl bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <PageLoader />
        ) : error ? (
          <ErrorMessage message="Failed to load savings." className="m-4" />
        ) : !data?.data?.length ? (
          <EmptyState
            title="No savings found"
            description="Try adjusting your filters or add a new saving entry."
            action={
              <button onClick={() => navigate('/savings/new')} className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">
                Add Saving
              </button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    {['Date', 'Description', 'Type', 'Amount', 'Actions'].map((h) => (
                      <th key={h} className={`px-4 py-3 text-[13px] font-semibold uppercase tracking-wide text-gray-500 ${h === 'Amount' ? 'text-right' : h === 'Actions' ? 'text-center' : 'text-left'}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {data.data.map((saving) => (
                    <tr key={saving.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-sm text-gray-600">{formatDate(saving.date)}</td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{saving.description}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_BADGE_CLASS[saving.type] ?? 'bg-gray-100 text-gray-600'}`}>
                          {TYPE_LABEL[saving.type] ?? saving.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-base font-semibold text-green-600">{formatCurrency(saving.amount)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => navigate(`/savings/${saving.id}/edit`)} className="rounded-md px-2.5 py-1 text-xs font-medium text-primary-600 hover:bg-primary-50 transition-colors">Edit</button>
                          <button onClick={() => setDeleteTarget(saving)} className="rounded-md px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors">Delete</button>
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

      {/* ── Lumpsum Investments Section ── */}
      <div className="rounded-xl bg-white shadow-sm overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Lumpsum Investments</h2>
            <p className="text-xs text-gray-400 mt-0.5">FD, RD, Mutual Funds, Gold ETF, Stocks — not deducted from balance</p>
          </div>
          <button
            onClick={openAddLumpsum}
            className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Lumpsum
          </button>
        </div>

        {/* Total with eye toggle */}
        <div className="flex items-center gap-3 px-5 py-3 bg-amber-50 border-b border-amber-100">
          <span className="text-sm font-medium text-amber-800">Total Invested</span>
          <span className="text-lg font-bold text-amber-700">
            {totalVisible ? formatCurrency(lumpsumTotal) : '₹ • • • • • •'}
          </span>
          <button
            onClick={() => setTotalVisible((v) => !v)}
            className="ml-1 rounded-lg p-1.5 text-amber-600 hover:bg-amber-100 transition-colors"
            title={totalVisible ? 'Hide amount' : 'Show amount'}
          >
            {totalVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {/* List */}
        {lumpsumLoading ? (
          <PageLoader />
        ) : lumpsumList.length === 0 ? (
          <EmptyState
            title="No lumpsum investments"
            description="Track your FDs, mutual funds, gold ETFs and more here."
            action={
              <button onClick={openAddLumpsum} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600">
                Add Lumpsum
              </button>
            }
          />
        ) : (
          <div className="divide-y divide-gray-50">
            {lumpsumList.map((item) => (
              <div key={item.id} className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50 transition-colors">
                <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_BADGE_CLASS[item.type] ?? 'bg-gray-100 text-gray-600'}`}>
                  {TYPE_LABEL[item.type] ?? item.type}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{item.description}</p>
                  {item.notes && <p className="text-xs text-gray-400 truncate">{item.notes}</p>}
                </div>
                <span className="text-xs text-gray-400 shrink-0">{formatDate(item.date)}</span>
                <span className="text-sm font-bold text-amber-700 shrink-0">{formatCurrency(item.amount)}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => openEditLumpsum(item)} className="rounded-lg p-1.5 text-gray-400 hover:bg-blue-50 hover:text-blue-600 transition-colors" title="Edit">
                    <PencilLine className="h-4 w-4" />
                  </button>
                  <button onClick={() => setLumpsumDeleteTarget(item)} className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors" title="Delete">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirm Dialogs */}
      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDeleteRegular} title="Delete Saving" message="Are you sure you want to delete this saving entry?" confirmLabel="Delete" isLoading={deleteMutation.isPending} />
      <ConfirmDialog isOpen={!!lumpsumDeleteTarget} onClose={() => setLumpsumDeleteTarget(null)} onConfirm={handleDeleteLumpsum} title="Delete Lumpsum Investment" message={`Delete "${lumpsumDeleteTarget?.description}"? This cannot be undone.`} confirmLabel="Delete" isLoading={deleteLumpsum.isPending} />

      {/* Add / Edit Lumpsum Modal */}
      {lumpsumModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <h3 className="text-base font-semibold text-gray-900">
                {lumpsumModal === 'edit' ? 'Edit Lumpsum Investment' : 'Add Lumpsum Investment'}
              </h3>
              <button onClick={closeLumpsumModal} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onLumpsumSubmit)} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Investment Type</label>
                <select {...register('type')} className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100">
                  {LUMPSUM_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
                {errors.type && <p className="mt-1 text-xs text-red-500">{errors.type.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Description <span className="text-red-500">*</span></label>
                <input {...register('description')} type="text" placeholder="e.g. HDFC Bank FD, SBI Bluechip MF" className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100" />
                {errors.description && <p className="mt-1 text-xs text-red-500">{errors.description.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Amount <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-500">₹</span>
                    <input {...register('amount')} type="number" step="0.01" placeholder="0.00" className="w-full rounded-lg border border-gray-200 pl-6 pr-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100" />
                  </div>
                  {errors.amount && <p className="mt-1 text-xs text-red-500">{errors.amount.message}</p>}
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Date Invested <span className="text-red-500">*</span></label>
                  <input {...register('date')} type="date" max={new Date().toISOString().split('T')[0]} className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100" />
                  {errors.date && <p className="mt-1 text-xs text-red-500">{errors.date.message}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Notes <span className="text-gray-400 font-normal">(optional)</span></label>
                <textarea {...register('notes')} rows={2} placeholder="e.g. 12-month term, 7.5% interest..." className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 resize-none" />
              </div>

              {lumpsumError && <p className="text-xs text-red-500">{lumpsumError}</p>}

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={closeLumpsumModal} className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="flex-1 rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-white hover:bg-amber-600 transition-colors disabled:opacity-60">
                  {isSubmitting ? 'Saving…' : lumpsumModal === 'edit' ? 'Update' : 'Add Investment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
