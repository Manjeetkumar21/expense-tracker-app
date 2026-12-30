import { EXPENSE_PAGE_SIZE } from '@/utils/expensePages';
import { supabase } from '@/lib/supabase';
import {
  CreateExpenseInput,
  ExpenseCategory,
  ExpenseIndexRow,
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

const INDEX_BATCH = 500;

// Keep accounting independent of which pages the user has visited.
async function fetchRemainingIndex(userId: string): Promise<ExpenseIndexRow[]> {
  const rows: ExpenseIndexRow[] = [];
  for (;;) {
    const { data, error } = await supabase.from('expenses')
      .select('id, expense_date, created_at, amount, counts_toward_budget')
      .eq('user_id', userId)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(EXPENSE_PAGE_SIZE + rows.length, EXPENSE_PAGE_SIZE + rows.length + INDEX_BATCH - 1);
    if (error) throw new Error(error.message);
    rows.push(...data);
    if (data.length < INDEX_BATCH) return rows;
  }
}

export async function fetchExpenseDetails(userId: string, ids: string[], signal?: AbortSignal) {
  if (!ids.length) return [];
  let query = supabase.from('expenses').select(EXPENSE_COLUMNS)
    .eq('user_id', userId).in('id', ids);
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query;
  if (error) throw new Error(error.message || 'Failed to load expenses.');
  return data.map(normalizeExpenseRow);
}

export async function fetchUserExpenses(userId: string) {
  const [first, rest] = await Promise.all([
    supabase.from('expenses').select(EXPENSE_COLUMNS).eq('user_id', userId)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(EXPENSE_PAGE_SIZE),
    fetchRemainingIndex(userId),
  ]);
  if (first.error) throw new Error(first.error.message);
  const rows = first.data.map(normalizeExpenseRow);
  const index = [...rows, ...rest];
  // Home needs five budget entries even when recent expenses are excluded.
  const needed = 5 - rows.filter(row => row.counts_toward_budget).length;
  if (needed > 0) {
    const ids = rest.filter(row => row.counts_toward_budget).slice(0, needed).map(row => row.id);
    rows.push(...await fetchExpenseDetails(userId, ids));
  }
  return { index, rows };
}

export async function searchExpenseIds(userId: string, term: string, signal: AbortSignal) {
  // Separate parameterized filters keep punctuation out of PostgREST's OR grammar.
  const pattern = '%' + term.replace(/[\\%_]/g, char => '\\' + char) + '%';
  async function matches(column: 'description' | 'category') {
    const ids: string[] = [];
    for (;;) {
      const { data, error } = await supabase.from('expenses').select('id')
        .eq('user_id', userId).ilike(column, pattern).order('id')
        .range(ids.length, ids.length + INDEX_BATCH - 1).abortSignal(signal);
      if (error) throw new Error(error.message);
      ids.push(...data.map(row => row.id));
      if (data.length < INDEX_BATCH) return ids;
    }
  }
  const groups = await Promise.all([matches('description'), matches('category')]);
  return new Set(groups.flat());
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
