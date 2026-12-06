import type { Account, LedgerApi, Project, Transaction } from '../api/types';
import type { ToastType } from '../utils';

export interface ViewBaseProps {
  api: LedgerApi;
  addToast: (message: string, type?: ToastType) => void;
}

export interface ConfirmRequest {
  (title: string, message: string, onConfirm: () => Promise<void> | void): void;
}

export interface OverviewViewProps extends ViewBaseProps {
  accounts: Account[];
  projects: Project[];
  transactions: Transaction[];
  onNavigate: (tab: string) => void;
}

export interface AccountsViewProps extends ViewBaseProps {
  accounts: Account[];
  onRefresh: () => Promise<void>;
  requestConfirm: ConfirmRequest;
}

export interface TransactionsViewProps extends ViewBaseProps {
  accounts: Account[];
  projects: Project[];
  onRefreshCore: () => Promise<void>;
  requestConfirm: ConfirmRequest;
  demoTick: number;
}

export interface BudgetsViewProps extends ViewBaseProps {
  demoTick: number;
}

export interface ProjectionViewProps extends ViewBaseProps {
  accounts: Account[];
  projects: Project[];
  requestConfirm: ConfirmRequest;
  demoTick: number;
}

export interface ProjectsViewProps extends ViewBaseProps {
  projects: Project[];
  accounts: Account[];
  onRefresh: () => Promise<void>;
  requestConfirm: ConfirmRequest;
}

export interface InsightsViewProps extends ViewBaseProps {
  transactions: Transaction[];
}
