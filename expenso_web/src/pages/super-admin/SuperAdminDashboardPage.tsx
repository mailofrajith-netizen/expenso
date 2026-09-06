import { CheckCircle, Clock, IndianRupee, Users, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { useApproveFamily, useRejectFamily, useSuperAdminAnalytics } from '../../hooks/useSuperAdmin';
import { useState } from 'react';

export const SuperAdminDashboardPage = () => {
  const { data, isLoading, error } = useSuperAdminAnalytics();
  const approveFamily = useApproveFamily();
  const rejectFamily  = useRejectFamily();
  const [rejectId, setRejectId]     = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  if (isLoading) return <PageLoader />;
  if (error)     return <ErrorMessage message="Failed to load analytics." />;
  if (!data)     return null;

  const stats = data as {
    families: { total: number; pending: number; approved: number; rejected: number };
    total_users: number;
    month_expenses_amount: string;
    recent_pending: Array<{ id: number; name: string; admin: { name: string; email: string } | null; created_at: string }>;
  };

  const cards = [
    { label: 'Pending Approvals', value: stats.families.pending, icon: Clock,        color: 'bg-amber-500',   link: '/super-admin/families?status=pending' },
    { label: 'Approved Families', value: stats.families.approved, icon: CheckCircle, color: 'bg-green-500',   link: '/super-admin/families?status=approved' },
    { label: 'Total Users',       value: stats.total_users,        icon: Users,       color: 'bg-primary-500', link: '/super-admin/users' },
    { label: 'Expenses This Month', value: `₹${Number(stats.month_expenses_amount).toLocaleString('en-IN')}`, icon: IndianRupee, color: 'bg-violet-500', link: '#' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon, color, link }) => (
          <Link key={label} to={link} className="rounded-xl bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
                <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${color}`}>
                <Icon className="h-6 w-6 text-white" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {stats.recent_pending.length > 0 && (
        <div className="rounded-xl bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
            <h2 className="text-lg font-semibold text-gray-900">Pending Registrations</h2>
            <Link to="/super-admin/families?status=pending" className="text-xs text-violet-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {stats.recent_pending.map((f) => (
              <div key={f.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4">
                <div>
                  <p className="font-semibold text-gray-900">{f.name}</p>
                  {f.admin && <p className="text-xs text-gray-500">{f.admin.name} · {f.admin.email}</p>}
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => approveFamily.mutate(f.id)}
                    disabled={approveFamily.isPending}
                    className="flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-60 transition-colors"
                  >
                    <CheckCircle className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    onClick={() => setRejectId(f.id)}
                    className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reject modal */}
      {rejectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Reject Registration</h3>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejection..."
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
            <div className="flex gap-3 mt-4">
              <button onClick={() => { setRejectId(null); setRejectReason(''); }} className="flex-1 rounded-lg border border-gray-200 py-2 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
              <button
                disabled={!rejectReason.trim() || rejectFamily.isPending}
                onClick={() => rejectFamily.mutate({ id: rejectId, reason: rejectReason }, { onSuccess: () => { setRejectId(null); setRejectReason(''); } })}
                className="flex-1 rounded-lg bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {rejectFamily.isPending ? 'Rejecting...' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
