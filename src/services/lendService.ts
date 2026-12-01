import { supabase } from '@/lib/supabase';
import { CreateLendInput, LendRow, UpdateLendInput } from '@/types/database';

const LEND_COLUMNS = 'id, user_id, person_name, amount, platform, lend_date, created_at';

function normalizeLendRow(row: Record<string, unknown>): LendRow {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    person_name: String(row.person_name),
    amount: Number(row.amount),
    platform: String(row.platform),
    lend_date: String(row.lend_date),
    created_at: String(row.created_at),
  };
}

export async function fetchUserLends(userId: string): Promise<LendRow[]> {
  const { data, error } = await supabase
    .from('lends')
    .select(LEND_COLUMNS)
    .eq('user_id', userId)
    .order('lend_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to load lends.');
  }

  return (data ?? []).map(normalizeLendRow);
}

export async function createLend(userId: string, input: CreateLendInput): Promise<LendRow> {
  const { data, error } = await supabase
    .from('lends')
    .insert({
      user_id: userId,
      person_name: input.person_name.trim(),
      amount: input.amount,
      platform: input.platform.trim(),
      lend_date: input.lend_date,
    })
    .select(LEND_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to save lend.');
  }

  return normalizeLendRow(data);
}

export async function updateLend(
  userId: string,
  lendId: string,
  input: UpdateLendInput
): Promise<LendRow> {
  const { data, error } = await supabase
    .from('lends')
    .update({
      person_name: input.person_name.trim(),
      amount: input.amount,
      platform: input.platform.trim(),
      lend_date: input.lend_date,
    })
    .eq('id', lendId)
    .eq('user_id', userId)
    .select(LEND_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to update lend.');
  }

  return normalizeLendRow(data);
}

export async function deleteLend(userId: string, lendId: string): Promise<void> {
  const { error } = await supabase
    .from('lends')
    .delete()
    .eq('id', lendId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message || 'Failed to delete lend.');
  }
}
