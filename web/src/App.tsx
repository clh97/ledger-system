import { useState } from 'react'
import {
  Building,
  CreditCard,
  PieChart,
  TrendingUp,
  Target,
  Sparkles,
  Wallet,
} from 'lucide-react'
import './App.css'
import Accounts from './pages/Accounts'
import Transactions from './pages/Transactions'
import BudgetsProjection from './pages/BudgetsProjection'
import MonthlyCategories from './pages/MonthlyCategories'
import Projects from './pages/Projects'
import InsightsReport from './pages/InsightsReport'

type Page = 'accounts' | 'transactions' | 'budgets' | 'categories' | 'projects' | 'insights'

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('accounts')

  const renderPage = () => {
    switch (currentPage) {
      case 'accounts':
        return <Accounts />
      case 'transactions':
        return <Transactions />
      case 'budgets':
        return <BudgetsProjection />
      case 'categories':
        return <MonthlyCategories />
      case 'projects':
        return <Projects />
      case 'insights':
        return <InsightsReport />
      default:
        return <Accounts />
    }
  }

  const navItems = [
    { id: 'accounts', label: 'Accounts', icon: Building, value: 'accounts' as Page },
    { id: 'transactions', label: 'Transactions', icon: CreditCard, value: 'transactions' as Page },
    { id: 'budgets', label: 'Budgets', icon: PieChart, value: 'budgets' as Page },
    { id: 'categories', label: 'Categories', icon: TrendingUp, value: 'categories' as Page },
    { id: 'projects', label: 'Projects', icon: Target, value: 'projects' as Page },
    { id: 'insights', label: 'Insights', icon: Sparkles, value: 'insights' as Page },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Header & Navigation */}
      <nav className="sticky top-0 z-50 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
            <div className="flex-shrink-0 flex items-center gap-3">
              <Wallet className="w-8 h-8 text-purple-600" />
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                  Personal Ledger
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Manage your accounts, transactions & budgets
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    onClick={() => setCurrentPage(item.value)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${currentPage === item.value
                        ? 'bg-purple-600 text-white shadow-md'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                      }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {renderPage()}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 mt-12">
        <div className="max-w-7xl mx-auto px-4 py-6 text-center text-sm text-slate-600 dark:text-slate-400">
          <p>Personal Finance Dashboard • Built with React, Vite & TailwindCSS</p>
        </div>
      </footer>
    </div>
  )
}

export default App
