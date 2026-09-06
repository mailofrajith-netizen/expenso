import { Eye, EyeOff, Lock, Mail, Plus, RefreshCw, Trash2, User } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useAddFamilyMember, useFamilyMembers, useRemoveFamilyMember, useToggleFamilyMember, useTransferAdmin } from '../../hooks/useFamilyMembers';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { Modal } from '../../components/Modal';
import type { FamilyMember } from '../../types';

export const FamilyMembersPage = () => {
  const { user: currentUser } = useAuth();
  const { data: members, isLoading, error } = useFamilyMembers();

  const addMember    = useAddFamilyMember();
  const removeMember = useRemoveFamilyMember();
  const toggleMember = useToggleFamilyMember();
  const transferAdmin = useTransferAdmin();

  const [addOpen, setAddOpen]         = useState(false);
  const [removeTarget, setRemoveTarget] = useState<FamilyMember | null>(null);
  const [transferTarget, setTransferTarget] = useState<FamilyMember | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError]     = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '' });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (form.password !== form.password_confirmation) {
      setFormError('Passwords do not match');
      return;
    }
    try {
      await addMember.mutateAsync(form);
      setAddOpen(false);
      setForm({ name: '', email: '', password: '', password_confirmation: '' });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } };
      const firstErr = error?.response?.data?.errors ? Object.values(error.response.data.errors)[0]?.[0] : undefined;
      setFormError(firstErr || error?.response?.data?.message || 'Failed to add member');
    }
  };

  if (isLoading) return <PageLoader />;
  if (error)     return <ErrorMessage message="Failed to load members." />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Family Members</h2>
          <p className="text-sm text-gray-500">{members?.length ?? 0} member{members?.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Member
        </button>
      </div>

      <div className="rounded-xl bg-white shadow-sm overflow-hidden">
        {!members?.length ? (
          <EmptyState title="No members yet" description="Add family members to get started." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {['Member', 'Email', 'Role', 'Status', 'Actions'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {m.name}
                      {m.id === currentUser?.id && <span className="ml-2 text-xs text-gray-400">(you)</span>}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{m.email}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${m.role === 'admin' ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-600'}`}>
                        {m.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${m.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {m.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {m.id !== currentUser?.id && (
                        <div className="flex items-center gap-1.5">
                          {m.role === 'user' && (
                            <button
                              onClick={() => setTransferTarget(m)}
                              className="rounded-md px-2.5 py-1 text-xs font-medium text-violet-600 hover:bg-violet-50 transition-colors"
                            >
                              Make Admin
                            </button>
                          )}
                          <button
                            onClick={() => toggleMember.mutate(m.id)}
                            disabled={toggleMember.isPending}
                            className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 transition-colors"
                            title={m.is_active ? 'Deactivate' : 'Activate'}
                          >
                            {m.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            onClick={() => setRemoveTarget(m)}
                            className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                            title="Remove"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Member Modal */}
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Add Family Member">
        <form onSubmit={handleAdd} className="space-y-4">
          {formError && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{formError}</div>}
          {[
            { label: 'Full Name', key: 'name', type: 'text', placeholder: 'Jane Smith', icon: User },
            { label: 'Email', key: 'email', type: 'email', placeholder: 'jane@example.com', icon: Mail },
          ].map(({ label, key, type, placeholder, icon: Icon }) => (
            <div key={key}>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">{label}</label>
              <div className="relative">
                <Icon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type={type}
                  placeholder={placeholder}
                  value={form[key as keyof typeof form]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                  required
                />
              </div>
            </div>
          ))}
          {['password', 'password_confirmation'].map((key) => (
            <div key={key}>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">{key === 'password' ? 'Password' : 'Confirm Password'}</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={key === 'password' ? 'Min 8 characters' : 'Re-enter password'}
                  value={form[key as keyof typeof form]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-10 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                  required
                />
                {key === 'password' && (
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                )}
              </div>
            </div>
          ))}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={() => setAddOpen(false)} className="flex-1 rounded-lg border border-gray-200 py-2.5 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={addMember.isPending} className="flex-1 rounded-lg bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60">
              {addMember.isPending ? 'Adding...' : 'Add Member'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Transfer Admin Confirm */}
      <ConfirmDialog
        isOpen={!!transferTarget}
        onClose={() => setTransferTarget(null)}
        onConfirm={async () => {
          if (!transferTarget) return;
          await transferAdmin.mutateAsync(transferTarget.id);
          setTransferTarget(null);
          // Force page reload — current user is no longer admin
          window.location.href = '/login';
        }}
        title="Transfer Admin Role"
        message={`Transfer admin rights to "${transferTarget?.name}"? You will become a regular user and be logged out.`}
        confirmLabel="Transfer"
        variant="warning"
        isLoading={transferAdmin.isPending}
      />

      {/* Remove Member Confirm */}
      <ConfirmDialog
        isOpen={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        onConfirm={async () => {
          if (!removeTarget) return;
          await removeMember.mutateAsync(removeTarget.id);
          setRemoveTarget(null);
        }}
        title="Remove Member"
        message={`Remove "${removeTarget?.name}" from the family? All their data will be permanently deleted.`}
        confirmLabel="Remove"
        isLoading={removeMember.isPending}
      />
    </div>
  );
};
