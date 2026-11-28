import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import {
  BudgetRow,
  CreateExpenseInput,
  ExpenseRow,
  UpdateExpenseInput,
  UpsertBudgetInput,
} from '@/types/database';
import { fetchUserBudget, upsertUserBudget } from '@/services/budgetService';
import {
  createExpense,
  deleteExpense,
  fetchUserExpenses,
  updateExpense,
} from '@/services/expenseService';
import { sortExpensesNewestFirst } from '@/utils/budgetCalculations';

interface AppState {
  session: Session | null;
  authInitialized: boolean;
  budget: BudgetRow | null;
  expenses: ExpenseRow[];
  isLoadingData: boolean;
  isRefreshing: boolean;
  dataError: string | null;

  setSession: (session: Session | null) => void;
  setAuthInitialized: (initialized: boolean) => void;
  clearUserData: () => void;
  loadUserData: (options?: { silent?: boolean; isRefresh?: boolean }) => Promise<void>;
  saveBudget: (input: UpsertBudgetInput) => Promise<BudgetRow>;
  addExpense: (input: CreateExpenseInput) => Promise<ExpenseRow>;
  editExpense: (expenseId: string, input: UpdateExpenseInput) => Promise<ExpenseRow>;
  removeExpense: (expenseId: string) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  session: null,
  authInitialized: false,
  budget: null,
  expenses: [],
  isLoadingData: false,
  isRefreshing: false,
  dataError: null,

  setSession: (session) => set({ session }),

  setAuthInitialized: (authInitialized) => set({ authInitialized }),

  clearUserData: () =>
    set({
      budget: null,
      expenses: [],
      isLoadingData: false,
      isRefreshing: false,
      dataError: null,
    }),

  loadUserData: async (options = {}) => {
    const userId = get().session?.user?.id;
    if (!userId) {
      return;
    }

    const { silent = false, isRefresh = false } = options;

    if (!silent) {
      set(isRefresh ? { isRefreshing: true, dataError: null } : { isLoadingData: true, dataError: null });
    }

    try {
      const [budget, expenses] = await Promise.all([
        fetchUserBudget(userId),
        fetchUserExpenses(userId),
      ]);

      set({
        budget,
        expenses: sortExpensesNewestFirst(expenses),
        dataError: null,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to sync your financial data.';
      set({ dataError: message });
    } finally {
      set({ isLoadingData: false, isRefreshing: false });
    }
  },

  saveBudget: async (input) => {
    const userId = get().session?.user?.id;
    if (!userId) {
      throw new Error('You must be signed in to update budget settings.');
    }

    const updated = await upsertUserBudget(userId, input);
    set({ budget: updated, dataError: null });
    return updated;
  },

  addExpense: async (input) => {
    const userId = get().session?.user?.id;
    if (!userId) {
      throw new Error('You must be signed in to record an expense.');
    }

    const created = await createExpense(userId, input);
    set((state) => ({
      expenses: sortExpensesNewestFirst([created, ...state.expenses]),
      dataError: null,
    }));
    return created;
  },

  editExpense: async (expenseId, input) => {
    const userId = get().session?.user?.id;
    if (!userId) {
      throw new Error('You must be signed in to edit an expense.');
    }

    const updated = await updateExpense(userId, expenseId, input);
    set((state) => ({
      expenses: sortExpensesNewestFirst(
        state.expenses.map((item) => (item.id === expenseId ? updated : item))
      ),
      dataError: null,
    }));
    return updated;
  },

  removeExpense: async (expenseId) => {
    const userId = get().session?.user?.id;
    if (!userId) {
      throw new Error('You must be signed in to delete an expense.');
    }

    await deleteExpense(userId, expenseId);
    set((state) => ({
      expenses: state.expenses.filter((item) => item.id !== expenseId),
      dataError: null,
    }));
  },
}));
