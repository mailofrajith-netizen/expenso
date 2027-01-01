import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Info, Pencil, Plus, Trash2, Users, Wallet, X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { BudgetMonthPicker } from '../../components/BudgetMonthPicker';
import { BudgetProgressBar } from '../../components/BudgetProgressBar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { Modal } from '../../components/Modal';
import { useAuth } from '../../hooks/useAuth';
import { useRemoveAdminBudget, useSaveAdminBudget, useUserBudgets } from '../../hooks/useBudgets';
import { useCategories } from '../../hooks/useCategories';
import type { BudgetStatus, Category } from '../../types';

const budgetSchema = z
  .object({
    category_id:    z.number({ invalid_type_error: 'Select a category' }).min(1, 'Category is required'),
    budget_limit:   z.number({ invalid_type_error: 'Enter a number' }).positive('Must be positive'),
    budget_warning: z.number({ invalid_type_error: 'Enter a number' }).min(0, 'Must be 0 or more'),
    budget_period:  z.enum(['weekly', 'monthly', 'yearly']),
  })
  .refine((d) => d.budget_warning < d.budget_limit, {
    message: 'Warning must be less than total limit',
    path:    ['budget_warning'],
  });

type FormData = z.infer<typeof budgetSchema>;

const PERIODS = [
  { value: 'weekly',  label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly',  label: 'Yearly' },
] as const;

export const BudgetsPage = () => {
  const { isAdmin: isAdminView } = useAuth();
  // Start date of the month being viewed; undefined is the current one.
  const [month, setMonth] = useState<string | undefined>();
  // Earlier months are a record: budgets can only be changed from now on.
  const isPast  = month !== undefined;
  const isAdmin = isAdminView && !isPast;

  const [modalOpen, setModalOpen]             = useState(false);
  const [editTarget, setEditTarget]           = useState<BudgetStatus | null>(null);
  const [removeTarget, setRemoveTarget]       = useState<BudgetStatus | null>(null);
  const [showExcessModal, setShowExcessModal] = useState(false);
  const [showNetBalance, setShowNetBalance]   = useState(false);

  // Family-wide budget statuses (all users see this)
  const { data: budgets, isLoading, error } = useUserBudgets(month);
  const { data: categories }                = useCategories();

  const saveMutation   = useSaveAdminBudget();
  const removeMutation = useRemoveAdminBudget();

  const inputClass = 'w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100';
  const labelClass = 'mb-1.5 block text-sm font-medium text-gray-700';
  const errorClass = 'mt-1 text-xs text-red-600';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver:      zodResolver(budgetSchema),
    defaultValues: { budget_period: 'monthly', budget_warning: 0 },
  });

  const openModal = (budget?: BudgetStatus) => {
    if (budget) {
      reset({
        category_id:    budget.category_id,
        budget_limit:   budget.limit,
        budget_warning: budget.warning,
        budget_period:  budget.period as 'weekly' | 'monthly' | 'yearly',
      });
      setEditTarget(budget);
    } else {
      reset({ budget_period: 'monthly', budget_warning: 0 });
      setEditTarget(null);
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditTarget(null);
    reset({ budget_period: 'monthly', budget_warning: 0 });
  };

  const onSubmit = async (data: FormData) => {
    await saveMutation.mutateAsync(data);
    closeModal();
  };

  const handleRemove = async () => {
    if (!removeTarget) return;
    await removeMutation.mutateAsync(removeTarget.category_id);
    setRemoveTarget(null);
  };

  // Categories that don't yet have a budget limit (admin view only)
  const budgetedIds = new Set((budgets as BudgetStatus[] ?? []).map((b) => b.category_id));
  const categoriesWithoutBudget = isAdmin
    ? (categories ?? []).filter((c: Category) => c.is_active && !budgetedIds.has(c.id))
    : [];

  const monthPicker = <BudgetMonthPicker value={month} onChange={setMonth} />;

  if (isLoading) return <div className="space-y-6">{monthPicker}<PageLoader /></div>;
  if (error)     return <div className="space-y-6">{monthPicker}<ErrorMessage message="Failed to load budget data." /></div>;

  const budgetList: BudgetStatus[] = budgets ?? [];

  const totalLimit          = budgetList.reduce((s, b) => s + b.limit, 0);
  const totalSpent          = budgetList.reduce((s, b) => s + b.spent, 0);
  const totalPct            = totalLimit > 0 ? Math.min(Math.round((totalSpent / totalLimit) * 100), 100) : 0;
  const overallStatus       = totalSpent >= totalLimit ? 'exceeded' : totalPct >= 70 ? 'warning' : 'ok';
  const exceededBudgets     = budgetList.filter((b) => b.status === 'exceeded');
  const totalExcess         = exceededBudgets.reduce((s, b) => s + (b.spent - b.limit), 0);
  const totalActualRequired = budgetList.reduce((s, b) => s + b.remaining, 0);
  const netBalance          = totalLimit - totalSpent;
  const fmt                 = (v: number) => `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wallet className="h-6 w-6 text-primary-600" />
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Family Budget Overview</h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Users className="h-3.5 w-3.5 text-gray-400" />
              <p className="text-xs text-gray-500">Spending is tracked across all family members</p>
            </div>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={() => openModal()}
            className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Set Budget
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        {monthPicker}
        {isPast && <p className="text-xs text-gray-500">Earlier month: budgets and spending as they were. Changes you make now do not affect it.</p>}
      </div>

      {/* Summary totals */}
      {budgetList.length > 0 && (
        <div className="rounded-xl bg-white p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-lg bg-gray-50 p-4 text-center">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Total Budget</p>
              <p className="text-xl font-bold text-gray-900">{fmt(totalLimit)}</p>
              <p className="text-xs text-gray-400 mt-0.5">{budgetList.length} categor{budgetList.length === 1 ? 'y' : 'ies'}</p>
            </div>
            <div className="rounded-lg bg-orange-50 p-4 text-center">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Total Spent</p>
              <p className="text-xl font-bold text-orange-600">{fmt(totalSpent)}</p>
              <p className="text-xs text-gray-400 mt-0.5">{totalPct}% of budget</p>
            </div>
            <div className="rounded-lg bg-blue-50 p-4 text-center">
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">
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
              onClick={() => exceededBudgets.length > 0 && setShowExcessModal(true)}
              className={`rounded-lg p-4 text-center transition-all ${
                totalExcess > 0
                  ? 'bg-red-50 hover:bg-red-100 cursor-pointer ring-1 ring-red-200'
                  : 'bg-green-50 cursor-default'
              }`}
            >
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Excess Spent</p>
              <p className={`text-xl font-bold ${totalExcess > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {totalExcess > 0 ? `+${fmt(totalExcess)}` : fmt(0)}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {totalExcess > 0 ? `${exceededBudgets.length} categor${exceededBudgets.length > 1 ? 'ies' : 'y'} exceeded` : 'All within budget'}
              </p>
            </button>
          </div>

          {/* Overall progress bar */}
          <div>
            <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
              <span>Overall usage</span>
              <span className={`font-semibold ${overallStatus === 'exceeded' ? 'text-red-600' : overallStatus === 'warning' ? 'text-amber-600' : 'text-green-600'}`}>
                {totalPct}%
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${overallStatus === 'exceeded' ? 'bg-red-500' : overallStatus === 'warning' ? 'bg-amber-400' : 'bg-green-500'}`}
                style={{ width: `${totalPct}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>{fmt(totalSpent)} spent</span>
              <span>{fmt(totalLimit)} limit</span>
            </div>
          </div>
        </div>
      )}

      {/* Budget progress bars */}
      {budgetList.length > 0 ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {budgetList.map((budget) => (
              <div key={budget.category_id} className="relative">
                <BudgetProgressBar budget={budget} />
                {isAdmin && (
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => openModal(budget)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit Limit
                    </button>
                    <button
                      onClick={() => setRemoveTarget(budget)}
                      className="flex items-center gap-1.5 rounded-md border border-red-100 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-white p-8 shadow-sm text-center">
          <Wallet className="mx-auto h-10 w-10 text-gray-300 mb-3" />
          <p className="text-sm font-medium text-gray-600">{isPast ? 'No budgets were set for this month' : 'No budget limits set'}</p>
          <p className="text-xs text-gray-400 mt-1">
            {isPast ? 'Pick another month above.' : isAdmin
              ? 'Use the "Set Budget" button to define spending limits for your family.'
              : 'Your admin has not set any budget limits yet.'}
          </p>
        </div>
      )}

      {/* Admin: categories without any budget (to prompt setting limits) */}
      {isAdmin && categoriesWithoutBudget.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-gray-700">Categories Without Limits</h3>
            <div className="group relative">
              <Info className="h-4 w-4 cursor-help text-gray-400" />
              <div className="pointer-events-none absolute left-6 top-0 z-10 hidden w-56 rounded-lg bg-gray-800 p-2 text-xs text-white shadow-lg group-hover:block">
                Set a budget limit to track family spending against a target.
              </div>
            </div>
          </div>
          <div className="rounded-xl bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Category</th>
                    <th className="px-4 py-3 text-center text-[13px] font-semibold uppercase tracking-wide text-gray-500">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {categoriesWithoutBudget.map((cat: Category) => (
                    <tr key={cat.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{cat.icon}</span>
                          <span className="text-sm font-medium text-gray-900">{cat.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => {
                            reset({ category_id: cat.id, budget_period: 'monthly', budget_warning: 0 });
                            setEditTarget(null);
                            setModalOpen(true);
                          }}
                          className="rounded-md bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-600 hover:bg-primary-100 transition-colors"
                        >
                          Set Limit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Admin: Set/Edit Budget Modal */}
      {isAdmin && (
        <Modal isOpen={modalOpen} onClose={closeModal} title={editTarget ? 'Edit Budget Limit' : 'Set Budget Limit'}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className={labelClass}>Category <span className="text-red-500">*</span></label>
              <select
                {...register('category_id', { valueAsNumber: true })}
                className={inputClass}
                disabled={!!editTarget}
              >
                <option value="">Select category</option>
                {(categories ?? []).filter((c: Category) => c.is_active).map((c: Category) => (
                  <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                ))}
              </select>
              {errors.category_id && <p className={errorClass}>{errors.category_id.message}</p>}
            </div>

            <div>
              <label className={labelClass}>Total Limit (₹) <span className="text-red-500">*</span></label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">₹</span>
                <input {...register('budget_limit', { valueAsNumber: true })} type="number" step="0.01" placeholder="0.00" className={`${inputClass} pl-7`} />
              </div>
              {errors.budget_limit && <p className={errorClass}>{errors.budget_limit.message}</p>}
            </div>

            <div>
              <label className={labelClass}>Warning Threshold (₹)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">₹</span>
                <input {...register('budget_warning', { valueAsNumber: true })} type="number" step="0.01" placeholder="0.00" className={`${inputClass} pl-7`} />
              </div>
              <p className="mt-1 text-xs text-gray-400">Alert shows when family spending reaches this amount</p>
              {errors.budget_warning && <p className={errorClass}>{errors.budget_warning.message}</p>}
            </div>

            <div>
              <label className={labelClass}>Period <span className="text-red-500">*</span></label>
              <select {...register('budget_period')} className={inputClass}>
                {PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
              {errors.budget_period && <p className={errorClass}>{errors.budget_period.message}</p>}
            </div>

            <p className="rounded-lg bg-primary-50 px-3 py-2 text-xs text-primary-800">Applies to the current month and the months after it. Earlier months keep their own budget.</p>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={closeModal} className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              <button type="submit" disabled={isSubmitting} className="flex-1 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60 transition-colors">
                {isSubmitting ? 'Saving...' : 'Save Budget'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Remove confirm */}
      <ConfirmDialog
        isOpen={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleRemove}
        title="Remove Budget Limit"
        message={`Remove the family budget limit for "${removeTarget?.category_name}"? Family spending will no longer be tracked against a limit for this category.`}
        confirmLabel="Remove"
        isLoading={removeMutation.isPending}
      />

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
                  <p className="text-xs text-gray-400">{exceededBudgets.length} categor{exceededBudgets.length > 1 ? 'ies' : 'y'} over limit</p>
                </div>
              </div>
              <button onClick={() => setShowExcessModal(false)} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
              {exceededBudgets.map((b) => {
                const overage = b.spent - b.limit;
                const pct     = b.limit > 0 ? Math.round((b.spent / b.limit) * 100) : 0;
                return (
                  <div key={b.category_id} className="flex items-center gap-3 px-5 py-3.5">
                    <span className="text-2xl shrink-0">{b.category_icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900">{b.category_name}</p>
                      <p className="text-xs text-gray-400">
                        Spent {fmt(b.spent)} of {fmt(b.limit)} limit · {pct}% used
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
    </div>
  );
};
