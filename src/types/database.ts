export const EXPENSE_CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Entertainment',
  'Bills',
  'Home',
  'Rent',
  'Petrol',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

/** Only Home expenses can opt out of the home budgets. */
export const BUDGET_TOGGLE_CATEGORY: ExpenseCategory = 'Home';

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
  /** false = recorded for history but left out of the home budgets and savings. */
  counts_toward_budget: boolean;
}

export type ExpenseIndexRow = Pick<ExpenseRow,
  'id' | 'expense_date' | 'created_at' | 'amount' | 'counts_toward_budget'
>;

export interface MonthlyBudgetRow {
  user_id: string;
  month: string; // YYYY-MM, the limit applies from this month until a newer row exists
  monthly_limit: number;
  updated_at: string;
}

export interface UpsertBudgetInput {
  daily_limit: number;
  monthly_limit: number; // saved as the limit for the current month
}

export interface CreateExpenseInput {
  amount: number;
  description: string;
  category: ExpenseCategory;
  expense_date: string; // YYYY-MM-DD
  counts_toward_budget: boolean;
}

export interface UpdateExpenseInput {
  amount: number;
  description: string;
  category: ExpenseCategory;
  expense_date: string; // YYYY-MM-DD
  counts_toward_budget: boolean;
}

export const LEND_PLATFORMS = [
  'GPay',
  'PhonePe',
  'Paytm',
  'Cash',
  'Bank Transfer',
] as const;

/** Sentinel option in the form; the typed free-text name is what gets saved. */
export const LEND_PLATFORM_OTHER = 'Other' as const;

export type LoanKind = 'lent' | 'borrowed' | 'received' | 'repaid';

export interface LendRow {
  kind: LoanKind;
  id: string;
  user_id: string;
  person_name: string;
  amount: number;
  platform: string;
  lend_date: string; // YYYY-MM-DD local calendar date
  created_at: string;
}

export interface CreateLendInput {
  kind: LoanKind;
  person_name: string;
  amount: number;
  platform: string;
  lend_date: string; // YYYY-MM-DD
}

export type UpdateLendInput = CreateLendInput;
