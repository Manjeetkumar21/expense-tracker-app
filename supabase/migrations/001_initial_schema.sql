-- Initial database schema for Minimal Personal Expense Tracker
-- Run this script in the Supabase SQL Editor or via Supabase CLI migrations.

-- Enable pgcrypto if not already enabled (for gen_random_uuid)
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. Tables
-- ============================================================================

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  daily_limit numeric(12, 2) not null default 0 check (daily_limit >= 0),
  monthly_limit numeric(12, 2) not null default 0 check (monthly_limit >= 0),
  updated_at timestamptz not null default now(),
  constraint budgets_user_id_unique unique (user_id)
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  description text not null check (char_length(trim(description)) > 0),
  category text not null check (
    category in ('Food', 'Travel', 'Shopping', 'Entertainment', 'Bills', 'Other')
  ),
  expense_date date not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. Indexes
-- ============================================================================

create index if not exists idx_budgets_user_id
  on public.budgets (user_id);

create index if not exists idx_expenses_user_id
  on public.expenses (user_id);

create index if not exists idx_expenses_expense_date
  on public.expenses (expense_date desc);

create index if not exists idx_expenses_user_id_expense_date
  on public.expenses (user_id, expense_date desc, created_at desc);

-- ============================================================================
-- 3. Automatic updated_at trigger for budgets
-- ============================================================================

create or replace function public.handle_budgets_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_budgets_updated_at on public.budgets;

create trigger set_budgets_updated_at
  before update on public.budgets
  for each row
  execute function public.handle_budgets_updated_at();

-- ============================================================================
-- 4. Table Privileges & Row Level Security (RLS)
-- ============================================================================

grant usage on schema public to anon, authenticated;

revoke all on table public.budgets from anon;
revoke all on table public.expenses from anon;

grant select, insert, update, delete on table public.budgets to authenticated;
grant select, insert, update, delete on table public.expenses to authenticated;

alter table public.budgets enable row level security;
alter table public.expenses enable row level security;

-- Budgets policies: users can only access their own budget row
drop policy if exists "Users can view their own budget" on public.budgets;
create policy "Users can view their own budget"
  on public.budgets
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own budget" on public.budgets;
create policy "Users can create their own budget"
  on public.budgets
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own budget" on public.budgets;
create policy "Users can update their own budget"
  on public.budgets
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own budget" on public.budgets;
create policy "Users can delete their own budget"
  on public.budgets
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- Expenses policies: users can only access their own expenses
drop policy if exists "Users can view their own expenses" on public.expenses;
create policy "Users can view their own expenses"
  on public.expenses
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own expenses" on public.expenses;
create policy "Users can create their own expenses"
  on public.expenses
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own expenses" on public.expenses;
create policy "Users can update their own expenses"
  on public.expenses
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own expenses" on public.expenses;
create policy "Users can delete their own expenses"
  on public.expenses
  for delete
  to authenticated
  using (auth.uid() = user_id);
