import { Pencil, Plus, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { Modal } from '../../components/Modal';
import {
  useCreateSavingCategory,
  useDeleteSavingCategory,
  useSavingCategories,
  useToggleSavingCategory,
  useUpdateSavingCategory,
} from '../../hooks/useSavingCategories';
import type { SavingCategory } from '../../api/savingCategories';

const DEFAULT_COLORS = [
  '#1565C0','#2E7D32','#00838F','#6A1B9A',
  '#E65100','#F9A825','#C62828','#546E7A',
  '#AD1457','#00695C','#4527A0','#FF6F00',
];

export const AdminSavingCategoriesPage = () => {
  const { data: categories, isLoading, error } = useSavingCategories();
  const createMutation = useCreateSavingCategory();
  const updateMutation = useUpdateSavingCategory();
  const deleteMutation = useDeleteSavingCategory();
  const toggleMutation = useToggleSavingCategory();

  const [modalOpen, setModalOpen]       = useState(false);
  const [editTarget, setEditTarget]     = useState<SavingCategory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavingCategory | null>(null);
  const [form, setForm] = useState({ name: '', icon: '💰', color: '#4CAF50' });
  const [formError, setFormError] = useState('');

  const openAdd = () => {
    setForm({ name: '', icon: '💰', color: '#4CAF50' });
    setEditTarget(null);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (cat: SavingCategory) => {
    setForm({ name: cat.name, icon: cat.icon, color: cat.color });
    setEditTarget(cat);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setFormError('Name is required'); return; }
    try {
      if (editTarget) {
        await updateMutation.mutateAsync({ id: editTarget.id, data: form });
      } else {
        await createMutation.mutateAsync(form);
      }
      setModalOpen(false);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setFormError(e?.response?.data?.message ?? 'Failed to save category');
    }
  };

  if (isLoading) return <PageLoader />;
  if (error)     return <ErrorMessage message="Failed to load saving categories." />;

  const familyCategories  = (categories ?? []).filter((c) => c.family_id !== null);
  const globalCategories  = (categories ?? []).filter((c) => c.family_id === null);

  return (
    <div className="space-y-6">
      {/* Top bar — button on left, matching other modules */}
      <div className="flex items-center justify-between">
        <button
          onClick={openAdd}
          className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </div>

      {/* Family categories */}
      {familyCategories.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-700">Your Family's Categories</h3>
          <div className="rounded-xl bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Category</th>
                    <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Icon</th>
                    <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Color</th>
                    <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Status</th>
                    <th className="px-4 py-3 text-center text-[13px] font-semibold uppercase tracking-wide text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {familyCategories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{cat.name}</td>
                      <td className="px-4 py-3 text-xl">{cat.icon}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="h-5 w-5 rounded-full border border-gray-200" style={{ backgroundColor: cat.color }} />
                          <span className="text-xs text-gray-500">{cat.color}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${cat.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {cat.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => openEdit(cat)} className="rounded-md p-1.5 text-gray-400 hover:bg-primary-50 hover:text-primary-600 transition-colors" title="Edit">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => toggleMutation.mutate(cat.id)}
                            className={`rounded-md p-1.5 transition-colors ${cat.is_active ? 'text-gray-400 hover:bg-amber-50 hover:text-amber-600' : 'text-gray-400 hover:bg-green-50 hover:text-green-600'}`}
                            title={cat.is_active ? 'Disable' : 'Enable'}
                          >
                            {cat.is_active ? <ToggleLeft className="h-4 w-4" /> : <ToggleRight className="h-4 w-4" />}
                          </button>
                          <button onClick={() => setDeleteTarget(cat)} className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors" title="Delete">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Global / default categories (read-only) */}
      {globalCategories.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-700">Default Categories <span className="text-xs font-normal text-gray-400">(system-wide, read-only)</span></h3>
          <div className="rounded-xl bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Category</th>
                    <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Icon</th>
                    <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Color</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {globalCategories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-gray-700">{cat.name}</td>
                      <td className="px-4 py-3 text-xl">{cat.icon}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="h-5 w-5 rounded-full border border-gray-200" style={{ backgroundColor: cat.color }} />
                          <span className="text-xs text-gray-500">{cat.color}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {(categories ?? []).length === 0 && (
        <EmptyState title="No saving categories" description="Add your first saving category to get started." />
      )}

      {/* Add / Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editTarget ? 'Edit Saving Category' : 'Add Saving Category'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{formError}</div>}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Name <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Stock Portfolio"
              className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Icon (emoji)</label>
              <input
                type="text"
                value={form.icon}
                onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
                placeholder="💰"
                maxLength={4}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-2xl text-center outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.color}
                  onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                  className="h-10 w-10 rounded-lg border border-gray-200 cursor-pointer p-0.5"
                />
                <input
                  type="text"
                  value={form.color}
                  onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                  maxLength={7}
                  className="flex-1 rounded-lg border border-gray-200 px-3 py-2.5 text-sm font-mono outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                />
              </div>
            </div>
          </div>

          {/* Quick color presets */}
          <div>
            <p className="mb-2 text-xs text-gray-500">Quick colors</p>
            <div className="flex flex-wrap gap-2">
              {DEFAULT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, color: c }))}
                  className={`h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 ${form.color === c ? 'border-gray-700 scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="flex-1 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60 transition-colors">
              {(createMutation.isPending || updateMutation.isPending) ? 'Saving...' : editTarget ? 'Update' : 'Add Category'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteMutation.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete Saving Category"
        message={`Delete "${deleteTarget?.name}"? Existing savings using this category will not be deleted.`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};
