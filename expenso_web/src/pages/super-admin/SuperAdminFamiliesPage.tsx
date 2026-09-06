import { CheckCircle, Eye, Search, XCircle } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { useApproveFamily, useRejectFamily, useSuperAdminFamilies } from '../../hooks/useSuperAdmin';
import type { Family } from '../../types';

const STATUS_COLORS: Record<string, string> = {
  pending:  'bg-amber-100 text-amber-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
};

export const SuperAdminFamiliesPage = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus]   = useState(searchParams.get('status') || '');
  const [search, setSearch]   = useState('');
  const [rejectTarget, setRejectTarget] = useState<Family | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data, isLoading, error } = useSuperAdminFamilies({
    status: status || undefined,
    search: search || undefined,
  });

  const approveFamily = useApproveFamily();
  const rejectFamily  = useRejectFamily();

  const families: Family[] = (data as { data?: Family[] } | null)?.data ?? [];

  if (isLoading) return <PageLoader />;
  if (error)     return <ErrorMessage message="Failed to load families." />;

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search family name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-violet-500"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-white shadow-sm overflow-hidden">
        {families.length === 0 ? (
          <EmptyState title="No families found" description="No families match your filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Family</th>
                  <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Admin</th>
                  <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Members</th>
                  <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Status</th>
                  <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Registered</th>
                  <th className="px-4 py-3 text-center text-[13px] font-semibold uppercase tracking-wide text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {families.map((f) => (
                  <tr key={f.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-900">{f.name}</p>
                      {f.rejection_reason && (
                        <p className="text-xs text-red-500 mt-0.5 max-w-xs truncate">{f.rejection_reason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {f.admin ? (
                        <>
                          <p className="font-medium">{f.admin.name}</p>
                          <p className="text-xs text-gray-400">{f.admin.email}</p>
                        </>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{f.member_count ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_COLORS[f.status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {f.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {f.created_at ? new Date(f.created_at).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        {f.status !== 'approved' && (
                          <button
                            onClick={() => approveFamily.mutate(f.id)}
                            disabled={approveFamily.isPending}
                            className="flex items-center gap-1 rounded-md bg-green-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-60 transition-colors"
                          >
                            <CheckCircle className="h-3 w-3" />
                            Approve
                          </button>
                        )}
                        {f.status !== 'rejected' && (
                          <button
                            onClick={() => { setRejectTarget(f); setRejectReason(''); }}
                            className="flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <XCircle className="h-3 w-3" />
                            Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Reject "{rejectTarget.name}"</h3>
            <p className="text-sm text-gray-500 mb-3">Provide a reason that will be emailed to the family admin.</p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejection..."
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
            />
            <div className="flex gap-3 mt-4">
              <button onClick={() => setRejectTarget(null)} className="flex-1 rounded-lg border border-gray-200 py-2 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
              <button
                disabled={!rejectReason.trim() || rejectFamily.isPending}
                onClick={() =>
                  rejectFamily.mutate(
                    { id: rejectTarget.id, reason: rejectReason },
                    { onSuccess: () => setRejectTarget(null) }
                  )
                }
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
