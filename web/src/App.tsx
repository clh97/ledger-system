import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftRight,
  Database,
  FolderKanban,
  Landmark,
  LayoutDashboard,
  Menu,
  PieChart,
  RefreshCw,
  Server,
  Sparkles,
  TrendingUp,
  Wallet,
  X
} from 'lucide-react';
import { Button, Modal, ToastContainer } from './components';
import { createLedgerService, createSeedData } from './api/index';
import { useAccountsQuery, useHealthQuery, useProjectsQuery, useRecentTransactionsQuery } from './api/queries';
import type { ToastType } from './utils';
import { API_BASE_URL } from './utils';
import { AccountsView, BudgetsView, InsightsView, OverviewView, ProjectionView, ProjectsView, TransactionsView } from './pages';

export default function App() {
  // Navigation & UI state
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [apiMode, setApiMode] = useState<'demo' | 'live'>('live'); // 'demo' | 'live'
  const [toasts, setToasts] = useState<Array<{ id: number; message: string; type: ToastType }>>([]);
  const queryClient = useQueryClient();
  const previousApiModeRef = useRef<'demo' | 'live'>(apiMode);

  // Demo Store
  const demoStoreRef = useRef<ReturnType<typeof createSeedData> | null>(null);
  if (!demoStoreRef.current) {
    demoStoreRef.current = createSeedData();
  }

  const api = useMemo(
    () => createLedgerService(apiMode, demoStoreRef, () => undefined),
    [apiMode]
  );

  // Toast helper
  const addToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const accountsQuery = useAccountsQuery(api);
  const projectsQuery = useProjectsQuery(api);
  const recentTransactionsQuery = useRecentTransactionsQuery(api, 100);
  const healthQuery = useHealthQuery(api);

  const accounts = accountsQuery.data ?? [];
  const projects = projectsQuery.data ?? [];
  const recentTransactions = recentTransactionsQuery.data?.data ?? [];
  const loadingCore = accountsQuery.isLoading || projectsQuery.isLoading || recentTransactionsQuery.isLoading;
  const hasCoreError = accountsQuery.isError || projectsQuery.isError || recentTransactionsQuery.isError;
  const coreIsFetching = accountsQuery.isFetching || projectsQuery.isFetching || recentTransactionsQuery.isFetching;
  const coreIsStale = accountsQuery.isStale || projectsQuery.isStale || recentTransactionsQuery.isStale;
  const healthStatus = apiMode === 'demo'
    ? { status: 'ok', checkedAt: new Date().toISOString() }
    : healthQuery.isError
      ? { status: 'offline', checkedAt: new Date().toISOString() }
      : { status: healthQuery.data?.status || 'ok', checkedAt: healthQuery.data?.timestamp || new Date().toISOString() };

  const checkHealth = useCallback(async () => {
    await healthQuery.refetch();
  }, [healthQuery]);

  useEffect(() => {
    if (previousApiModeRef.current === apiMode) {
      return;
    }

    previousApiModeRef.current = apiMode;
    queryClient.clear();
  }, [apiMode, queryClient]);

  // Confirmation modal state (replaces window.confirm)
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: (() => Promise<void> | void) | null;
  }>({ open: false, title: '', message: '', onConfirm: null });
  const requestConfirm = (title: string, message: string, onConfirm: () => Promise<void> | void) => {
    setConfirmState({ open: true, title, message, onConfirm });
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'accounts', label: 'Accounts', icon: Wallet },
    { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
    { id: 'budgets', label: 'Budgets & Reports', icon: PieChart },
    { id: 'projection', label: 'Cash Flow', icon: TrendingUp },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'insights', label: 'AI Insights', icon: Sparkles }
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewView
            api={api}
            accounts={accounts}
            projects={projects}
            transactions={recentTransactions}
            onNavigate={setActiveTab}
            addToast={addToast}
          />
        );
      case 'accounts':
        return (
          <AccountsView
            api={api}
            accounts={accounts}
            addToast={addToast}
            requestConfirm={requestConfirm}
          />
        );
      case 'transactions':
        return (
          <TransactionsView
            api={api}
            accounts={accounts}
            projects={projects}
            addToast={addToast}
            requestConfirm={requestConfirm}
          />
        );
      case 'budgets':
        return (
          <BudgetsView
            api={api}
            addToast={addToast}
          />
        );
      case 'projection':
        return (
          <ProjectionView
            api={api}
            accounts={accounts}
            addToast={addToast}
            requestConfirm={requestConfirm}
          />
        );
      case 'projects':
        return (
          <ProjectsView
            api={api}
            projects={projects}
            addToast={addToast}
            requestConfirm={requestConfirm}
          />
        );
      case 'insights':
        return (
          <InsightsView
            api={api}
            transactions={recentTransactions}
            addToast={addToast}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col lg:flex-row font-sans antialiased">
      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-zinc-900/95 border-b border-zinc-800 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-950/50">
            <Landmark className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold tracking-tight text-zinc-100">Personal Ledger</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="p-2 rounded-xl bg-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${mobileMenuOpen ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden'
          } lg:sticky lg:top-0 lg:h-screen lg:flex flex-col w-64 shrink-0 bg-zinc-900/95 border-r border-zinc-800`}
      >
        <div className="p-5 flex items-center gap-3 border-b border-zinc-800/80">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-950/50">
            <Landmark className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-semibold text-sm tracking-tight text-zinc-100">Personal Ledger</div>
            <div className="text-[11px] text-zinc-500">Finance &amp; Cash Flow</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${active
                  ? 'bg-indigo-600/15 text-indigo-300 border border-indigo-500/30'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70 border border-transparent'
                  }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-indigo-400' : 'text-zinc-500'}`} />
                <span>{item.label}</span>
                {item.id === 'insights' && (
                  <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-md bg-violet-500/20 text-violet-300 font-semibold">
                    AI
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Demo / Live API Toggle & Health Indicator */}
        <div className="p-4 border-t border-zinc-800/80 space-y-3 bg-zinc-950/40">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400 flex items-center gap-1.5">
              {apiMode === 'demo' ? <Database className="w-3.5 h-3.5 text-indigo-400" /> : <Server className="w-3.5 h-3.5 text-emerald-400" />}
              Data Source
            </span>
            <button
              onClick={() => {
                const next = apiMode === 'demo' ? 'live' : 'demo';
                setApiMode(next);
                addToast(
                  next === 'live'
                    ? `Switched to Live API (${API_BASE_URL})`
                    : 'Switched to interactive Demo Mode',
                  'info'
                );
              }}
              className="text-[11px] font-medium px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition-colors cursor-pointer"
            >
              {apiMode === 'demo' ? 'Demo Mode' : 'Live API'}
            </button>
          </div>

          <div className="flex items-center justify-between text-[11px] text-zinc-500">
            <span className="flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${healthStatus.status === 'ok' ? 'bg-emerald-400' : 'bg-rose-500'
                  }`}
              />
              {apiMode === 'demo'
                ? 'Local Seed Active'
                : healthStatus.status === 'ok'
                  ? 'localhost:3000 OK'
                  : 'API Offline'}
            </span>
            <button
              onClick={checkHealth}
              className="hover:text-zinc-300 transition-colors cursor-pointer"
              title="Check /health"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
          </div>
          <div className="text-[11px] text-zinc-500">
            {coreIsFetching && !loadingCore ? 'Refreshing server data…' : coreIsStale ? 'Showing stale data' : 'Server data is fresh'}
          </div>
        </div>
      </aside>

      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
        {loadingCore && accounts.length === 0 ? (
          <div className="flex items-center justify-center py-24 text-zinc-400 gap-3">
            <RefreshCw className="w-5 h-5 animate-spin text-indigo-400" />
            <span className="text-sm">Loading Personal Ledger...</span>
          </div>
        ) : hasCoreError && accounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-zinc-400 gap-4">
            <span className="text-sm text-rose-300">Could not load server data.</span>
            <Button
              onClick={() => {
                accountsQuery.refetch();
                projectsQuery.refetch();
                recentTransactionsQuery.refetch();
              }}
            >
              Retry
            </Button>
          </div>
        ) : (
          renderContent()
        )}
      </main>

      {/* Global Confirmation Modal */}
      <Modal
        isOpen={confirmState.open}
        onClose={() => setConfirmState({ open: false, title: '', message: '', onConfirm: null })}
        title={confirmState.title}
        subtitle=""
        maxWidth="max-w-md"
      >
        <p className="text-sm text-zinc-300 leading-relaxed">{confirmState.message}</p>
        <div className="flex justify-end gap-2 mt-6">
          <Button
            variant="secondary"
            onClick={() => setConfirmState({ open: false, title: '', message: '', onConfirm: null })}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              const fn = confirmState.onConfirm;
              setConfirmState({ open: false, title: '', message: '', onConfirm: null });
              if (fn) await fn();
            }}
          >
            Confirm Delete
          </Button>
        </div>
      </Modal>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}


