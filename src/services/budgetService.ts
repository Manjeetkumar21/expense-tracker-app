import { supabase } from '@/lib/supabase';
import { BudgetRow, MonthlyBudgetRow, UpsertBudgetInput } from '@/types/database';

function normalizeBudgetRow(row: Record<string, unknown>): BudgetRow {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    daily_limit: Number(row.daily_limit ?? 0),
    monthly_limit: Number(row.monthly_limit ?? 0),
    updated_at: String(row.updated_at),
  };
}

function normalizeMonthlyBudgetRow(row: Record<string, unknown>): MonthlyBudgetRow {
  return {
    user_id: String(row.user_id),
    month: String(row.month),
    monthly_limit: Number(row.monthly_limit ?? 0),
    updated_at: String(row.updated_at),
  };
}

export async function fetchUserMonthlyBudgets(userId: string): Promise<MonthlyBudgetRow[]> {
  const { data, error } = await supabase
    .from('monthly_budgets')
    .select('user_id, month, monthly_limit, updated_at')
    .eq('user_id', userId)
    .order('month', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Failed to load monthly budgets.');
  }

  return (data ?? []).map(normalizeMonthlyBudgetRow);
}

export async function upsertUserMonthlyBudget(
  userId: string,
  month: string,
  monthlyLimit: number
): Promise<MonthlyBudgetRow> {
  const { data, error } = await supabase
    .from('monthly_budgets')
    .upsert(
      { user_id: userId, month, monthly_limit: monthlyLimit },
      { onConflict: 'user_id,month' }
    )
    .select('user_id, month, monthly_limit, updated_at')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to save monthly budget.');
  }

  return normalizeMonthlyBudgetRow(data);
}

export async function fetchUserBudget(userId: string): Promise<BudgetRow | null> {
  const { data, error } = await supabase
    .from('budgets')
    .select('id, user_id, daily_limit, monthly_limit, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to load budget settings.');
  }

  return data ? normalizeBudgetRow(data) : null;
}

export async function upsertUserBudget(
  userId: string,
  input: UpsertBudgetInput
): Promise<BudgetRow> {
  const { data, error } = await supabase
    .from('budgets')
    .upsert(
      {
        user_id: userId,
        daily_limit: input.daily_limit,
      },
      { onConflict: 'user_id' }
    )
    .select('id, user_id, daily_limit, monthly_limit, updated_at')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to save budget settings.');
  }

  return normalizeBudgetRow(data);
}
