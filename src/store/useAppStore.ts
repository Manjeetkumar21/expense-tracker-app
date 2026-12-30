import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import {
  BudgetRow,
  MonthlyBudgetRow,
  CreateExpenseInput,
  CreateLendInput,
  ExpenseRow,
  ExpenseIndexRow,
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
  expenseIndex: ExpenseIndexRow[];
  // Full details for Home and pages already requested by Expenses.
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
  expenseIndex: [],
  expenses: [],
  lends: [],
  isLoadingData: false,
  isRefreshing: false,
  dataError: null,

  setSession: (session) => {
    if (get().session?.user.id !== session?.user.id) get().clearUserData();
    set({ session });
  },

  setAuthInitialized: (authInitialized) => set({ authInitialized }),

  clearUserData: () =>
    set({
      budget: null,
      monthlyBudgets: [],
      expenseIndex: [],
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

    if (get().isLoadingData && !options.silent) return;
    const initialIndex = get().expenseIndex;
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

      if (get().session?.user.id !== userId) return;
      if (get().expenseIndex !== initialIndex) {
        // A write finished while the initial history was in flight.
        await get().loadUserData({ silent: true });
        return;
      }
      set({
        budget,
        monthlyBudgets,
        expenseIndex: expenses.index,
        expenses: sortExpensesNewestFirst(expenses.rows),
        lends: sortLendsNewestFirst(lends),
        dataError: null,
      });
    } catch (error) {
      if (get().session?.user.id !== userId) return;
      const message =
        error instanceof Error ? error.message : 'Unable to sync your financial data.';
      set({ dataError: message });
    } finally {
      if (get().session?.user.id === userId) set({ isLoadingData: false, isRefreshing: false });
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
      expenseIndex: sortExpensesNewestFirst([created, ...state.expenseIndex]),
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
      expenseIndex: sortExpensesNewestFirst(
        state.expenseIndex.map((row) => row.id === expenseId ? updated : row)
      ),
      expenses: sortExpensesNewestFirst([updated, ...state.expenses.filter(row => row.id !== expenseId)]),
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
      expenseIndex: state.expenseIndex.filter((row) => row.id !== expenseId),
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
