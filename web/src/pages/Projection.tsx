import { useMemo, useState } from 'react';
import { Pencil, Plus, Repeat, Trash2 } from 'lucide-react';
import type { ProjectionViewProps } from './types';
import {
  useCreateScheduledItemMutation,
  useDeleteScheduledItemMutation,
  useProjectionQuery,
  useScheduledItemsQuery,
  useUpdateScheduledItemMutation
} from '../api/queries';
import { RECURRENCES, SCHEDULED_TYPES, capitalize, daysFromNowISO, formatCents, formatDate, toDateInputValue } from '../utils';
import { Badge, Button, CurrencyInput, EmptyState, Modal, ProjectionChart } from '../components';

export function ProjectionView({ api, accounts, addToast, requestConfirm }: ProjectionViewProps) {
  const [selectedAccountId, setSelectedAccountId] = useState('ALL');
  const [days, setDays] = useState(90);
  const [includeInactive, setIncludeInactive] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    accountId: '',
    description: '',
    amount: 0,
    type: 'bill',
    category: 'utilities',
    startDate: toDateInputValue(new Date().toISOString()),
    nextOccurrence: toDateInputValue(daysFromNowISO(7)),
    recurrence: 'monthly',
    projectId: '',
    notes: '',
    isActive: true
  });

  const accountMap = useMemo(() => Object.fromEntries(accounts.map((a) => [a._id, a])), [accounts]);
  const projectionQuery = useProjectionQuery(api, selectedAccountId, days);
  const scheduledItemsQuery = useScheduledItemsQuery(api, {
    accountId: selectedAccountId === 'ALL' ? undefined : selectedAccountId,
    includeInactive
  });
  const createScheduledItemMutation = useCreateScheduledItemMutation(api);
  const updateScheduledItemMutation = useUpdateScheduledItemMutation(api);
  const deleteScheduledItemMutation = useDeleteScheduledItemMutation(api);
  const projection = projectionQuery.data || { data: [], summary: {} };
  const scheduledItems = scheduledItemsQuery.data || [];

  const openCreate = () => {
    setEditingItem(null);
    setForm({
      accountId: selectedAccountId !== 'ALL' ? selectedAccountId : accounts[0]?._id || '',
      description: '',
      amount: 0,
      type: 'bill',
      category: 'utilities',
      startDate: toDateInputValue(new Date().toISOString()),
      nextOccurrence: toDateInputValue(daysFromNowISO(7)),
      recurrence: 'monthly',
      projectId: '',
      notes: '',
      isActive: true
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      accountId: item.accountId,
      description: item.description,
      amount: item.amount,
      type: item.type,
      category: item.category || 'other',
      startDate: toDateInputValue(item.startDate),
      nextOccurrence: toDateInputValue(item.nextOccurrence),
      recurrence: item.recurrence,
      projectId: item.projectId || '',
      notes: item.notes || '',
      isActive: item.isActive !== false
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.amount < 1) {
      addToast('Amount must be greater than 0', 'warning');
      return;
    }
    const payload = {
      accountId: form.accountId,
      description: form.description,
      amount: form.amount,
      type: form.type,
      category: form.category,
      startDate: new Date(form.startDate + 'T09:00:00').toISOString(),
      nextOccurrence: new Date(form.nextOccurrence + 'T09:00:00').toISOString(),
      recurrence: form.recurrence,
      projectId: form.projectId || undefined,
      notes: form.notes || undefined,
      isActive: form.isActive
    };
    try {
      if (editingItem) {
        const { accountId, ...updatePayload } = payload;
        await updateScheduledItemMutation.mutateAsync({ id: editingItem._id, payload: updatePayload });
        addToast('Scheduled item updated', 'success');
      } else {
        await createScheduledItemMutation.mutateAsync(payload);
        addToast('Scheduled item created', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDelete = (item) => {
    requestConfirm(
      'Delete Scheduled Item',
      `Remove "${item.description}" from your future cash flow schedule?`,
      async () => {
        try {
          await deleteScheduledItemMutation.mutateAsync(item._id);
          addToast('Scheduled item deleted', 'success');
        } catch (err) {
          addToast(err.message, 'error');
        }
      }
    );
  };

  const selectedCurrency =
    selectedAccountId === 'ALL' ? 'USD' : accountMap[selectedAccountId]?.currency || 'USD';

  const upcomingEvents = (projection.data || []).filter((pt) => pt.items && pt.items.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Cash Flow &amp; Projections</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Forecast future balances using recurring bills, paychecks, and upcoming one-time items.
          </p>
          {(projectionQuery.isFetching || scheduledItemsQuery.isFetching) && !(projectionQuery.isLoading || scheduledItemsQuery.isLoading) && (
            <p className="text-[11px] text-zinc-500 mt-1">Refreshing projection data…</p>
          )}
          {!projectionQuery.isFetching && projectionQuery.isStale && (
            <p className="text-[11px] text-amber-300 mt-1">Showing stale projection data.</p>
          )}
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> Add Scheduled Item
        </Button>
      </div>

      {/* Controls */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Accounts Combined</option>
            {accounts.map((a) => (
              <option key={a._id} value={a._id}>{a.name} ({a.currency})</option>
            ))}
          </select>

          <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded-xl p-1">
            {[30, 60, 90, 180, 365].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${days === d ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-zinc-400">
          {upcomingEvents.length} projected balance-changing day(s) in next {days} days
        </div>
      </div>

      {/* Interactive Chart */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
        {projectionQuery.isError ? (
          <div className="text-sm text-rose-300 mb-4">
            Failed to load projection.
            <div className="mt-3">
              <Button size="sm" onClick={() => projectionQuery.refetch()}>Retry</Button>
            </div>
          </div>
        ) : null}
        {projectionQuery.isLoading ? <div className="text-sm text-zinc-400 mb-4">Loading projection...</div> : null}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-zinc-100">Projected Balance Trajectory</h2>
          {projection.data?.length > 0 && (
            <div className="text-xs text-zinc-400">
              End Balance:{' '}
              <strong className="text-zinc-100 tabular-nums">
                {formatCents(projection.data[projection.data.length - 1].projectedBalance, selectedCurrency)}
              </strong>
            </div>
          )}
        </div>
        <ProjectionChart data={projection.data} currency={selectedCurrency} height={280} />
      </div>

      {/* Scheduled Items Manager + Upcoming Events */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-zinc-100">Scheduled Items</h2>
            <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
                className="rounded border-zinc-700 bg-zinc-950 text-indigo-500"
              />
              Show inactive
            </label>
          </div>

          {scheduledItems.length === 0 ? (
            <EmptyState icon={Repeat} title="No scheduled items" description="Add recurring income or bills to project your balance." />
          ) : (
            <div className="divide-y divide-zinc-800/80">
              {scheduledItems.map((item) => {
                const acc = accountMap[item.accountId];
                return (
                  <div key={item._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium ${item.isActive === false ? 'text-zinc-500 line-through' : 'text-zinc-100'}`}>
                          {item.description}
                        </span>
                        <Badge variant={item.type === 'income' ? 'emerald' : item.type === 'bill' ? 'rose' : 'indigo'}>
                          {capitalize(item.type)}
                        </Badge>
                        <Badge variant="zinc">{capitalize(item.recurrence)}</Badge>
                      </div>
                      <div className="text-xs text-zinc-500 mt-0.5">
                        {acc?.name || 'Account'} • Next: {formatDate(item.nextOccurrence)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-sm font-semibold tabular-nums ${item.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                      >
                        {item.type === 'income' ? '+' : '-'}
                        {formatCents(item.amount, acc?.currency || 'USD')}
                      </span>
                      <button
                        onClick={() => openEdit(item)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Chronological Upcoming Events */}
        <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5">
          <h2 className="text-base font-semibold text-zinc-100 mb-4">Upcoming Events</h2>
          {upcomingEvents.length === 0 ? (
            <p className="text-xs text-zinc-500">No upcoming events in this window.</p>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {upcomingEvents.slice(0, 15).map((ev) => (
                <div key={ev.date} className="p-3 rounded-xl bg-zinc-950/70 border border-zinc-800/80 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-300">{formatDate(ev.date + 'T00:00:00')}</span>
                    <span className="tabular-nums text-zinc-400">
                      Bal: <strong className="text-zinc-100">{formatCents(ev.projectedBalance, selectedCurrency)}</strong>
                    </span>
                  </div>
                  {ev.items.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="text-zinc-400 truncate max-w-[170px]">{it.description}</span>
                      <span className={`tabular-nums font-medium ${it.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {it.type === 'income' ? '+' : '-'}{formatCents(it.amount, selectedCurrency)}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Scheduled Item Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Scheduled Item' : 'New Scheduled Item'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Account</label>
              <select
                required
                disabled={Boolean(editingItem)}
                value={form.accountId}
                onChange={(e) => setForm({ ...form, accountId: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 disabled:opacity-50"
              >
                {accounts.map((a) => (
                  <option key={a._id} value={a._id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
              >
                {SCHEDULED_TYPES.map((t) => (
                  <option key={t} value={t}>{capitalize(t)}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Description</label>
            <input
              type="text"
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="e.g., Monthly Rent or Biweekly Salary"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Amount</label>
              <CurrencyInput
                valueCents={form.amount}
                onChangeCents={(val) => setForm({ ...form, amount: val })}
                currency={accountMap[form.accountId]?.currency || 'USD'}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Recurrence</label>
              <select
                value={form.recurrence}
                onChange={(e) => setForm({ ...form, recurrence: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
              >
                {RECURRENCES.map((r) => (
                  <option key={r} value={r}>{capitalize(r)}</option>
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
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Next Occurrence</label>
              <input
                type="date"
                required
                value={form.nextOccurrence}
                onChange={(e) => setForm({ ...form, nextOccurrence: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="rounded border-zinc-700 bg-zinc-950 text-indigo-500"
            />
            Active in cash flow projections
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingItem ? 'Save Changes' : 'Create Item'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// VIEW 6: PROJECTS
// ============================================================================
