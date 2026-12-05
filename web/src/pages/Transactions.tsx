import { useState, useEffect } from 'react'
import {
    Plus,
    X,
    Edit2,
    Trash2,
    Loader,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react'
import { transactionsApi, accountsApi, projectsApi } from '../api'
import {
    formatMoney,
    formatDate,
    formatDateTime,
    formatTransactionType,
    formatCategory,
    getTransactionTypeIcon,
    getCategoryIcon,
} from '../format'

interface Account {
    _id: string
    name: string
    currency: string
}

interface Project {
    _id: string
    name: string
}

interface Transaction {
    _id: string
    accountId: string
    amount: number
    type: 'income' | 'expense' | 'transfer'
    category: string
    occurredAt: string
    description?: string
    merchant?: string
    projectId?: string
    notes?: string
    isReconciled: boolean
    createdAt: string
    updatedAt: string
}

interface CreateTransactionForm {
    accountId: string
    amount: string
    type: 'income' | 'expense' | 'transfer'
    category: string
    occurredAt: string
    description: string
    merchant: string
    projectId: string
    notes: string
}

interface FilterOptions {
    accountId: string
    category: string
    type: string
    projectId: string
    startDate: string
    endDate: string
    page: number
    limit: number
}

const CATEGORIES = [
    'salary',
    'freelance',
    'investment',
    'groceries',
    'dining',
    'transportation',
    'utilities',
    'entertainment',
    'healthcare',
    'shopping',
    'housing',
    'insurance',
    'subscriptions',
    'transfer',
    'other',
]

const TRANSACTION_TYPES = ['income', 'expense', 'transfer']

export default function Transactions() {
    const [transactions, setTransactions] = useState<Transaction[]>([])
    const [accounts, setAccounts] = useState<Account[]>([])
    const [projects, setProjects] = useState<Project[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [showCreateForm, setShowCreateForm] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 25 })

    const [formData, setFormData] = useState<CreateTransactionForm>({
        accountId: '',
        amount: '',
        type: 'expense',
        category: 'other',
        occurredAt: formatDate(new Date()),
        description: '',
        merchant: '',
        projectId: '',
        notes: '',
    })

    const [filters, setFilters] = useState<FilterOptions>({
        accountId: '',
        category: '',
        type: '',
        projectId: '',
        startDate: '',
        endDate: '',
        page: 1,
        limit: 25,
    })

    // Load data on mount
    useEffect(() => {
        loadAll()
    }, [])

    // Load transactions when filters change
    useEffect(() => {
        loadTransactions()
    }, [filters.page])

    const loadAll = async () => {
        setLoading(true)
        setError(null)
        try {
            const [accountsData, projectsData] = await Promise.all([
                accountsApi.list(),
                projectsApi.list(),
            ])
            setAccounts((accountsData as Account[]) || [])
            setProjects((projectsData as Project[]) || [])
            await loadTransactions()
        } catch (err) {
            setError(`Failed to load data: ${err instanceof Error ? err.message : 'Unknown error'}`)
        } finally {
            setLoading(false)
        }
    }

    const loadTransactions = async () => {
        setLoading(true)
        try {
            const query: Record<string, unknown> = {
                page: filters.page,
                limit: filters.limit,
            }

            if (filters.accountId) query.accountId = filters.accountId
            if (filters.category) query.category = filters.category
            if (filters.type) query.type = filters.type
            if (filters.projectId) query.projectId = filters.projectId
            if (filters.startDate) query.startDate = filters.startDate
            if (filters.endDate) query.endDate = filters.endDate

            const result = (await transactionsApi.list(query)) as any
            setTransactions(result.data || result || [])
            if (result.pagination) {
                setPagination(result.pagination)
            }
        } catch (err) {
            setError(`Failed to load transactions: ${err instanceof Error ? err.message : 'Unknown error'}`)
        } finally {
            setLoading(false)
        }
    }

    const handleCreateOrUpdate = async (e: React.FormEvent) => {
        e.preventDefault()
        setError(null)

        if (!formData.accountId) {
            setError('Please select an account')
            return
        }

        try {
            const payload = {
                accountId: formData.accountId,
                amount: Math.round(parseFloat(formData.amount) * 100),
                type: formData.type,
                category: formData.category,
                occurredAt: new Date(formData.occurredAt).toISOString(),
                description: formData.description || undefined,
                merchant: formData.merchant || undefined,
                projectId: formData.projectId || undefined,
                notes: formData.notes || undefined,
            }

            if (editingId) {
                await transactionsApi.update(editingId, payload)
            } else {
                await transactionsApi.create(payload)
            }

            setFormData({
                accountId: '',
                amount: '',
                type: 'expense',
                category: 'other',
                occurredAt: formatDate(new Date()),
                description: '',
                merchant: '',
                projectId: '',
                notes: '',
            })
            setEditingId(null)
            setShowCreateForm(false)
            loadTransactions()
        } catch (err) {
            setError(
                `Failed to ${editingId ? 'update' : 'create'} transaction: ${err instanceof Error ? err.message : 'Unknown error'}`
            )
        }
    }

    const handleEdit = (transaction: Transaction) => {
        setEditingId(transaction._id)
        setFormData({
            accountId: transaction.accountId,
            amount: (transaction.amount / 100).toFixed(2),
            type: transaction.type,
            category: transaction.category,
            occurredAt: formatDate(transaction.occurredAt),
            description: transaction.description || '',
            merchant: transaction.merchant || '',
            projectId: transaction.projectId || '',
            notes: transaction.notes || '',
        })
        setShowCreateForm(true)
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this transaction?')) return

        try {
            await transactionsApi.delete(id)
            loadTransactions()
        } catch (err) {
            setError(`Failed to delete transaction: ${err instanceof Error ? err.message : 'Unknown error'}`)
        }
    }

    const handleCancel = () => {
        setEditingId(null)
        setFormData({
            accountId: '',
            amount: '',
            type: 'expense',
            category: 'other',
            occurredAt: formatDate(new Date()),
            description: '',
            merchant: '',
            projectId: '',
            notes: '',
        })
        setShowCreateForm(false)
    }

    const handleFilterChange = (key: keyof FilterOptions, value: any) => {
        setFilters({ ...filters, [key]: value, page: 1 })
    }

    const getAccountName = (accountId: string) => {
        return accounts.find((a) => a._id === accountId)?.name || accountId
    }

    const getProjectName = (projectId?: string) => {
        if (!projectId) return null
        return projects.find((p) => p._id === projectId)?.name || projectId
    }

    if (loading && transactions.length === 0) {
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
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Transactions</h2>
                    <p className="text-slate-600 dark:text-slate-400 mt-1">
                        Record and manage your income and expenses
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
                            New Transaction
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
                        {editingId ? 'Edit Transaction' : 'Create New Transaction'}
                    </h3>

                    <form onSubmit={handleCreateOrUpdate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Account */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Account *
                            </label>
                            <select
                                required
                                value={formData.accountId}
                                onChange={(e) => setFormData({ ...formData, accountId: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                            >
                                <option value="">Select an account...</option>
                                {accounts.map((acc) => (
                                    <option key={acc._id} value={acc._id}>
                                        {acc.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Amount */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Amount *
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                required
                                value={formData.amount}
                                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                                placeholder="0.00"
                            />
                        </div>

                        {/* Type */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Type *
                            </label>
                            <select
                                value={formData.type}
                                onChange={(e) => setFormData({ ...formData, type: e.target.value as 'income' | 'expense' | 'transfer' })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                            >
                                {TRANSACTION_TYPES.map((t) => (
                                    <option key={t} value={t}>
                                        {t.charAt(0).toUpperCase() + t.slice(1)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Category */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Category *
                            </label>
                            <select
                                value={formData.category}
                                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                            >
                                {CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Date */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Date *
                            </label>
                            <input
                                type="date"
                                required
                                value={formData.occurredAt}
                                onChange={(e) => setFormData({ ...formData, occurredAt: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                            />
                        </div>

                        {/* Description */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Description
                            </label>
                            <input
                                type="text"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                                placeholder="e.g., Groceries shopping"
                            />
                        </div>

                        {/* Merchant */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Merchant
                            </label>
                            <input
                                type="text"
                                value={formData.merchant}
                                onChange={(e) => setFormData({ ...formData, merchant: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                                placeholder="e.g., Whole Foods Market"
                            />
                        </div>

                        {/* Project */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Project
                            </label>
                            <select
                                value={formData.projectId}
                                onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                            >
                                <option value="">None</option>
                                {projects.map((proj) => (
                                    <option key={proj._id} value={proj._id}>
                                        {proj.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Notes */}
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Notes
                            </label>
                            <textarea
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                                placeholder="Optional notes"
                                rows={2}
                            />
                        </div>

                        {/* Form Actions */}
                        <div className="md:col-span-2 flex gap-3">
                            <button
                                type="submit"
                                className="bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-6 rounded-lg transition-colors"
                            >
                                {editingId ? 'Update Transaction' : 'Create Transaction'}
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

            {/* Filters */}
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-200 dark:border-slate-700 p-6">
                <div className="flex items-center gap-2 mb-4">
                    <AlertCircle className="w-5 h-5 text-slate-900 dark:text-white" />
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">Filters</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* Account Filter */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Account
                        </label>
                        <select
                            value={filters.accountId}
                            onChange={(e) => handleFilterChange('accountId', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                            <option value="">All accounts</option>
                            {accounts.map((acc) => (
                                <option key={acc._id} value={acc._id}>
                                    {acc.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Type Filter */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Type
                        </label>
                        <select
                            value={filters.type}
                            onChange={(e) => handleFilterChange('type', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                            <option value="">All types</option>
                            {TRANSACTION_TYPES.map((t) => (
                                <option key={t} value={t}>
                                    {t.charAt(0).toUpperCase() + t.slice(1)}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Category Filter */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Category
                        </label>
                        <select
                            value={filters.category}
                            onChange={(e) => handleFilterChange('category', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                            <option value="">All categories</option>
                            {CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Project Filter */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Project
                        </label>
                        <select
                            value={filters.projectId}
                            onChange={(e) => handleFilterChange('projectId', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                            <option value="">All projects</option>
                            {projects.map((proj) => (
                                <option key={proj._id} value={proj._id}>
                                    {proj.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Start Date */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Start Date
                        </label>
                        <input
                            type="date"
                            value={filters.startDate}
                            onChange={(e) => handleFilterChange('startDate', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>

                    {/* End Date */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            End Date
                        </label>
                        <input
                            type="date"
                            value={filters.endDate}
                            onChange={(e) => handleFilterChange('endDate', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>
                </div>
            </div>

            {/* Transactions List */}
            <div className="space-y-4">
                {transactions.length === 0 ? (
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 p-8 text-center">
                        <p className="text-slate-600 dark:text-slate-400 text-lg">
                            No transactions found. Create your first transaction!
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Transactions Table */}
                        <div className="overflow-x-auto bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-200 dark:border-slate-700">
                            <table className="w-full text-sm">
                                <thead className="bg-slate-100 dark:bg-slate-700 border-b border-slate-200 dark:border-slate-600">
                                    <tr>
                                        <th className="px-4 py-3 text-left font-bold text-slate-900 dark:text-white">Date</th>
                                        <th className="px-4 py-3 text-left font-bold text-slate-900 dark:text-white">Account</th>
                                        <th className="px-4 py-3 text-left font-bold text-slate-900 dark:text-white">Type</th>
                                        <th className="px-4 py-3 text-left font-bold text-slate-900 dark:text-white">Category</th>
                                        <th className="px-4 py-3 text-left font-bold text-slate-900 dark:text-white">Description</th>
                                        <th className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">Amount</th>
                                        <th className="px-4 py-3 text-left font-bold text-slate-900 dark:text-white">Project</th>
                                        <th className="px-4 py-3 text-center font-bold text-slate-900 dark:text-white">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                    {transactions.map((tx) => (
                                        <tr key={tx._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                                            <td className="px-4 py-3 text-slate-900 dark:text-white whitespace-nowrap">
                                                {formatDate(tx.occurredAt)}
                                            </td>
                                            <td className="px-4 py-3 text-slate-900 dark:text-white">{getAccountName(tx.accountId)}</td>
                                            <td className="px-4 py-3 text-slate-900 dark:text-white">
                                                <div className="flex items-center gap-2">
                                                    {(() => {
                                                        const Icon = getTransactionTypeIcon(tx.type)
                                                        return (
                                                            <>
                                                                <Icon className="w-4 h-4" />
                                                                <span>{formatTransactionType(tx.type)}</span>
                                                            </>
                                                        )
                                                    })()}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-slate-900 dark:text-white">
                                                <div className="flex items-center gap-2">
                                                    {(() => {
                                                        const Icon = getCategoryIcon(tx.category)
                                                        return (
                                                            <>
                                                                <Icon className="w-4 h-4" />
                                                                <span>{formatCategory(tx.category)}</span>
                                                            </>
                                                        )
                                                    })()}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-slate-900 dark:text-white truncate max-w-xs">
                                                {tx.description || tx.merchant || '-'}
                                            </td>
                                            <td className="px-4 py-3 text-right font-bold">
                                                <span
                                                    className={
                                                        tx.type === 'income'
                                                            ? 'text-green-600 dark:text-green-400'
                                                            : 'text-red-600 dark:text-red-400'
                                                    }
                                                >
                                                    {tx.type === 'income' ? '+' : '-'}
                                                    {formatMoney(tx.amount)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-slate-900 dark:text-white text-sm">
                                                {getProjectName(tx.projectId) || '-'}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <div className="flex gap-2 justify-center">
                                                    <button
                                                        onClick={() => handleEdit(tx)}
                                                        className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                                                        title="Edit"
                                                    >
                                                        <Edit2 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(tx._id)}
                                                        className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                                                        title="Delete"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <div className="flex items-center justify-between bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-200 dark:border-slate-700 p-4">
                            <div className="text-sm text-slate-600 dark:text-slate-400">
                                Showing {transactions.length > 0 ? (filters.page - 1) * filters.limit + 1 : 0} to{' '}
                                {Math.min(filters.page * filters.limit, pagination.total)} of {pagination.total} transactions
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => handleFilterChange('page', Math.max(1, filters.page - 1))}
                                    disabled={filters.page === 1}
                                    className="px-3 py-2 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-300 dark:hover:bg-slate-600 flex items-center gap-1"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                    <span className="hidden sm:inline">Previous</span>
                                </button>
                                <span className="px-3 py-2 text-slate-900 dark:text-white font-medium">
                                    Page {filters.page}
                                </span>
                                <button
                                    onClick={() => handleFilterChange('page', filters.page + 1)}
                                    disabled={filters.page * filters.limit >= pagination.total}
                                    className="px-3 py-2 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-300 dark:hover:bg-slate-600 flex items-center gap-1"
                                >
                                    <span className="hidden sm:inline">Next</span>
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}
