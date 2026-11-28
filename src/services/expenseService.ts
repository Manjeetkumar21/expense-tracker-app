import { supabase } from '@/lib/supabase';
import {
  CreateExpenseInput,
  ExpenseCategory,
  ExpenseRow,
  UpdateExpenseInput,
} from '@/types/database';

function normalizeExpenseRow(row: Record<string, unknown>): ExpenseRow {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    amount: Number(row.amount),
    description: String(row.description),
    category: row.category as ExpenseCategory,
    expense_date: String(row.expense_date),
    created_at: String(row.created_at),
  };
}

export async function fetchUserExpenses(userId: string): Promise<ExpenseRow[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select('id, user_id, amount, description, category, expense_date, created_at')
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
    })
    .select('id, user_id, amount, description, category, expense_date, created_at')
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
    })
    .eq('id', expenseId)
    .eq('user_id', userId)
    .select('id, user_id, amount, description, category, expense_date, created_at')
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
