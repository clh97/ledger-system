import { useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Circle, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { TransactionsViewProps } from './types';
import {
  useCreateTransactionMutation,
  useDeleteTransactionMutation,
  useToggleReconciledMutation,
  useTransactionsQuery,
  useUpdateTransactionMutation
} from '../api/queries';
import { CATEGORIES, TRANSACTION_TYPES, capitalize, formatCents, formatDate, toDateTimeLocalValue } from '../utils';
import { Badge, Button, CurrencyInput, EmptyState, Modal, Pagination } from '../components';

export function TransactionsView({ api, accounts, projects, addToast, requestConfirm }: TransactionsViewProps) {
  const [filters, setFilters] = useState({
    accountId: '',
    type: '',
    category: '',
    projectId: '',
    startDate: '',
    endDate: '',
    search: '',
    page: 1,
    limit: 15
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [form, setForm] = useState({
    accountId: '',
    amount: 0,
    type: 'expense',
    category: 'groceries',
    occurredAt: toDateTimeLocalValue(new Date().toISOString()),
    description: '',
    merchant: '',
    projectId: '',
    notes: '',
    isReconciled: false
  });

  const accountMap = useMemo(() => Object.fromEntries(accounts.map((a) => [a._id, a])), [accounts]);
  const projectMap = useMemo(() => Object.fromEntries(projects.map((p) => [p._id, p])), [projects]);
  const createTransactionMutation = useCreateTransactionMutation(api);
  const updateTransactionMutation = useUpdateTransactionMutation(api);
  const toggleReconciledMutation = useToggleReconciledMutation(api);
  const deleteTransactionMutation = useDeleteTransactionMutation(api);
  const queryFilters = useMemo(
    () => ({
      accountId: filters.accountId || undefined,
      type: filters.type || undefined,
      category: filters.category || undefined,
      projectId: filters.projectId || undefined,
      startDate: filters.startDate ? new Date(filters.startDate + 'T00:00:00').toISOString() : undefined,
      endDate: filters.endDate ? new Date(filters.endDate + 'T23:59:59').toISOString() : undefined,
      page: filters.page,
      limit: filters.limit
    }),
    [filters]
  );
  const transactionsQuery = useTransactionsQuery(api, queryFilters);
  const transactions = transactionsQuery.data?.data ?? [];
  const pagination = transactionsQuery.data?.pagination ?? { total: 0, page: 1, limit: filters.limit };
  const loading = transactionsQuery.isLoading;

  const displayedTransactions = useMemo(() => {
    if (!filters.search.trim()) return transactions;
    const q = filters.search.toLowerCase();
    return transactions.filter(
      (t) =>
        (t.description || '').toLowerCase().includes(q) ||
        (t.merchant || '').toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q)
    );
  }, [transactions, filters.search]);

  const openCreate = () => {
    setEditingTx(null);
    setForm({
      accountId: accounts[0]?._id || '',
      amount: 0,
      type: 'expense',
      category: 'groceries',
      occurredAt: toDateTimeLocalValue(new Date().toISOString()),
      description: '',
      merchant: '',
      projectId: '',
      notes: '',
      isReconciled: false
    });
    setModalOpen(true);
  };

  const openEdit = (tx) => {
    setEditingTx(tx);
    setForm({
      accountId: tx.accountId,
      amount: tx.amount,
      type: tx.type,
      category: tx.category,
      occurredAt: toDateTimeLocalValue(tx.occurredAt),
      description: tx.description,
      merchant: tx.merchant || '',
      projectId: tx.projectId || '',
      notes: tx.notes || '',
      isReconciled: Boolean(tx.isReconciled)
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
      amount: form.amount,
      type: form.type,
      category: form.category,
      occurredAt: new Date(form.occurredAt).toISOString(),
      description: form.description,
      merchant: form.merchant || undefined,
      projectId: form.projectId || undefined,
      notes: form.notes || undefined,
      isReconciled: form.isReconciled
    };
    try {
      if (editingTx) {
        const { accountId, ...updatePayload } = payload;
        await updateTransactionMutation.mutateAsync({ id: editingTx._id, payload: updatePayload });
        addToast('Transaction updated', 'success');
      } else {
        await createTransactionMutation.mutateAsync(payload);
        addToast('Transaction recorded', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const toggleReconciled = async (tx) => {
    try {
      await toggleReconciledMutation.mutateAsync({ id: tx._id, isReconciled: !tx.isReconciled });
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDelete = (tx) => {
    requestConfirm(
      'Delete Transaction',
      `Delete "${tx.description}" (${formatCents(tx.amount)})? This cannot be undone.`,
      async () => {
        try {
          await deleteTransactionMutation.mutateAsync(tx._id);
          addToast('Transaction deleted', 'success');
        } catch (err) {
          addToast(err.message, 'error');
        }
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Transactions</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Filter, reconcile, and categorize all income, expenses, and transfers.
          </p>
          {transactionsQuery.isFetching && !transactionsQuery.isLoading && (
            <p className="text-[11px] text-zinc-500 mt-1">Refreshing server data…</p>
          )}
          {!transactionsQuery.isFetching && transactionsQuery.isStale && (
            <p className="text-[11px] text-amber-300 mt-1">Showing stale transaction data.</p>
          )}
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> Add Transaction
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search merchant or description..."
              className="w-full pl-9 pr-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={filters.accountId}
            onChange={(e) => setFilters({ ...filters, accountId: e.target.value, page: 1 })}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Accounts</option>
            {accounts.map((a) => (
              <option key={a._id} value={a._id}>{a.name}</option>
            ))}
          </select>

          <select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value, page: 1 })}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Types</option>
            {TRANSACTION_TYPES.map((t) => (
              <option key={t} value={t}>{capitalize(t)}</option>
            ))}
          </select>

          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{capitalize(c)}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 items-center">
          <select
            value={filters.projectId}
            onChange={(e) => setFilters({ ...filters, projectId: e.target.value, page: 1 })}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>{p.name}</option>
            ))}
          </select>

          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value, page: 1 })}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
            title="Start Date"
          />

          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value, page: 1 })}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
            title="End Date"
          />

          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setFilters({
                accountId: '',
                type: '',
                category: '',
                projectId: '',
                startDate: '',
                endDate: '',
                search: '',
                page: 1,
                limit: 15
              })
            }
          >
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 sm:p-5 overflow-hidden">
        {transactionsQuery.isError && !transactions.length ? (
          <div className="py-12 text-center text-sm text-rose-300">
            Failed to load transactions.
            <div className="mt-3">
              <Button size="sm" onClick={() => transactionsQuery.refetch()}>Retry</Button>
            </div>
          </div>
        ) : loading ? (
          <div className="py-12 text-center text-sm text-zinc-400">Loading transactions...</div>
        ) : displayedTransactions.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title="No matching transactions"
            description="Try adjusting your filters or add a new transaction."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-500">
                    <th className="py-2.5 px-2 w-10 text-center">Rec</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Merchant / Description</th>
                    <th className="py-2.5 px-3">Account</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Project</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70 text-sm">
                  {displayedTransactions.map((tx) => {
                    const acc = accountMap[tx.accountId];
                    const proj = tx.projectId ? projectMap[tx.projectId] : null;
                    return (
                      <tr key={tx._id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="py-3 px-2 text-center">
                          <button
                            onClick={() => toggleReconciled(tx)}
                            className="text-zinc-500 hover:text-emerald-400 transition-colors cursor-pointer"
                            title={tx.isReconciled ? 'Reconciled' : 'Mark reconciled'}
                          >
                            {tx.isReconciled ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto" />
                            ) : (
                              <Circle className="w-4 h-4 mx-auto" />
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-3 text-xs text-zinc-400 whitespace-nowrap">
                          {formatDate(tx.occurredAt)}
                        </td>
                        <td className="py-3 px-3 min-w-[180px]">
                          <div className="font-medium text-zinc-100">{tx.merchant || tx.description}</div>
                          {tx.merchant && <div className="text-xs text-zinc-500 truncate max-w-[240px]">{tx.description}</div>}
                        </td>
                        <td className="py-3 px-3 text-xs text-zinc-300 whitespace-nowrap">
                          {acc?.name || '—'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <Badge variant={tx.type === 'income' ? 'emerald' : tx.type === 'transfer' ? 'indigo' : 'zinc'}>
                            {capitalize(tx.category)}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {proj ? <Badge variant="violet">{proj.name}</Badge> : <span className="text-zinc-600 text-xs">—</span>}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-semibold tabular-nums whitespace-nowrap ${tx.type === 'income'
                            ? 'text-emerald-400'
                            : tx.type === 'transfer'
                              ? 'text-indigo-400'
                              : 'text-zinc-100'
                            }`}
                        >
                          {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                          {formatCents(tx.amount, acc?.currency || 'USD')}
                        </td>
                        <td className="py-3 px-2 text-right whitespace-nowrap">
                          <button
                            onClick={() => openEdit(tx)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(tx)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              page={pagination.page}
              limit={pagination.limit}
              total={pagination.total}
              onPageChange={(p) => setFilters({ ...filters, page: p })}
            />
          </>
        )}
      </div>

      {/* Create / Edit Transaction Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTx ? 'Edit Transaction' : 'Record Transaction'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Account</label>
              <select
                required
                disabled={Boolean(editingTx)}
                value={form.accountId}
                onChange={(e) => setForm({ ...form, accountId: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
              >
                {accounts.map((a) => (
                  <option key={a._id} value={a._id}>{a.name} ({a.currency})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
              >
                {TRANSACTION_TYPES.map((t) => (
                  <option key={t} value={t}>{capitalize(t)}</option>
                ))}
              </select>
            </div>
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
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{capitalize(c)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Merchant</label>
              <input
                type="text"
                maxLength={255}
                value={form.merchant}
                onChange={(e) => setForm({ ...form, merchant: e.target.value })}
                placeholder="e.g., Whole Foods"
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Date &amp; Time</label>
              <input
                type="datetime-local"
                required
                value={form.occurredAt}
                onChange={(e) => setForm({ ...form, occurredAt: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Description</label>
            <input
              type="text"
              required
              maxLength={500}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brief description of transaction"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Project (Optional)</label>
            <select
              value={form.projectId}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
            >
              <option value="">None</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isReconciled}
              onChange={(e) => setForm({ ...form, isReconciled: e.target.checked })}
              className="rounded border-zinc-700 bg-zinc-950 text-indigo-500 focus:ring-indigo-500"
            />
            Mark as reconciled with bank statement
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingTx ? 'Save Changes' : 'Save Transaction'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// VIEW 4: BUDGETS & MONTHLY CATEGORY REPORTS
// ============================================================================
