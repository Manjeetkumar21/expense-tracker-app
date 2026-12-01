import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import {
  BudgetRow,
  MonthlyBudgetRow,
  CreateExpenseInput,
  CreateLendInput,
  ExpenseRow,
  LendRow,
  UpdateExpenseInput,
  UpdateLendInput,
  UpsertBudgetInput,
} from '@/types/database';
import {
  fetchUserBudget,
  fetchUserMonthlyBudgets,
  upsertUserBudget,
  upsertUserMonthlyBudget,
} from '@/services/budgetService';
import {
  createExpense,
  deleteExpense,
  fetchUserExpenses,
  updateExpense,
} from '@/services/expenseService';
import { createLend, deleteLend, fetchUserLends, updateLend } from '@/services/lendService';
import { sortExpensesNewestFirst } from '@/utils/budgetCalculations';
import { sortLendsNewestFirst } from '@/utils/lendCalculations';
import { getLocalMonthPrefix } from '@/utils/date';

interface AppState {
  session: Session | null;
  authInitialized: boolean;
  budget: BudgetRow | null;
  monthlyBudgets: MonthlyBudgetRow[];
  expenses: ExpenseRow[];
  lends: LendRow[];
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
  addLend: (input: CreateLendInput) => Promise<LendRow>;
  editLend: (lendId: string, input: UpdateLendInput) => Promise<LendRow>;
  removeLend: (lendId: string) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  session: null,
  authInitialized: false,
  budget: null,
  monthlyBudgets: [],
  expenses: [],
  lends: [],
  isLoadingData: false,
  isRefreshing: false,
  dataError: null,

  setSession: (session) => set({ session }),

  setAuthInitialized: (authInitialized) => set({ authInitialized }),

  clearUserData: () =>
    set({
      budget: null,
      monthlyBudgets: [],
      expenses: [],
      lends: [],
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
      const [budget, monthlyBudgets, expenses, lends] = await Promise.all([
        fetchUserBudget(userId),
        fetchUserMonthlyBudgets(userId),
        fetchUserExpenses(userId),
        fetchUserLends(userId),
      ]);

      set({
        budget,
        monthlyBudgets,
        expenses: sortExpensesNewestFirst(expenses),
        lends: sortLendsNewestFirst(lends),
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

    const currentMonth = getLocalMonthPrefix();
    const [updated, monthly] = await Promise.all([
      upsertUserBudget(userId, { daily_limit: input.daily_limit, monthly_limit: input.monthly_limit }),
      upsertUserMonthlyBudget(userId, currentMonth, input.monthly_limit),
    ]);

    set((state) => ({
      budget: updated,
      monthlyBudgets: [
        ...state.monthlyBudgets.filter((row) => row.month !== currentMonth),
        monthly,
      ].sort((a, b) => a.month.localeCompare(b.month)),
      dataError: null,
    }));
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

  addLend: async (input) => {
    const userId = get().session?.user?.id;
    if (!userId) {
      throw new Error('You must be signed in to record a lend.');
    }

    const created = await createLend(userId, input);
    set((state) => ({
      lends: sortLendsNewestFirst([created, ...state.lends]),
      dataError: null,
    }));
    return created;
  },

  editLend: async (lendId, input) => {
    const userId = get().session?.user?.id;
    if (!userId) {
      throw new Error('You must be signed in to edit a lend.');
    }

    const updated = await updateLend(userId, lendId, input);
    set((state) => ({
      lends: sortLendsNewestFirst(
        state.lends.map((item) => (item.id === lendId ? updated : item))
      ),
      dataError: null,
    }));
    return updated;
  },

  removeLend: async (lendId) => {
    const userId = get().session?.user?.id;
    if (!userId) {
      throw new Error('You must be signed in to delete a lend.');
    }

    await deleteLend(userId, lendId);
    set((state) => ({
      lends: state.lends.filter((item) => item.id !== lendId),
      dataError: null,
    }));
  },
}));