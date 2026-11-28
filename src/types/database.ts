export const EXPENSE_CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Entertainment',
  'Bills',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface BudgetRow {
  id: string;
  user_id: string;
  daily_limit: number;
  monthly_limit: number;
  updated_at: string;
}

export interface ExpenseRow {
  id: string;
  user_id: string;
  amount: number;
  description: string;
  category: ExpenseCategory;
  expense_date: string; // YYYY-MM-DD local calendar date
  created_at: string;
}

export interface UpsertBudgetInput {
  daily_limit: number;
  monthly_limit: number;
}

export interface CreateExpenseInput {
  amount: number;
  description: string;
  category: ExpenseCategory;
  expense_date: string; // YYYY-MM-DD
}

export interface UpdateExpenseInput {
  amount: number;
  description: string;
  category: ExpenseCategory;
  expense_date: string; // YYYY-MM-DD
}
