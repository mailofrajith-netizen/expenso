import { CalendarDays, CheckCircle2, Circle, Clock, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { PageLoader } from '../../components/LoadingSpinner';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { useCreateTask, useDeleteTask, useTasks, useUpdateTask } from '../../hooks/useTasks';
import type { Task, TaskFilters, TaskFormData, TaskPriority, TaskStatus } from '../../types';
import { formatDate } from '../../utils/dateFormat';

// ── Config ──────────────────────────────────────────────────────────────────

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  low:    'bg-gray-100 text-gray-600',
  medium: 'bg-amber-100 text-amber-700',
  high:   'bg-red-100 text-red-700',
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  pending:     'Pending',
  in_progress: 'In Progress',
  completed:   'Completed',
};

const STATUS_BADGE: Record<TaskStatus, string> = {
  pending:     'bg-slate-100 text-slate-600',
  in_progress: 'bg-blue-100 text-blue-700',
  completed:   'bg-green-100 text-green-700',
};

const STATUS_ICON: Record<TaskStatus, React.ReactNode> = {
  pending:     <Circle className="h-3.5 w-3.5" />,
  in_progress: <Clock className="h-3.5 w-3.5" />,
  completed:   <CheckCircle2 className="h-3.5 w-3.5" />,
};

const today = new Date().toISOString().split('T')[0];

const isOverdue = (task: Task) =>
  task.status !== 'completed' && task.due_date && task.due_date < today;

// ── Task Form Modal ──────────────────────────────────────────────────────────

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  task?: Task | null;
}

const EMPTY_FORM: TaskFormData = {
  title:    '',
  priority: 'medium',
  status:   'pending',
  due_date: '',
  notes:    '',
};

const TaskFormModal = ({ isOpen, onClose, task }: TaskFormModalProps) => {
  const createMutation = useCreateTask();
  const updateMutation = useUpdateTask();

  const [form, setForm] = useState<TaskFormData>(
    task
      ? { title: task.title, priority: task.priority, status: task.status, due_date: task.due_date ?? '', notes: task.notes ?? '' }
      : EMPTY_FORM
  );
  const [error, setError] = useState('');

  // Reset form when modal opens with a different task
  const handleOpen = () => {
    setForm(
      task
        ? { title: task.title, priority: task.priority, status: task.status, due_date: task.due_date ?? '', notes: task.notes ?? '' }
        : EMPTY_FORM
    );
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { setError('Title is required.'); return; }
    setError('');
    const payload: TaskFormData = {
      ...form,
      due_date: form.due_date || undefined,
      notes:    form.notes    || undefined,
    };
    try {
      if (task) {
        await updateMutation.mutateAsync({ id: task.id, data: payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      onClose();
    } catch {
      setError('Something went wrong. Please try again.');
    }
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={task ? 'Edit Task' : 'New Task'}
      maxWidth="md"
    >
      {/* invisible trigger to reset form on open */}
      {isOpen && <span className="hidden" ref={() => { if (isOpen) handleOpen(); }} />}
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

        {/* Title */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Title <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="What needs to be done?"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          />
        </div>

        {/* Priority + Status */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Priority</label>
            <select
              value={form.priority}
              onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value as TaskPriority }))}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as TaskStatus }))}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        {/* Due Date */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Due Date</label>
          <input
            type="date"
            value={form.due_date}
            onChange={(e) => setForm((p) => ({ ...p, due_date: e.target.value }))}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          />
        </div>

        {/* Notes */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Notes</label>
          <textarea
            rows={3}
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Additional details..."
            className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="flex-1 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="flex-1 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50 transition-colors"
          >
            {isLoading ? 'Saving...' : task ? 'Save Changes' : 'Add Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

// ── Main Page ────────────────────────────────────────────────────────────────

export const TasksPage = () => {
  const [filters, setFilters] = useState<TaskFilters>({ page: 1 });
  const [modalOpen, setModalOpen]     = useState(false);
  const [editTarget, setEditTarget]   = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const { data, isLoading, error } = useTasks(filters);
  const updateMutation = useUpdateTask();
  const deleteMutation = useDeleteTask();

  const updateFilter = (key: keyof TaskFilters, value: string | number) =>
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));

  const openAdd = () => { setEditTarget(null); setModalOpen(true); };
  const openEdit = (task: Task) => { setEditTarget(task); setModalOpen(true); };

  const handleStatusChange = async (task: Task, status: TaskStatus) => {
    try {
      await updateMutation.mutateAsync({ id: task.id, data: { status } });
    } catch { /* silent */ }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch { /* error surfaces via mutation */ }
  };

  // Summary counts from current page data (or 0 while loading)
  const allTasks = data?.data ?? [];
  const counts = {
    total:       data?.total ?? 0,
    pending:     allTasks.filter((t) => t.status === 'pending').length,
    in_progress: allTasks.filter((t) => t.status === 'in_progress').length,
    completed:   allTasks.filter((t) => t.status === 'completed').length,
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Task Planner</h1>
          <p className="text-sm text-gray-500">Manage your day-to-day tasks</p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Task
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total',       value: counts.total,       color: 'text-gray-900',   bg: 'bg-white' },
          { label: 'Pending',     value: counts.pending,     color: 'text-slate-600',  bg: 'bg-white' },
          { label: 'In Progress', value: counts.in_progress, color: 'text-blue-600',   bg: 'bg-white' },
          { label: 'Completed',   value: counts.completed,   color: 'text-green-600',  bg: 'bg-white' },
        ].map(({ label, value, color, bg }) => (
          <div key={label} className={`rounded-xl ${bg} p-4 shadow-sm`}>
            <p className="text-xs font-medium text-gray-500">{label}</p>
            <p className={`mt-1 text-2xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search tasks..."
              onChange={(e) => updateFilter('search', e.target.value)}
              className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <select
            onChange={(e) => updateFilter('priority', e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <select
            onChange={(e) => updateFilter('status', e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
          <input
            type="date"
            placeholder="Due by"
            onChange={(e) => updateFilter('due_date_to', e.target.value)}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <PageLoader />
        ) : error ? (
          <ErrorMessage message="Failed to load tasks." className="m-4" />
        ) : !allTasks.length ? (
          <EmptyState
            title="No tasks found"
            description="Try adjusting filters or add your first task."
            action={
              <button
                onClick={openAdd}
                className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
              >
                Add Task
              </button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Task</th>
                    <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Priority</th>
                    <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Status</th>
                    <th className="px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-gray-500">Due Date</th>
                    <th className="px-4 py-3 text-center text-[13px] font-semibold uppercase tracking-wide text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {allTasks.map((task) => (
                    <tr key={task.id} className={`hover:bg-gray-50 transition-colors ${task.status === 'completed' ? 'opacity-60' : ''}`}>
                      {/* Title */}
                      <td className="px-4 py-3 max-w-xs">
                        <p className={`text-sm font-medium text-gray-900 ${task.status === 'completed' ? 'line-through' : ''}`}>
                          {task.title}
                        </p>
                        {task.notes && (
                          <p className="mt-0.5 text-xs text-gray-400 truncate">{task.notes}</p>
                        )}
                      </td>

                      {/* Priority */}
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${PRIORITY_BADGE[task.priority]}`}>
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                      </td>

                      {/* Status — inline dropdown */}
                      <td className="px-4 py-3">
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusChange(task, e.target.value as TaskStatus)}
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border-0 outline-none cursor-pointer ${STATUS_BADGE[task.status]}`}
                        >
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                        </select>
                      </td>

                      {/* Due Date */}
                      <td className="px-4 py-3">
                        {task.due_date ? (
                          <span className={`flex items-center gap-1.5 text-sm ${isOverdue(task) ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                            <CalendarDays className="h-3.5 w-3.5 flex-shrink-0" />
                            {formatDate(task.due_date)}
                            {isOverdue(task) && <span className="text-xs">(overdue)</span>}
                          </span>
                        ) : (
                          <span className="text-sm text-gray-400">—</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => openEdit(task)}
                            title="Edit"
                            className="rounded-md p-1.5 text-gray-400 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(task)}
                            title="Delete"
                            className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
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
            {data && (
              <div className="px-4 py-3">
                <Pagination
                  currentPage={data.current_page}
                  lastPage={data.last_page}
                  total={data.total}
                  perPage={data.per_page}
                  onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* Add / Edit Modal */}
      <TaskFormModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditTarget(null); }}
        task={editTarget}
      />

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};
