import { zodResolver } from '@hookform/resolvers/zod';
import { IndianRupee, Plus, Tag, ToggleLeft, ToggleRight, Trash2, Pencil, X } from 'lucide-react';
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
import { useRemoveAdminBudget, useSaveAdminBudget } from '../../hooks/useBudgets';
import type { BudgetFormData, Category } from '../../types';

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

export const AdminCategoriesPage = () => {
  const [isCatModalOpen, setIsCatModalOpen]   = useState(false);
  const [editTarget, setEditTarget]           = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget]       = useState<Category | null>(null);
  const [budgetTarget, setBudgetTarget]       = useState<Category | null>(null);
  const [removeBudgetTarget, setRemoveBudgetTarget] = useState<Category | null>(null);

  const { data: categories, isLoading, error } = useCategories();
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
    await deleteMutation.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleRemoveBudget = async () => {
    if (!removeBudgetTarget) return;
    await removeBudgetMutation.mutateAsync(removeBudgetTarget.id);
    setRemoveBudgetTarget(null);
  };

  const formatBudgetInfo = (cat: Category) => {
    if (!cat.budget_limit) return null;
    return `₹${Number(cat.budget_limit).toLocaleString('en-IN')}/${cat.budget_period ?? 'monthly'}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-500">Your expense categories and the budget for each. A budget change applies from the current month on.</p>
        <button
          onClick={openAddModal}
          className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </div>

      <div className="rounded-xl bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <PageLoader />
        ) : error ? (
          <ErrorMessage message="Failed to load categories." className="m-4" />
        ) : !categories?.length ? (
          <EmptyState
            title="No categories"
            description="Add your first category to get started."
            action={
              <button
                onClick={openAddModal}
                className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
              >
                Add Category
              </button>
            }
          />
        ) : (
          <>
          {/* Phones: one card per category, every action within thumb reach */}
          <ul className="divide-y divide-gray-100 md:hidden">
            {categories.map((category) => {
              const budgetInfo = formatBudgetInfo(category);
              const iconBtn = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 transition-colors';
              return (
                <li key={category.id} className={`p-4 ${category.is_active ? '' : 'bg-gray-50'}`}>
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${category.is_active ? '' : 'opacity-50 grayscale'}`}
                      style={{ backgroundColor: `${category.color}22` }}
                    >
                      {category.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-gray-900">{category.name}</p>
                      <p className={`text-sm ${budgetInfo ? 'font-medium text-primary-700' : 'text-gray-400'}`}>{budgetInfo ?? 'No budget'}</p>
                    </div>
                    {!category.is_active && (
                      <span className="shrink-0 rounded-full bg-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600">Inactive</span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      onClick={() => setBudgetTarget(category)}
                      className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary-50 text-sm font-semibold text-primary-700 active:bg-primary-100"
                    >
                      <IndianRupee className="h-4 w-4" />
                      {budgetInfo ? 'Edit budget' : 'Set budget'}
                    </button>
                    {budgetInfo && (
                      <button onClick={() => setRemoveBudgetTarget(category)} aria-label={`Remove budget for ${category.name}`} className={`${iconBtn} text-gray-500 active:bg-gray-100`}>
                        <X className="h-4 w-4" />
                      </button>
                    )}
                    <button onClick={() => openEditModal(category)} aria-label={`Edit ${category.name}`} className={`${iconBtn} text-gray-600 active:bg-gray-100`}>
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => toggleMutation.mutate(category.id)}
                      aria-label={`${category.is_active ? 'Disable' : 'Enable'} ${category.name}`}
                      className={`${iconBtn} ${category.is_active ? 'text-green-600' : 'text-gray-400'} active:bg-gray-100`}
                    >
                      {category.is_active ? <ToggleRight className="h-5 w-5" /> : <ToggleLeft className="h-5 w-5" />}
                    </button>
                    <button onClick={() => setDeleteTarget(category)} aria-label={`Delete ${category.name}`} className={`${iconBtn} text-red-600 active:bg-red-50`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="hidden overflow-x-auto md:block">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Category</th>
                <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Icon</th>
                <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Color</th>
                <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Budget</th>
                <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Status</th>
                <th className="px-4 py-3 text-center text-[13px] font-semibold uppercase tracking-wide text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {categories.map((category) => {
                const budgetInfo = formatBudgetInfo(category);
                return (
                  <tr key={category.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{category.name}</td>
                    <td className="px-4 py-3 text-lg">{category.icon}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full border border-gray-200" style={{ backgroundColor: category.color }} />
                        <span className="text-xs text-gray-500 font-mono">{category.color}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {budgetInfo ? (
                        <div>
                          <span className="text-xs font-medium text-gray-700">{budgetInfo}</span>
                          <button
                            onClick={() => setRemoveBudgetTarget(category)}
                            className="ml-2 text-xs text-red-400 hover:text-red-600"
                          >
                            remove
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">No budget</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${category.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${category.is_active ? 'bg-green-500' : 'bg-gray-400'}`} />
                        {category.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => openEditModal(category)} className="rounded-md px-2.5 py-1 text-xs font-medium text-primary-600 hover:bg-primary-50 transition-colors">Edit</button>
                        <button
                          onClick={() => setBudgetTarget(category)}
                          className="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 transition-colors"
                        >
                          <IndianRupee className="h-3.5 w-3.5" />
                          Set Budget
                        </button>
                        <button
                          onClick={() => toggleMutation.mutate(category.id)}
                          className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${category.is_active ? 'text-rose-600 hover:bg-rose-50' : 'text-green-600 hover:bg-green-50'}`}
                        >
                          {category.is_active ? <><ToggleLeft className="h-3.5 w-3.5" />Disable</> : <><ToggleRight className="h-3.5 w-3.5" />Enable</>}
                        </button>
                        <button onClick={() => setDeleteTarget(category)} className="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors">
                          <Trash2 className="h-3.5 w-3.5" />Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          </>
        )}
      </div>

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
      <Modal isOpen={!!budgetTarget} onClose={closeBudgetModal} title={`Set Budget — ${budgetTarget?.name ?? ''}`}>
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
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Category"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This may affect existing expenses.`}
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
