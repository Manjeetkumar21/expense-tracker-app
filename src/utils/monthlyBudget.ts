import { addMonths, format } from 'date-fns';
import type { ExpenseRow, MonthlyBudgetRow } from '../types/database';
import { getLocalMonthPrefix, parseLocalDate } from './date';

export interface MonthSavings {
  month: string; // YYYY-MM
  limit: number; // 0 = no limit set for this month
  spent: number;
  /** limit - spent. Negative means the month went over budget. */
  saved: number;
  isCurrent: boolean;
}

/**
 * The limit that applies to `month` (YYYY-MM): the newest budget row on or before it.
 * A row is a limit set in that month; it carries forward until the next change.
 */
export function getEffectiveMonthlyLimit(
  budgets: MonthlyBudgetRow[],
  month: string
): number {
  let limit = 0;
  for (const row of budgets) {
    if (row.month <= month) {
      limit = Number(row.monthly_limit) || 0;
    } else {
      break;
    }
  }
  return limit;
}

/** Monthly savings for every month from the first recorded month up to the current one, newest first. */
export function getMonthlySavingsHistory(
  expenses: ExpenseRow[],
  budgets: MonthlyBudgetRow[],
  referenceDate: Date = new Date()
): MonthSavings[] {
  const currentMonth = getLocalMonthPrefix(referenceDate);

  const spentByMonth = new Map<string, number>();
  let earliest = currentMonth;
  for (const expense of expenses) {
    const month = expense.expense_date.slice(0, 7);
    spentByMonth.set(month, (spentByMonth.get(month) ?? 0) + Number(expense.amount));
    if (month < earliest) earliest = month;
  }
  for (const row of budgets) {
    if (row.month < earliest) earliest = row.month;
  }

  const months: MonthSavings[] = [];
  let cursor = parseLocalDate(`${earliest}-01`);
  const end = parseLocalDate(`${currentMonth}-01`);

  while (cursor <= end) {
    const month = format(cursor, 'yyyy-MM');
    const limit = getEffectiveMonthlyLimit(budgets, month);
    const spent = spentByMonth.get(month) ?? 0;
    months.push({
      month,
      limit,
      spent,
      saved: limit > 0 ? limit - spent : 0,
      isCurrent: month === currentMonth,
    });
    cursor = addMonths(cursor, 1);
  }

  return months.reverse();
}
