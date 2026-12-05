import { useState, useEffect } from 'react'
import {
    Plus,
    X,
    Edit2,
    Trash2,
    Search,
    Loader,
    AlertCircle,
    TrendingUp,
} from 'lucide-react'
import { accountsApi } from '../api'
import { formatMoney, formatAccountType, formatDate, getAccountTypeIcon } from '../format'

interface Account {
    _id: string
    name: string
    type: string
    currency: string
    openingBalance: number
    currentBalance: number
    isActive: boolean
    notes?: string
    createdAt: string
    updatedAt: string
}

interface CreateAccountForm {
    name: string
    type: 'checking' | 'savings' | 'credit' | 'wallet' | 'investment' | 'loan'
    currency: 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD'
    openingBalance: string
    notes: string
}

interface BalanceQuery {
    accountId: string
    atDate: string
}

export default function Accounts() {
    const [accounts, setAccounts] = useState<Account[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [showCreateForm, setShowCreateForm] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [pointInTimeBalance, setPointInTimeBalance] = useState<Record<string, number | null>>({})
    const [balanceQueryOpen, setBalanceQueryOpen] = useState<string | null>(null)

    const [formData, setFormData] = useState<CreateAccountForm>({
        name: '',
        type: 'checking',
        currency: 'USD',
        openingBalance: '0.00',
        notes: '',
    })

    const [balanceQuery, setBalanceQuery] = useState<BalanceQuery>({
        accountId: '',
        atDate: formatDate(new Date()),
    })

    // Load accounts on mount
    useEffect(() => {
        loadAccounts()
    }, [])

    const loadAccounts = async () => {
        setLoading(true)
        setError(null)
        try {
            const data = (await accountsApi.list()) as Account[]
            setAccounts(data || [])
        } catch (err) {
            setError(`Failed to load accounts: ${err instanceof Error ? err.message : 'Unknown error'}`)
        } finally {
            setLoading(false)
        }
    }

    const handleCreateOrUpdate = async (e: React.FormEvent) => {
        e.preventDefault()
        setError(null)

        try {
            const payload = {
                name: formData.name,
                type: formData.type,
                currency: formData.currency,
                openingBalance: Math.round(parseFloat(formData.openingBalance) * 100),
                notes: formData.notes || undefined,
            }

            if (editingId) {
                await accountsApi.update(editingId, payload)
            } else {
                await accountsApi.create(payload)
            }

            setFormData({ name: '', type: 'checking', currency: 'USD', openingBalance: '0.00', notes: '' })
            setEditingId(null)
            setShowCreateForm(false)
            loadAccounts()
        } catch (err) {
            setError(`Failed to ${editingId ? 'update' : 'create'} account: ${err instanceof Error ? err.message : 'Unknown error'}`)
        }
    }

    const handleEdit = (account: Account) => {
        setEditingId(account._id)
        setFormData({
            name: account.name,
            type: account.type as CreateAccountForm['type'],
            currency: account.currency as CreateAccountForm['currency'],
            openingBalance: (account.openingBalance / 100).toFixed(2),
            notes: account.notes || '',
        })
        setShowCreateForm(true)
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this account?')) return

        try {
            await accountsApi.delete(id)
            loadAccounts()
        } catch (err) {
            setError(`Failed to delete account: ${err instanceof Error ? err.message : 'Unknown error'}`)
        }
    }

    const handleQueryPointInTime = async (e: React.FormEvent) => {
        e.preventDefault()
        setError(null)

        try {
            const balance = await accountsApi.getBalance(balanceQuery.accountId, balanceQuery.atDate) as any
            setPointInTimeBalance((prev) => ({
                ...prev,
                [balanceQuery.accountId]: balance?.data?.balance || 0,
            }))
        } catch (err) {
            setError(`Failed to fetch balance: ${err instanceof Error ? err.message : 'Unknown error'}`)
        }
    }

    const handleCancel = () => {
        setEditingId(null)
        setFormData({ name: '', type: 'checking', currency: 'USD', openingBalance: '0.00', notes: '' })
        setShowCreateForm(false)
    }

    if (loading && accounts.length === 0) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader className="w-8 h-8 text-purple-600 animate-spin" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Accounts</h2>
                    <p className="text-slate-600 dark:text-slate-400 mt-1">
                        Manage your bank accounts and cash accounts
                    </p>
                </div>
                <button
                    onClick={() => {
                        if (showCreateForm && !editingId) {
                            handleCancel()
                        } else {
                            setShowCreateForm(true)
                        }
                    }}
                    className="bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                >
                    {showCreateForm && !editingId ? (
                        <>
                            <X className="w-4 h-4" />
                            Cancel
                        </>
                    ) : (
                        <>
                            <Plus className="w-4 h-4" />
                            New Account
                        </>
                    )}
                </button>
            </div>

            {/* Error Alert */}
            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-400 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            {/* Create/Edit Form */}
            {showCreateForm && (
                <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-200 dark:border-slate-700 p-6">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
                        {editingId ? 'Edit Account' : 'Create New Account'}
                    </h3>

                    <form onSubmit={handleCreateOrUpdate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Account Name *
                            </label>
                            <input
                                type="text"
                                required
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                                placeholder="e.g., Checking Account"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Account Type *
                            </label>
                            <select
                                value={formData.type}
                                onChange={(e) => setFormData({ ...formData, type: e.target.value as CreateAccountForm['type'] })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                            >
                                <option value="checking">Checking</option>
                                <option value="savings">Savings</option>
                                <option value="credit">Credit Card</option>
                                <option value="wallet">Wallet</option>
                                <option value="investment">Investment</option>
                                <option value="loan">Loan</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Currency *
                            </label>
                            <select
                                value={formData.currency}
                                onChange={(e) => setFormData({ ...formData, currency: e.target.value as CreateAccountForm['currency'] })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                            >
                                <option value="USD">USD ($)</option>
                                <option value="EUR">EUR (€)</option>
                                <option value="GBP">GBP (£)</option>
                                <option value="CAD">CAD (C$)</option>
                                <option value="AUD">AUD (A$)</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Opening Balance *
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                required
                                value={formData.openingBalance}
                                onChange={(e) => setFormData({ ...formData, openingBalance: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                                placeholder="0.00"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Notes
                            </label>
                            <textarea
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                                placeholder="Optional notes about this account"
                                rows={2}
                            />
                        </div>

                        <div className="md:col-span-2 flex gap-3">
                            <button
                                type="submit"
                                className="bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-6 rounded-lg transition-colors"
                            >
                                {editingId ? 'Update Account' : 'Create Account'}
                            </button>
                            <button
                                type="button"
                                onClick={handleCancel}
                                className="bg-slate-300 dark:bg-slate-600 hover:bg-slate-400 dark:hover:bg-slate-500 text-slate-900 dark:text-white font-medium py-2 px-6 rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Point-in-Time Balance Query */}
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-200 dark:border-slate-700 p-6">
                <div className="flex items-center gap-2 mb-4">
                    <Search className="w-5 h-5 text-slate-900 dark:text-white" />
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        Query Point-in-Time Balance
                    </h3>
                </div>
                <form onSubmit={handleQueryPointInTime} className="flex gap-3 items-end">
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Select Account
                        </label>
                        <select
                            value={balanceQuery.accountId}
                            onChange={(e) => setBalanceQuery({ ...balanceQuery, accountId: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                            <option value="">Choose an account...</option>
                            {accounts.map((acc) => (
                                <option key={acc._id} value={acc._id}>
                                    {acc.name} ({acc.currency})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex-1">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Date
                        </label>
                        <input
                            type="date"
                            value={balanceQuery.atDate}
                            onChange={(e) => setBalanceQuery({ ...balanceQuery, atDate: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>

                    <button
                        type="submit"
                        className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg transition-colors h-10 flex items-center gap-2"
                    >
                        <Search className="w-4 h-4" />
                        Query
                    </button>
                </form>
            </div>

            {/* Accounts List */}
            <div>
                {accounts.length === 0 ? (
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 p-8 text-center">
                        <p className="text-slate-600 dark:text-slate-400 text-lg">
                            No accounts yet. Create your first account to get started!
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {accounts.map((account) => (
                            <div
                                key={account._id}
                                className="bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-200 dark:border-slate-700 p-6 hover:shadow-lg transition-shadow"
                            >
                                {/* Account Header */}
                                <div className="flex items-start justify-between mb-4">
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                                            {account.name}
                                        </h3>
                                        <div className="flex items-center gap-2 mt-1">
                                            {(() => {
                                                const Icon = getAccountTypeIcon(account.type)
                                                return (
                                                    <>
                                                        <Icon className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                                                        <p className="text-sm text-slate-600 dark:text-slate-400">
                                                            {formatAccountType(account.type)}
                                                        </p>
                                                    </>
                                                )
                                            })()}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleEdit(account)}
                                            className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                                            title="Edit account"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(account._id)}
                                            className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                                            title="Delete account"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                {/* Account Details */}
                                <div className="space-y-3 mb-4 pb-4 border-b border-slate-200 dark:border-slate-700">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-600 dark:text-slate-400">Currency:</span>
                                        <span className="font-medium text-slate-900 dark:text-white">
                                            {account.currency}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-600 dark:text-slate-400">Opening Balance:</span>
                                        <span className="font-medium text-slate-900 dark:text-white">
                                            {formatMoney(account.openingBalance, account.currency)}
                                        </span>
                                    </div>
                                    {account.notes && (
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-600 dark:text-slate-400">Notes:</span>
                                            <span className="font-medium text-slate-900 dark:text-white text-right max-w-xs">
                                                {account.notes}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* Balance Info */}
                                <div className="space-y-2">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <TrendingUp className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                                            <p className="text-xs text-slate-600 dark:text-slate-400">Current Balance</p>
                                        </div>
                                        <p className="text-lg font-bold text-slate-900 dark:text-white">
                                            {formatMoney(account.currentBalance, account.currency)}
                                        </p>
                                    </div>

                                    {pointInTimeBalance[account._id] !== undefined && (
                                        <div className="mt-3 p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-800">
                                            <p className="text-xs text-blue-600 dark:text-blue-400 mb-1">
                                                Balance on {balanceQuery.atDate}
                                            </p>
                                            <p className="text-lg font-bold text-blue-700 dark:text-blue-300">
                                                {formatMoney(pointInTimeBalance[account._id] || 0, account.currency)}
                                            </p>
                                        </div>
                                    )}

                                    <div className="pt-2 text-xs text-slate-500 dark:text-slate-500">
                                        Created: {formatDate(account.createdAt)}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div >
    )
}
