import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LedgerApi } from './types';

type TxFilters = {
  accountId?: string;
  type?: string;
  category?: string;
  projectId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
};

type ScheduledItemsFilters = {
  accountId?: string;
  includeInactive?: boolean;
};

export const ledgerKeys = {
  health: ['health'] as const,
  accounts: {
    all: ['accounts', 'list'] as const,
    balances: ['accounts', 'balances'] as const,
    balanceAt: (id: string, atIso: string) => ['accounts', 'balances', id, atIso] as const
  },
  transactions: {
    lists: ['transactions', 'lists'] as const,
    list: (filters: TxFilters) => ['transactions', 'lists', filters] as const
  },
  budgets: {
    lists: ['budgets', 'lists'] as const,
    list: (month: string) => ['budgets', 'lists', month] as const,
    reports: ['budgets', 'reports'] as const,
    monthlyCategories: (month: string) => ['budgets', 'reports', month] as const,
    scheduledItems: (filters: ScheduledItemsFilters) => ['budgets', 'scheduled-items', filters] as const,
    projections: ['budgets', 'projections'] as const,
    projection: (accountId: string, days: number) => ['budgets', 'projections', accountId, days] as const
  },
  projects: {
    all: ['projects', 'list'] as const,
    transactions: (projectId: string) => ['projects', projectId, 'transactions'] as const
  }
};

export function useHealthQuery(api: LedgerApi) {
  return useQuery({
    queryKey: ledgerKeys.health,
    queryFn: () => api.getHealth()
  });
}

export function useAccountsQuery(api: LedgerApi) {
  return useQuery({
    queryKey: ledgerKeys.accounts.all,
    queryFn: async () => {
      const res = await api.listAccounts();
      return res?.data ?? [];
    }
  });
}

export function useAccountBalanceAtQuery(api: LedgerApi, id: string, atIso: string, enabled: boolean) {
  return useQuery({
    queryKey: ledgerKeys.accounts.balanceAt(id, atIso),
    queryFn: async () => {
      const res = await api.getAccountBalance(id, atIso);
      return res?.data;
    },
    enabled
  });
}

export function useProjectsQuery(api: LedgerApi) {
  return useQuery({
    queryKey: ledgerKeys.projects.all,
    queryFn: async () => {
      const res = await api.listProjects();
      return res?.data ?? [];
    }
  });
}

export function useTransactionsQuery(api: LedgerApi, filters: TxFilters) {
  return useQuery({
    queryKey: ledgerKeys.transactions.list(filters),
    queryFn: async () => api.listTransactions(filters)
  });
}

export function useRecentTransactionsQuery(api: LedgerApi, limit = 100) {
  return useTransactionsQuery(api, { page: 1, limit });
}

export function useBudgetsQuery(api: LedgerApi, month: string) {
  return useQuery({
    queryKey: ledgerKeys.budgets.list(month),
    queryFn: async () => {
      const res = await api.listBudgets(month);
      return res?.data ?? [];
    }
  });
}

export function useMonthlyCategoriesQuery(api: LedgerApi, month: string) {
  return useQuery({
    queryKey: ledgerKeys.budgets.monthlyCategories(month),
    queryFn: () => api.getMonthlyCategories(month)
  });
}

export function useScheduledItemsQuery(api: LedgerApi, filters: ScheduledItemsFilters) {
  return useQuery({
    queryKey: ledgerKeys.budgets.scheduledItems(filters),
    queryFn: async () => {
      const res = await api.listScheduledItems(filters);
      return res?.data ?? [];
    }
  });
}

export function useProjectionQuery(api: LedgerApi, accountId: string, days: number) {
  return useQuery({
    queryKey: ledgerKeys.budgets.projection(accountId, days),
    queryFn: () => api.projectBalance(accountId, days)
  });
}

export function useProjectTransactionsQuery(api: LedgerApi, projectId: string | null) {
  return useQuery({
    queryKey: ledgerKeys.projects.transactions(projectId || ''),
    queryFn: async () => {
      const res = await api.listTransactions({ projectId, limit: 100 });
      return res?.data ?? [];
    },
    enabled: Boolean(projectId)
  });
}

function useWriteInvalidation() {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ledgerKeys.accounts.all }),
      queryClient.invalidateQueries({ queryKey: ledgerKeys.projects.all }),
      queryClient.invalidateQueries({ queryKey: ledgerKeys.transactions.lists }),
      queryClient.invalidateQueries({ queryKey: ledgerKeys.budgets.reports }),
      queryClient.invalidateQueries({ queryKey: ledgerKeys.budgets.projections })
    ]);
  };
}

export function useCreateAccountMutation(api: LedgerApi) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => api.createAccount(payload),
    onSuccess: async (created) => {
      queryClient.setQueryData(ledgerKeys.accounts.all, (prev: any[] | undefined) => {
        if (!prev) return prev;
        return [created.data, ...prev];
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ledgerKeys.accounts.all }),
        queryClient.invalidateQueries({ queryKey: ledgerKeys.budgets.projections })
      ]);
    }
  });
}

export function useUpdateAccountMutation(api: LedgerApi) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => api.updateAccount(id, payload),
    onSuccess: async (updated) => {
      queryClient.setQueryData(ledgerKeys.accounts.all, (prev: any[] | undefined) =>
        prev?.map((acc) => (acc._id === updated.data._id ? { ...acc, ...updated.data } : acc))
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ledgerKeys.accounts.balances }),
        queryClient.invalidateQueries({ queryKey: ledgerKeys.accounts.all }),
        queryClient.invalidateQueries({ queryKey: ledgerKeys.budgets.projections })
      ]);
    }
  });
}

export function useDeleteAccountMutation(api: LedgerApi) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteAccount(id),
    onSuccess: async (_, id) => {
      queryClient.setQueryData(ledgerKeys.accounts.all, (prev: any[] | undefined) =>
        prev?.filter((acc) => acc._id !== id)
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ledgerKeys.accounts.all }),
        queryClient.invalidateQueries({ queryKey: ledgerKeys.accounts.balances }),
        queryClient.invalidateQueries({ queryKey: ledgerKeys.budgets.projections })
      ]);
    }
  });
}

export function useCreateTransactionMutation(api: LedgerApi) {
  const invalidateWrites = useWriteInvalidation();
  return useMutation({
    mutationFn: (payload: any) => api.createTransaction(payload),
    onSuccess: invalidateWrites
  });
}

export function useUpdateTransactionMutation(api: LedgerApi) {
  const invalidateWrites = useWriteInvalidation();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => api.updateTransaction(id, payload),
    onSuccess: invalidateWrites
  });
}

export function useToggleReconciledMutation(api: LedgerApi) {
  const queryClient = useQueryClient();
  const invalidateWrites = useWriteInvalidation();

  return useMutation({
    mutationFn: ({ id, isReconciled }: { id: string; isReconciled: boolean }) =>
      api.updateTransaction(id, { isReconciled }),
    onMutate: async ({ id, isReconciled }) => {
      await queryClient.cancelQueries({ queryKey: ledgerKeys.transactions.lists });
      const previous = queryClient.getQueriesData({ queryKey: ledgerKeys.transactions.lists });
      queryClient.setQueriesData({ queryKey: ledgerKeys.transactions.lists }, (current: any) => {
        if (!current?.data) return current;
        return {
          ...current,
          data: current.data.map((tx: any) => (tx._id === id ? { ...tx, isReconciled } : tx))
        };
      });
      return { previous };
    },
    onError: (_error, _variables, context) => {
      context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: async () => {
      await invalidateWrites();
    }
  });
}

export function useDeleteTransactionMutation(api: LedgerApi) {
  const invalidateWrites = useWriteInvalidation();
  return useMutation({
    mutationFn: (id: string) => api.deleteTransaction(id),
    onSuccess: invalidateWrites
  });
}

export function useCreateBudgetMutation(api: LedgerApi) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => api.createBudget(payload),
    onSuccess: async (_result, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ledgerKeys.budgets.list(variables.month) }),
        queryClient.invalidateQueries({ queryKey: ledgerKeys.budgets.monthlyCategories(variables.month) })
      ]);
    }
  });
}

export function useCreateScheduledItemMutation(api: LedgerApi) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => api.createScheduledItem(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['budgets', 'scheduled-items'] }),
        queryClient.invalidateQueries({ queryKey: ledgerKeys.budgets.projections })
      ]);
    }
  });
}

export function useUpdateScheduledItemMutation(api: LedgerApi) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => api.updateScheduledItem(id, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['budgets', 'scheduled-items'] }),
        queryClient.invalidateQueries({ queryKey: ledgerKeys.budgets.projections })
      ]);
    }
  });
}

export function useDeleteScheduledItemMutation(api: LedgerApi) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteScheduledItem(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['budgets', 'scheduled-items'] }),
        queryClient.invalidateQueries({ queryKey: ledgerKeys.budgets.projections })
      ]);
    }
  });
}

export function useCreateProjectMutation(api: LedgerApi) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => api.createProject(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ledgerKeys.projects.all });
    }
  });
}

export function useUpdateProjectMutation(api: LedgerApi) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => api.updateProject(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ledgerKeys.projects.all });
    }
  });
}

export function useDeleteProjectMutation(api: LedgerApi) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteProject(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ledgerKeys.projects.all });
    }
  });
}

export function useGenerateInsightsReportMutation(api: LedgerApi) {
  return useMutation({
    mutationFn: () => api.generateInsightsReport()
  });
}
