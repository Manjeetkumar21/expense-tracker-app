import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useAppStore } from '@/store/useAppStore';
import {
  calculateBudgetSummary,
  calculateDailySpent,
  calculateMonthlySpent,
  getMonthOverMonthChangePercent,
  getWeeklySpendingForMonth,
  isCountedInBudget,
  sortExpensesNewestFirst,
} from '@/utils/budgetCalculations';
import {
  formatFullDisplayDate,
  getLocalDateString,
  getLocalMonthPrefix,
  getTimeGreeting,
} from '@/utils/date';
import { getEffectiveMonthlyLimit } from '@/utils/monthlyBudget';

export function useBudgetMetrics() {
  const budget = useAppStore((state) => state.budget);
  const expenses = useAppStore((state) => state.expenses);
  const monthlyBudgets = useAppStore((state) => state.monthlyBudgets);
  const [referenceDate, setReferenceDate] = useState<Date>(() => new Date());

  // Refresh local calendar reference when app returns to foreground or date rolls over
  useEffect(() => {
    const syncDateIfChanged = () => {
      const now = new Date();
      setReferenceDate((prev) =>
        getLocalDateString(prev) !== getLocalDateString(now) ||
        prev.getHours() !== now.getHours()
          ? now
          : prev
      );
    };

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncDateIfChanged();
      }
    });

    const intervalId = setInterval(syncDateIfChanged, 60 * 1000);

    return () => {
      subscription.remove();
      clearInterval(intervalId);
    };
  }, []);

  return useMemo(() => {
    const dailySpent = calculateDailySpent(expenses, referenceDate);
    const monthlySpent = calculateMonthlySpent(expenses, referenceDate);

    const dailyLimit = budget?.daily_limit ?? 0;
    // The monthly limit is per month: a month uses the newest limit set on or before it.
    const monthlyLimit = getEffectiveMonthlyLimit(monthlyBudgets, getLocalMonthPrefix(referenceDate));

    const dailySummary = calculateBudgetSummary(dailyLimit, dailySpent);
    const monthlySummary = calculateBudgetSummary(monthlyLimit, monthlySpent);

    // Home only shows expenses that count toward the budget; excluded ones stay in the Expenses tab.
    const recentExpenses = sortExpensesNewestFirst(expenses).filter(isCountedInBudget).slice(0, 5);

    return {
      dailySummary,
      monthlySummary,
      dailySpent,
      monthlySpent,
      recentExpenses,
      weeklySpending: getWeeklySpendingForMonth(expenses, referenceDate),
      monthOverMonthPercent: getMonthOverMonthChangePercent(expenses, referenceDate),
      greeting: getTimeGreeting(referenceDate),
      todayDateLabel: formatFullDisplayDate(referenceDate),
      hasBudgetConfigured:
        Boolean(budget) && (dailyLimit > 0 || monthlyLimit > 0),
    };
  }, [budget, monthlyBudgets, expenses, referenceDate]);
}
