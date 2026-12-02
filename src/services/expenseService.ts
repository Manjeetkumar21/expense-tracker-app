import { supabase } from '@/lib/supabase';
import {
  CreateExpenseInput,
  ExpenseCategory,
  ExpenseRow,
  UpdateExpenseInput,
} from '@/types/database';

const EXPENSE_COLUMNS =
  'id, user_id, amount, description, category, expense_date, created_at, counts_toward_budget';

function normalizeExpenseRow(row: Record<string, unknown>): ExpenseRow {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    amount: Number(row.amount),
    description: String(row.description),
    category: row.category as ExpenseCategory,
    expense_date: String(row.expense_date),
    created_at: String(row.created_at),
    // Rows saved before the column existed are counted, matching the migration default.
    counts_toward_budget: row.counts_toward_budget !== false,
  };
}

export async function fetchUserExpenses(userId: string): Promise<ExpenseRow[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select(EXPENSE_COLUMNS)
    .eq('user_id', userId)
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to load expenses.');
  }

  return (data ?? []).map(normalizeExpenseRow);
}

export async function createExpense(
  userId: string,
  input: CreateExpenseInput
): Promise<ExpenseRow> {
  const { data, error } = await supabase
    .from('expenses')
    .insert({
      user_id: userId,
      amount: input.amount,
      description: input.description.trim(),
      category: input.category,
      expense_date: input.expense_date,
      counts_toward_budget: input.counts_toward_budget,
    })
    .select(EXPENSE_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to create expense.');
  }

  return normalizeExpenseRow(data);
}

export async function updateExpense(
  userId: string,
  expenseId: string,
  input: UpdateExpenseInput
): Promise<ExpenseRow> {
  const { data, error } = await supabase
    .from('expenses')
    .update({
      amount: input.amount,
      description: input.description.trim(),
      category: input.category,
      expense_date: input.expense_date,
      counts_toward_budget: input.counts_toward_budget,
    })
    .eq('id', expenseId)
    .eq('user_id', userId)
    .select(EXPENSE_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to update expense.');
  }

  return normalizeExpenseRow(data);
}

export async function deleteExpense(userId: string, expenseId: string): Promise<void> {
  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', expenseId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message || 'Failed to delete expense.');
  }
}
