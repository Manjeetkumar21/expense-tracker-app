import { useMemo } from 'react';
import { useAppStore } from '@/store/useAppStore';
import {
  ExpenseFilterMode,
  filterExpenses,
  groupExpensesByDate,
} from '@/utils/budgetCalculations';

interface UseFilteredExpensesParams {
  mode: ExpenseFilterMode;
  searchQuery: string;
  customStartDate?: string | null;
  customEndDate?: string | null;
}

export function useFilteredExpenses({
  mode,
  searchQuery,
  customStartDate,
  customEndDate,
}: UseFilteredExpensesParams) {
  const expenses = useAppStore((state) => state.expenses);

  return useMemo(() => {
    const filteredExpenses = filterExpenses(expenses, {
      mode,
      searchQuery,
      customStartDate,
      customEndDate,
    });

    const groupedExpenses = groupExpensesByDate(filteredExpenses);
    const totalFilteredAmount = filteredExpenses.reduce(
      (sum, item) => sum + Number(item.amount),
      0
    );

    return {
      filteredExpenses,
      groupedExpenses,
      totalFilteredAmount,
      totalCount: expenses.length,
    };
  }, [expenses, mode, searchQuery, customStartDate, customEndDate]);
}
