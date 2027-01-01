import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, IndianRupee, Pencil, Plus, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { EmojiPicker } from '../../components/EmojiPicker';
import { z } from 'zod';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { Modal } from '../../components/Modal';
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useToggleCategory,
  useUpdateCategory,
} from '../../hooks/useCategories';
import { useRemoveAdminBudget, useSaveAdminBudget, useUserBudgets } from '../../hooks/useBudgets';
import type { BudgetFormData, BudgetStatus, Category } from '../../types';

const categorySchema = z.object({
  name:  z.string().min(1, 'Name is required').max(100),
  icon:  z.string().min(1, 'Icon is required'),
  color: z.string().min(1, 'Color is required'),
});

const budgetSchema = z
  .object({
    category_id:    z.number(),
    budget_limit:   z.number({ invalid_type_error: 'Enter a number' }).positive('Must be positive'),
    budget_warning: z.number({ invalid_type_error: 'Enter a number' }).min(0),
    budget_period:  z.enum(['weekly', 'monthly', 'yearly']),
  })
  .refine((d) => d.budget_warning < d.budget_limit, {
    message: 'Warning must be less than limit',
    path:    ['budget_warning'],
  });

type CategoryFormData = z.infer<typeof categorySchema>;
type BudgetFormValues = z.infer<typeof budgetSchema>;

const PERIODS = [
  { value: 'weekly',  label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly',  label: 'Yearly' },
] as const;

const rupees = (v: number) => `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const STATUS = {
  ok:       { bar: 'bg-green-500', text: 'text-green-700' },
  warning:  { bar: 'bg-amber-400', text: 'text-amber-700' },
  exceeded: { bar: 'bg-red-500',   text: 'text-red-600' },
} as const;

/** Header: what is planned for the month and how much of it is used. */
const PlannerSummary = ({ categories, budgets, onAdd }: { categories: Category[]; budgets: BudgetStatus[]; onAdd: () => void }) => {
  // Weekly and yearly budgets cover other dates, so they are not added in.
  const monthly = budgets.filter((b) => b.period === 'monthly');
  const others  = budgets.length - monthly.length;
  const planned = monthly.reduce((t, b) => t + b.limit, 0);
  const spent   = monthly.reduce((t, b) => t + b.spent, 0);
  const pct     = planned > 0 ? Math.round((spent / planned) * 100) : 0;
  const active  = categories.filter((c) => c.is_active);
  const without = active.filter((c) => !c.budget_limit).length;
  const alerts  = budgets.filter((b) => b.status !== 'ok').length;

  return (
    <section className="stat-sheen rounded-2xl p-5 text-white shadow-lg sm:p-6" style={{ background: 'var(--card-networth-color)' }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-white/70">Monthly budget</p>
          <p className="mt-1 text-3xl font-bold sm:text-4xl">{rupees(planned)}</p>
        </div>
        <button
          onClick={onAdd}
          className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-primary-900 transition-colors hover:bg-primary-50"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </div>

      <div className="mt-4">
        <div className="h-2.5 overflow-hidden rounded-full bg-white/20">
          <div className={`h-full rounded-full ${pct > 100 ? 'bg-red-400' : 'bg-white'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
        </div>
        <div className="mt-2 flex justify-between gap-3 text-sm text-white/80">
          <span>{rupees(spent)} spent ({pct}%)</span>
          <span>{spent > planned ? `${rupees(spent - planned)} over` : `${rupees(planned - spent)} left`}</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
        <span className="rounded-full bg-white/15 px-3 py-1.5">{active.length} active {active.length === 1 ? 'category' : 'categories'}</span>
        {without > 0 && <span className="rounded-full bg-white/15 px-3 py-1.5">{without} without a budget</span>}
        {alerts > 0 && (
          <span className="flex items-center gap-1 rounded-full bg-amber-300 px-3 py-1.5 text-amber-950">
            <AlertTriangle className="h-3.5 w-3.5" />{alerts} near or over budget
          </span>
        )}
        {others > 0 && <span className="rounded-full bg-white/15 px-3 py-1.5">{others} weekly/yearly not in total</span>}
      </div>
    </section>
  );
};

export const AdminCategoriesPage = () => {
  const [isCatModalOpen, setIsCatModalOpen]   = useState(false);
  const [editTarget, setEditTarget]           = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget]       = useState<Category | null>(null);
  const [budgetTarget, setBudgetTarget]       = useState<Category | null>(null);
  const [removeBudgetTarget, setRemoveBudgetTarget] = useState<Category | null>(null);

  const { data: categories, isLoading, error } = useCategories();
  const { data: budgets }    = useUserBudgets();
  const [deleteFailed, setDeleteFailed] = useState('');
  const createMutation       = useCreateCategory();
  const updateMutation       = useUpdateCategory();
  const toggleMutation       = useToggleCategory();
  const deleteMutation       = useDeleteCategory();
  const saveBudgetMutation   = useSaveAdminBudget();
  const removeBudgetMutation = useRemoveAdminBudget();

  const inputClass =
    'w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100';

  const {
    register: regCat,
    handleSubmit: handleCatSubmit,
    reset: resetCat,
    watch: watchCat,
    setValue: setCatValue,
    formState: { errors: catErrors, isSubmitting: catSubmitting },
  } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', icon: '', color: '#1F3D7A' },
  });

  const {
    register: regBudget,
    handleSubmit: handleBudgetSubmit,
    reset: resetBudget,
    formState: { errors: budgetErrors, isSubmitting: budgetSubmitting },
  } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetSchema),
    defaultValues: { budget_period: 'monthly', budget_warning: 0 },
  });

  useEffect(() => {
    if (editTarget) {
      resetCat({ name: editTarget.name, icon: editTarget.icon, color: editTarget.color });
    } else {
      resetCat({ name: '', icon: '', color: '#1F3D7A' });
    }
  }, [editTarget, resetCat]);

  useEffect(() => {
    if (budgetTarget) {
      resetBudget({
        category_id:    budgetTarget.id,
        budget_limit:   budgetTarget.budget_limit ? Number(budgetTarget.budget_limit) : undefined,
        budget_warning: budgetTarget.budget_warning ? Number(budgetTarget.budget_warning) : 0,
        budget_period:  (budgetTarget.budget_period as 'weekly' | 'monthly' | 'yearly') ?? 'monthly',
      });
    }
  }, [budgetTarget, resetBudget]);

  const openAddModal = () => { setEditTarget(null); setIsCatModalOpen(true); };
  const openEditModal = (cat: Category) => { setEditTarget(cat); setIsCatModalOpen(true); };
  const closeCatModal = () => { setIsCatModalOpen(false); setEditTarget(null); };
  const closeBudgetModal = () => { setBudgetTarget(null); };

  const onCatSubmit = async (data: CategoryFormData) => {
    if (editTarget) {
      await updateMutation.mutateAsync({ id: editTarget.id, data });
    } else {
      await createMutation.mutateAsync(data);
    }
    closeCatModal();
  };

  const onBudgetSubmit = async (data: BudgetFormValues) => {
    await saveBudgetMutation.mutateAsync(data as BudgetFormData);
    closeBudgetModal();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteFailed('');
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
    } catch {
      setDeleteFailed(`"${deleteTarget.name}" was not deleted. A category that has expenses can only be disabled.`);
    }
    setDeleteTarget(null);
  };

  const handleRemoveBudget = async () => {
    if (!removeBudgetTarget) return;
    await removeBudgetMutation.mutateAsync(removeBudgetTarget.id);
    setRemoveBudgetTarget(null);
  };

  const iconBtn = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white transition-colors';

  return (
    <div className="space-y-5">
      {isLoading ? (
        <PageLoader />
      ) : error ? (
        <ErrorMessage message="Failed to load categories." />
      ) : !categories?.length ? (
        <div className="rounded-xl bg-white shadow-sm">
          <EmptyState
            title="No categories"
            description="Add your first category to get started."
            action={
              <button onClick={openAddModal} className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700">
                Add Category
              </button>
            }
          />
        </div>
      ) : (
        <>
          {budgets && <PlannerSummary categories={categories} budgets={budgets} onAdd={openAddModal} />}

          {deleteFailed && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{deleteFailed}</p>}

          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {categories.map((category) => {
              const status    = budgets?.find((b) => b.category_id === category.id);
              const hasBudget = !!category.budget_limit;
              return (
                <li
                  key={category.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-sm"
                >
                  {/* Tinted with the category's own colour */}
                  <div
                    className={`flex items-center gap-3 p-4 ${category.is_active ? '' : 'opacity-60 grayscale'}`}
                    style={{ background: `linear-gradient(120deg, ${category.color}2E 0%, ${category.color}0A 100%)` }}
                  >
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm"
                      style={{ boxShadow: `0 0 0 2px ${category.color}55` }}
                    >
                      {category.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-gray-900">{category.name}</p>
                      <p className="text-sm text-gray-600">
                        {hasBudget ? <><span className="font-semibold text-gray-900">{rupees(Number(category.budget_limit))}</span> {category.budget_period ?? 'monthly'}</> : 'No budget'}
                      </p>
                    </div>
                    {!category.is_active && <span className="shrink-0 rounded-full bg-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700">Inactive</span>}
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                    {status ? (
                      <div>
                        <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                          <div className={`h-full rounded-full ${STATUS[status.status].bar}`} style={{ width: `${Math.min(status.percentage, 100)}%` }} />
                        </div>
                        <div className="mt-2 flex justify-between gap-3 text-xs text-gray-500">
                          <span>{rupees(status.spent)} spent</span>
                          <span className={`font-semibold ${STATUS[status.status].text}`}>
                            {status.spent > status.limit ? `${rupees(status.spent - status.limit)} over` : `${rupees(status.limit - status.spent)} left`}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500">{category.is_active ? 'Set a budget to track spending here.' : 'Turn this category on to use it again.'}</p>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setBudgetTarget(category)}
                        className={`flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold transition-colors ${
                          hasBudget ? 'bg-primary-50 text-primary-700 hover:bg-primary-100' : 'bg-primary-600 text-white hover:bg-primary-700'
                        }`}
                      >
                        <IndianRupee className="h-4 w-4" />
                        {hasBudget ? 'Edit budget' : 'Set budget'}
                      </button>
                      <button onClick={() => openEditModal(category)} aria-label={`Edit ${category.name}`} title="Edit category" className={`${iconBtn} text-gray-600 hover:bg-gray-100`}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => toggleMutation.mutate(category.id)}
                        aria-label={`${category.is_active ? 'Disable' : 'Enable'} ${category.name}`}
                        title={category.is_active ? 'Disable' : 'Enable'}
                        className={`${iconBtn} ${category.is_active ? 'text-green-600' : 'text-gray-400'} hover:bg-gray-100`}
                      >
                        {category.is_active ? <ToggleRight className="h-5 w-5" /> : <ToggleLeft className="h-5 w-5" />}
                      </button>
                      <button onClick={() => { setDeleteFailed(''); setDeleteTarget(category); }} aria-label={`Delete ${category.name}`} title="Delete category" className={`${iconBtn} text-red-600 hover:bg-red-50`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {/* Category Add/Edit Modal */}
      <Modal isOpen={isCatModalOpen} onClose={closeCatModal} title={editTarget ? 'Edit Category' : 'Add Category'}>
        <form onSubmit={handleCatSubmit(onCatSubmit)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Name <span className="text-red-500">*</span></label>
            <input {...regCat('name')} type="text" placeholder="e.g. Food & Dining" className={inputClass} />
            {catErrors.name && <p className="mt-1 text-xs text-red-600">{catErrors.name.message}</p>}
          </div>
          <EmojiPicker
            value={watchCat('icon')}
            onChange={(emoji) => setCatValue('icon', emoji, { shouldValidate: true })}
            error={catErrors.icon?.message}
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Color <span className="text-red-500">*</span></label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={watchCat('color') || '#1F3D7A'}
                onChange={(e) => setCatValue('color', e.target.value, { shouldValidate: true })}
                className="h-10 w-16 cursor-pointer rounded-lg border border-gray-200 p-1"
              />
              <input {...regCat('color')} type="text" placeholder="#1F3D7A" className={`flex-1 ${inputClass}`} />
            </div>
            {catErrors.color && <p className="mt-1 text-xs text-red-600">{catErrors.color.message}</p>}
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={closeCatModal} className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
            <button type="submit" disabled={catSubmitting} className="flex-1 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60 transition-colors">
              {catSubmitting ? 'Saving...' : editTarget ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Budget Set Modal */}
      <Modal isOpen={!!budgetTarget} onClose={closeBudgetModal} title={`${budgetTarget?.budget_limit ? 'Edit' : 'Set'} Budget: ${budgetTarget?.name ?? ''}`}>
        <form onSubmit={handleBudgetSubmit(onBudgetSubmit)} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Total Limit (₹) <span className="text-red-500">*</span></label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">₹</span>
              <input
                {...regBudget('budget_limit', { valueAsNumber: true })}
                type="number"
                step="0.01"
                placeholder="0.00"
                className={`${inputClass} pl-7`}
              />
            </div>
            {budgetErrors.budget_limit && <p className="mt-1 text-xs text-red-600">{budgetErrors.budget_limit.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Warning Limit (₹) <span className="text-red-500">*</span></label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">₹</span>
              <input
                {...regBudget('budget_warning', { valueAsNumber: true })}
                type="number"
                step="0.01"
                placeholder="0.00"
                className={`${inputClass} pl-7`}
              />
            </div>
            {budgetErrors.budget_warning && <p className="mt-1 text-xs text-red-600">{budgetErrors.budget_warning.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Period <span className="text-red-500">*</span></label>
            <select {...regBudget('budget_period')} className={inputClass}>
              {PERIODS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
            {budgetErrors.budget_period && <p className="mt-1 text-xs text-red-600">{budgetErrors.budget_period.message}</p>}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={closeBudgetModal} className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
            <button type="submit" disabled={budgetSubmitting} className="flex-1 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60 transition-colors">
              {budgetSubmitting ? 'Saving...' : 'Save Budget'}
            </button>
          </div>
          {budgetTarget?.budget_limit && (
            <button
              type="button"
              onClick={() => { setRemoveBudgetTarget(budgetTarget); closeBudgetModal(); }}
              className="w-full rounded-lg px-4 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
            >
              Remove budget
            </button>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Category"
        message={`Delete "${deleteTarget?.name}" and its budgets? A category that has expenses cannot be deleted; disable it instead.`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmDialog
        isOpen={!!removeBudgetTarget}
        onClose={() => setRemoveBudgetTarget(null)}
        onConfirm={handleRemoveBudget}
        title="Remove Category Budget"
        message={`Remove the budget for "${removeBudgetTarget?.name}" from the current month on? Earlier months keep theirs.`}
        confirmLabel="Remove"
        isLoading={removeBudgetMutation.isPending}
      />
    </div>
  );
};
