import { getDaysInMonth } from 'date-fns';
import type { ExpenseIndexRow, ExpenseRow } from '../types/database';
import { getLocalDateString, getLocalMonthPrefix } from './date';

export type BudgetStatus = 'normal' | 'warning' | 'exceeded' | 'unconfigured';

export interface BudgetSummary {
  limit: number;
  spent: number;
  remaining: number;
  overage: number;
  percentage: number;
  progressRatio: number;
  isExceeded: boolean;
  isConfigured: boolean;
  status: BudgetStatus;
}

export interface ExpenseGroup {
  date: string;
  total: number;
  expenses: ExpenseRow[];
}

const WARNING_THRESHOLD_PERCENT = 80;

export function calculateBudgetSummary(limit: number, spent: number): BudgetSummary {
  const safeLimit = Number.isFinite(limit) && limit > 0 ? limit : 0;
  const safeSpent = Number.isFinite(spent) && spent > 0 ? spent : 0;

  if (safeLimit <= 0) {
    return {
      limit: 0,
      spent: safeSpent,
      remaining: 0,
      overage: safeSpent,
      percentage: safeSpent > 0 ? 100 : 0,
      progressRatio: safeSpent > 0 ? 1 : 0,
      isExceeded: safeSpent > 0,
      isConfigured: false,
      status: safeSpent > 0 ? 'exceeded' : 'unconfigured',
    };
  }

  const rawRemaining = safeLimit - safeSpent;
  const isExceeded = rawRemaining < 0;
  const remaining = Math.max(rawRemaining, 0);
  const overage = Math.max(-rawRemaining, 0);
  const percentage = (safeSpent / safeLimit) * 100;
  const progressRatio = Math.min(Math.max(safeSpent / safeLimit, 0), 1);

  let status: BudgetStatus = 'normal';
  if (isExceeded) {
    status = 'exceeded';
  } else if (percentage >= WARNING_THRESHOLD_PERCENT) {
    status = 'warning';
  }

  return {
    limit: safeLimit,
    spent: safeSpent,
    remaining,
    overage,
    percentage,
    progressRatio,
    isExceeded,
    isConfigured: true,
    status,
  };
}

export interface SpendOptions {
  /** Include expenses marked as not counting toward budget (e.g. full records in Profile). */
  includeExcluded?: boolean;
}

/** Expenses that count toward home budgets, weekly trends and savings by default. */
export function isCountedInBudget(expense: ExpenseIndexRow): boolean {
  return expense.counts_toward_budget !== false;
}

function filterSpendable(expenses: ExpenseIndexRow[], options: SpendOptions): ExpenseIndexRow[] {
  return options.includeExcluded ? expenses : expenses.filter(isCountedInBudget);
}

export function calculateDailySpent(
  expenses: ExpenseIndexRow[],
  referenceDate: Date = new Date(),
  options: SpendOptions = {}
): number {
  const todayStr = getLocalDateString(referenceDate);
  return filterSpendable(expenses, options).reduce((sum, expense) => {
    if (expense.expense_date === todayStr) {
      return sum + Number(expense.amount);
    }
    return sum;
  }, 0);
}

export function calculateMonthlySpent(
  expenses: ExpenseIndexRow[],
  referenceDate: Date = new Date(),
  options: SpendOptions = {}
): number {
  const monthPrefix = getLocalMonthPrefix(referenceDate);
  return filterSpendable(expenses, options).reduce((sum, expense) => {
    if (expense.expense_date.startsWith(monthPrefix)) {
      return sum + Number(expense.amount);
    }
    return sum;
  }, 0);
}

export function sortExpensesNewestFirst<T extends ExpenseIndexRow>(expenses: T[]): T[] {
  return [...expenses].sort((a, b) => {
    if (a.expense_date !== b.expense_date) {
      return b.expense_date.localeCompare(a.expense_date);
    }
    return b.created_at.localeCompare(a.created_at);
  });
}

export function groupExpensesByDate(expenses: ExpenseRow[]): ExpenseGroup[] {
  const sorted = sortExpensesNewestFirst(expenses);
  const map = new Map<string, ExpenseGroup>();

  for (const expense of sorted) {
    const existing = map.get(expense.expense_date);
    if (existing) {
      existing.expenses.push(expense);
      existing.total += Number(expense.amount);
    } else {
      map.set(expense.expense_date, {
        date: expense.expense_date,
        total: Number(expense.amount),
        expenses: [expense],
      });
    }
  }

  return Array.from(map.values());
}

export type ExpenseFilterMode = 'all' | 'today' | 'month' | 'custom';

export interface ExpenseFilterOptions {
  mode: ExpenseFilterMode;
  searchQuery: string;
  customStartDate?: string | null;
  customEndDate?: string | null;
  referenceDate?: Date;
}

export function getWeeklySpendingForMonth(
  expenses: ExpenseIndexRow[],
  referenceDate: Date = new Date()
): number[] {
  const monthPrefix = getLocalMonthPrefix(referenceDate);
  const buckets = Array<number>(Math.ceil(getDaysInMonth(referenceDate) / 7)).fill(0);

  for (const expense of expenses) {
    if (!isCountedInBudget(expense)) continue;
    if (!expense.expense_date.startsWith(monthPrefix)) continue;
    const day = Number.parseInt(expense.expense_date.split('-')[2] ?? '1', 10);
    const weekIndex = Math.floor((day - 1) / 7);
    buckets[weekIndex] += Number(expense.amount);
  }

  return buckets;
}

/** Month-over-month spend change in percent; null if no meaningful baseline. */
export function getMonthOverMonthChangePercent(
  expenses: ExpenseIndexRow[],
  referenceDate: Date = new Date()
): number | null {
  const current = calculateMonthlySpent(expenses, referenceDate);
  const previousDate = new Date(referenceDate);
  previousDate.setMonth(previousDate.getMonth() - 1);
  const previous = calculateMonthlySpent(expenses, previousDate);

  if (previous <= 0) {
    return current > 0 ? null : 0;
  }

  return ((current - previous) / previous) * 100;
}

export function filterExpenses(
  expenses: ExpenseRow[],
  options: ExpenseFilterOptions
): ExpenseRow[] {
  const {
    mode,
    searchQuery,
    customStartDate,
    customEndDate,
    referenceDate = new Date(),
  } = options;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const todayStr = getLocalDateString(referenceDate);
  const monthPrefix = getLocalMonthPrefix(referenceDate);

  return expenses.filter((expense) => {
    if (normalizedQuery.length > 0) {
      const matchesDesc = expense.description.toLowerCase().includes(normalizedQuery);
      const matchesCategory = expense.category.toLowerCase().includes(normalizedQuery);
      if (!matchesDesc && !matchesCategory) {
        return false;
      }
    }

    if (mode === 'today') {
      return expense.expense_date === todayStr;
    }

    if (mode === 'month') {
      return expense.expense_date.startsWith(monthPrefix);
    }

    if (mode === 'custom') {
      if (customStartDate && expense.expense_date < customStartDate) {
        return false;
      }
      if (customEndDate && expense.expense_date > customEndDate) {
        return false;
      }
    }

    return true;
  });
}
