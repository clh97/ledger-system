import { useMemo, useState } from 'react';
import { AlertTriangle, FolderKanban, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { ProjectsViewProps } from './types';
import {
  useCreateProjectMutation,
  useDeleteProjectMutation,
  useProjectTransactionsQuery,
  useUpdateProjectMutation
} from '../api/queries';
import { PROJECT_STATUSES, capitalize, formatCents, formatDate, toDateInputValue } from '../utils';
import { Badge, Button, CurrencyInput, EmptyState, Modal } from '../components';

export function ProjectsView({ api, projects, addToast, requestConfirm }: ProjectsViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProj, setEditingProj] = useState(null);
  const [detailProject, setDetailProject] = useState(null);
  const [conflictBanner, setConflictBanner] = useState('');
  const createProjectMutation = useCreateProjectMutation(api);
  const updateProjectMutation = useUpdateProjectMutation(api);
  const deleteProjectMutation = useDeleteProjectMutation(api);
  const projectTransactionsQuery = useProjectTransactionsQuery(api, detailProject?._id ?? null);
  const detailTxs = projectTransactionsQuery.data ?? [];
  const detailTotalSpend = useMemo(() => {
    if (!detailProject) {
      return 0;
    }

    if (detailTxs.length === 0) {
      return detailProject.currentSpend || 0;
    }

    return detailTxs
      .filter((tx) => tx.type === 'expense')
      .reduce((sum, tx) => sum + tx.amount, 0);
  }, [detailProject, detailTxs]);

  const [form, setForm] = useState({
    name: '',
    description: '',
    budget: 0,
    status: 'active',
    startDate: toDateInputValue(new Date().toISOString()),
    endDate: '',
    notes: ''
  });

  const openCreate = () => {
    setEditingProj(null);
    setForm({
      name: '',
      description: '',
      budget: 500000,
      status: 'active',
      startDate: toDateInputValue(new Date().toISOString()),
      endDate: '',
      notes: ''
    });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingProj(p);
    setForm({
      name: p.name,
      description: p.description || '',
      budget: p.budget || 0,
      status: p.status || 'active',
      startDate: toDateInputValue(p.startDate),
      endDate: toDateInputValue(p.endDate),
      notes: p.notes || ''
    });
    setModalOpen(true);
  };

  const openDetail = (p) => {
    setDetailProject(p);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      description: form.description || undefined,
      budget: form.budget > 0 ? form.budget : undefined,
      status: form.status,
      startDate: new Date(form.startDate + 'T00:00:00').toISOString(),
      endDate: form.endDate ? new Date(form.endDate + 'T00:00:00').toISOString() : undefined,
      notes: form.notes || undefined
    };
    try {
      if (editingProj) {
        await updateProjectMutation.mutateAsync({ id: editingProj._id, payload });
        addToast('Project updated', 'success');
      } else {
        await createProjectMutation.mutateAsync(payload);
        addToast('Project created', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDelete = (p) => {
    setConflictBanner('');
    requestConfirm(
      'Delete Project',
      `Attempt to delete "${p.name}"? Note: Projects with linked transactions cannot be deleted.`,
      async () => {
        try {
          await deleteProjectMutation.mutateAsync(p._id);
          addToast('Project deleted', 'success');
        } catch (err) {
          if (err.status === 409) {
            setConflictBanner(err.message);
            addToast(err.message, 'warning');
          } else {
            addToast(err.message, 'error');
          }
        }
      }
    );
  };

  const statusBadge = (status) => {
    switch (status) {
      case 'active':
        return <Badge variant="emerald">Active</Badge>;
      case 'completed':
        return <Badge variant="indigo">Completed</Badge>;
      case 'paused':
        return <Badge variant="amber">Paused</Badge>;
      default:
        return <Badge variant="zinc">Archived</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Projects</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Track dedicated budgets and expenses for initiatives like remodeling or travel.
          </p>
          {projectTransactionsQuery.isFetching && detailProject ? (
            <p className="text-[11px] text-zinc-500 mt-1">Refreshing project transactions…</p>
          ) : null}
          {!projectTransactionsQuery.isFetching && projectTransactionsQuery.isStale && detailProject ? (
            <p className="text-[11px] text-amber-300 mt-1">Showing stale project transaction data.</p>
          ) : null}
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> New Project
        </Button>
      </div>

      {conflictBanner && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1">{conflictBanner}</div>
          <button onClick={() => setConflictBanner('')} className="text-amber-400 hover:text-amber-200 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create a project to group related expenses and monitor budget progress."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((p) => {
            const pct = p.budget ? Math.min(100, Math.round(((p.currentSpend || 0) / p.budget) * 100)) : 0;
            const isOver = p.budget && (p.currentSpend || 0) > p.budget;

            return (
              <div
                key={p._id}
                className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-zinc-700 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      onClick={() => openDetail(p)}
                      className="text-left font-semibold text-base text-zinc-100 hover:text-indigo-400 transition-colors cursor-pointer"
                    >
                      {p.name}
                    </button>
                    {statusBadge(p.status)}
                  </div>
                  {p.description && <p className="text-xs text-zinc-400 line-clamp-2">{p.description}</p>}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Spent</span>
                    <span className="tabular-nums">
                      <strong className={isOver ? 'text-rose-400' : 'text-zinc-100'}>
                        {formatCents(p.currentSpend || 0)}
                      </strong>
                      {p.budget ? <span className="text-zinc-500"> / {formatCents(p.budget)}</span> : null}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isOver ? 'bg-rose-500' : 'bg-indigo-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-500">
                    <span>{formatDate(p.startDate)}{p.endDate ? ` → ${formatDate(p.endDate)}` : ''}</span>
                    <span>{p.transactionCount || 0} txns</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                  <Button variant="ghost" size="sm" onClick={() => openDetail(p)}>
                    View Transactions
                  </Button>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(p)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(p)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Project Detail Modal */}
      <Modal
        isOpen={Boolean(detailProject)}
        onClose={() => setDetailProject(null)}
        title={detailProject?.name || 'Project Details'}
        subtitle={detailProject?.description}
        maxWidth="max-w-2xl"
      >
        {detailProject && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                <div className="text-[11px] text-zinc-500">Total Spend</div>
                <div className="text-lg font-semibold text-zinc-100 tabular-nums mt-0.5">
                  {formatCents(detailTotalSpend)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                <div className="text-[11px] text-zinc-500">Target Budget</div>
                <div className="text-lg font-semibold text-zinc-100 tabular-nums mt-0.5">
                  {detailProject.budget ? formatCents(detailProject.budget) : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                <div className="text-[11px] text-zinc-500">Transactions</div>
                <div className="text-lg font-semibold text-zinc-100 tabular-nums mt-0.5">
                  {detailTxs.length}
                </div>
              </div>
            </div>

            <div className="divide-y divide-zinc-800/80 max-h-80 overflow-y-auto">
              {projectTransactionsQuery.isLoading ? (
                <p className="text-xs text-zinc-500 py-6 text-center">Loading project transactions...</p>
              ) : projectTransactionsQuery.isError ? (
                <div className="text-xs text-rose-300 py-6 text-center">
                  Failed to load project transactions.
                  <div className="mt-3">
                    <Button size="sm" onClick={() => projectTransactionsQuery.refetch()}>Retry</Button>
                  </div>
                </div>
              ) : detailTxs.length === 0 ? (
                <p className="text-xs text-zinc-500 py-6 text-center">No transactions linked to this project yet.</p>
              ) : (
                detailTxs.map((tx) => (
                  <div key={tx._id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <div className="font-medium text-zinc-200">{tx.merchant || tx.description}</div>
                      <div className="text-xs text-zinc-500">{formatDate(tx.occurredAt)} • {capitalize(tx.category)}</div>
                    </div>
                    <div className="font-semibold tabular-nums text-zinc-100">{formatCents(tx.amount)}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Project Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProj ? 'Edit Project' : 'New Project'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Project Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., House Remodeling"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Target Budget</label>
              <CurrencyInput
                valueCents={form.budget}
                onChangeCents={(val) => setForm({ ...form, budget: val })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>{capitalize(s)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Start Date</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Target End Date</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingProj ? 'Save Changes' : 'Create Project'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// VIEW 7: AI INSIGHTS REPORT (BONUS)
// ============================================================================
