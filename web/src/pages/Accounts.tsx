import { useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Banknote, Building2, Clock, CreditCard, Landmark, Pencil, Plus, Trash2, TrendingUp, Wallet } from 'lucide-react';
import type { AccountsViewProps } from './types';
import { ledgerKeys, useCreateAccountMutation, useDeleteAccountMutation, useUpdateAccountMutation } from '../api/queries';
import { ACCOUNT_TYPES, CURRENCIES, capitalize, formatCents, toDateTimeLocalValue } from '../utils';
import { Badge, Button, CurrencyInput, EmptyState, Modal } from '../components';

export function AccountsView({ api, accounts, addToast, requestConfirm }: AccountsViewProps) {
  const [pointInTime, setPointInTime] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [form, setForm] = useState({
    name: '',
    type: 'checking',
    currency: 'USD',
    openingBalance: 0,
    notes: ''
  });
  const createAccountMutation = useCreateAccountMutation(api);
  const updateAccountMutation = useUpdateAccountMutation(api);
  const deleteAccountMutation = useDeleteAccountMutation(api);
  const pointInTimeIso = pointInTime ? new Date(pointInTime).toISOString() : '';

  const balanceQueries = useQueries({
    queries: pointInTimeIso
      ? accounts.map((account) => ({
        queryKey: ledgerKeys.accounts.balanceAt(account._id, pointInTimeIso),
        queryFn: async () => {
          const res = await api.getAccountBalance(account._id, pointInTimeIso);
          return res?.data;
        }
      }))
      : []
  });

  const historicalBalances = useMemo(
    () =>
      pointInTimeIso
        ? Object.fromEntries(
          accounts.map((account, index) => [account._id, balanceQueries[index]?.data]).filter((entry) => Boolean(entry[1]))
        )
        : {},
    [accounts, balanceQueries, pointInTimeIso]
  );
  const loadingBalances = pointInTimeIso && balanceQueries.some((query) => query.isLoading);
  const fetchingBalances = pointInTimeIso && balanceQueries.some((query) => query.isFetching);
  const staleBalances = pointInTimeIso && balanceQueries.some((query) => query.isStale);
  const hasBalanceError = pointInTimeIso && balanceQueries.some((query) => query.isError);

  const applyPreset = (daysAgo) => {
    if (daysAgo === 0) {
      setPointInTime('');
      return;
    }
    const d = new Date();
    if (daysAgo === 'monthStart') {
      d.setDate(1);
      d.setHours(0, 0, 0, 0);
    } else {
      d.setDate(d.getDate() - daysAgo);
    }
    setPointInTime(toDateTimeLocalValue(d.toISOString()));
  };

  const openCreate = () => {
    setEditingAccount(null);
    setForm({ name: '', type: 'checking', currency: 'USD', openingBalance: 0, notes: '' });
    setModalOpen(true);
  };

  const openEdit = (acc) => {
    setEditingAccount(acc);
    setForm({
      name: acc.name,
      type: acc.type,
      currency: acc.currency,
      openingBalance: acc.openingBalance,
      notes: acc.notes || ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingAccount) {
        await updateAccountMutation.mutateAsync({
          id: editingAccount._id,
          payload: {
          name: form.name,
          type: form.type,
          openingBalance: form.openingBalance,
          notes: form.notes
          }
        });
        addToast('Account updated successfully', 'success');
      } else {
        await createAccountMutation.mutateAsync(form);
        addToast('Account created successfully', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDelete = (acc) => {
    requestConfirm(
      'Delete Account',
      `Are you sure you want to archive "${acc.name}"? This performs a soft delete.`,
      async () => {
        try {
          await deleteAccountMutation.mutateAsync(acc._id);
          addToast('Account deleted', 'success');
        } catch (err) {
          addToast(err.message, 'error');
        }
      }
    );
  };

  const getAccountIcon = (type) => {
    switch (type) {
      case 'credit':
        return CreditCard;
      case 'savings':
        return Landmark;
      case 'investment':
        return TrendingUp;
      case 'wallet':
        return Banknote;
      case 'loan':
        return Building2;
      default:
        return Wallet;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">Accounts</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Manage bank accounts, cards, wallets, and inspect point-in-time balances.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> New Account
        </Button>
      </div>

      {/* Point-in-Time Balance Explorer */}
      <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-zinc-100">Point-in-Time Balance Explorer</div>
            <div className="text-xs text-zinc-400">
              {pointInTime
                ? `Showing historical balances as of ${new Date(pointInTime).toLocaleString()}`
                : 'Showing real-time current balances'}
            </div>
            {hasBalanceError && (
              <div className="text-[11px] text-rose-300 mt-1">Failed to fetch one or more historical balances.</div>
            )}
            {fetchingBalances && !loadingBalances && (
              <div className="text-[11px] text-zinc-500 mt-1">Refreshing historical balances…</div>
            )}
            {!fetchingBalances && staleBalances && (
              <div className="text-[11px] text-amber-300 mt-1">Showing stale historical balances.</div>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={!pointInTime ? 'primary' : 'secondary'} size="sm" onClick={() => applyPreset(0)}>
            Now
          </Button>
          <Button variant="secondary" size="sm" onClick={() => applyPreset(7)}>
            7d ago
          </Button>
          <Button variant="secondary" size="sm" onClick={() => applyPreset(30)}>
            30d ago
          </Button>
          <Button variant="secondary" size="sm" onClick={() => applyPreset('monthStart')}>
            Start of Month
          </Button>
          <input
            type="datetime-local"
            value={pointInTime}
            onChange={(e) => setPointInTime(e.target.value)}
            className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Accounts Grid */}
      {accounts.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No accounts yet"
          description="Create your first checking, savings, or credit card account."
          action={<Button onClick={openCreate}><Plus className="w-4 h-4" /> Create Account</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {accounts.map((acc) => {
            const Icon = getAccountIcon(acc.type);
            const hist = historicalBalances[acc._id];
            const displayedBalance = pointInTime && hist ? hist.balance : acc.currentBalance;
            const isNegative = displayedBalance < 0;

            return (
              <div
                key={acc._id}
                className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-zinc-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2.5 rounded-xl bg-zinc-800/90 text-indigo-400 border border-zinc-700/60">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-zinc-100 truncate">{acc.name}</h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Badge variant="zinc">{capitalize(acc.type)}</Badge>
                        <Badge variant="indigo">{acc.currency}</Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(acc)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 cursor-pointer"
                      title="Edit account"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(acc)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 cursor-pointer"
                      title="Delete account"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="text-xs text-zinc-500 mb-0.5">
                    {pointInTime ? 'Historical Balance' : 'Current Balance'}
                  </div>
                  <div
                    className={`text-2xl font-semibold tabular-nums tracking-tight ${loadingBalances
                      ? 'opacity-50'
                      : isNegative
                        ? 'text-rose-400'
                        : 'text-emerald-400'
                      }`}
                  >
                    {formatCents(displayedBalance, acc.currency)}
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500">
                  <span>Opening: {formatCents(acc.openingBalance, acc.currency)}</span>
                  {acc.notes && <span className="truncate max-w-[160px]" title={acc.notes}>{acc.notes}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Account Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingAccount ? 'Edit Account' : 'Create New Account'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Account Name</label>
            <input
              type="text"
              required
              maxLength={255}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Primary Checking"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Account Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t} value={t}>{capitalize(t)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Currency</label>
              <select
                value={form.currency}
                disabled={Boolean(editingAccount)}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Opening Balance</label>
            <CurrencyInput
              valueCents={form.openingBalance}
              onChangeCents={(val) => setForm({ ...form, openingBalance: val })}
              currency={form.currency}
              allowNegative
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Optional account details..."
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingAccount ? 'Save Changes' : 'Create Account'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// VIEW 3: TRANSACTIONS
// ============================================================================
