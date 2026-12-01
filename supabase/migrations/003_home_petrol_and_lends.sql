-- 1. Allow the new expense categories (Home, Petrol)
-- Run this script in the Supabase SQL Editor after 001 and 002.

alter table public.expenses
  drop constraint if exists expenses_category_check;

alter table public.expenses
  add constraint expenses_category_check check (
    category in (
      'Food', 'Travel', 'Shopping', 'Entertainment', 'Bills', 'Home', 'Petrol', 'Other'
    )
  );

-- ============================================================================
-- 2. Lends: money lent to other people
-- ============================================================================

create table if not exists public.lends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  person_name text not null check (char_length(trim(person_name)) > 0),
  amount numeric(12, 2) not null check (amount > 0),
  platform text not null check (char_length(trim(platform)) > 0),
  lend_date date not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_lends_user_id_lend_date
  on public.lends (user_id, lend_date desc, created_at desc);

-- ============================================================================
-- 3. Privileges & Row Level Security
-- ============================================================================

revoke all on table public.lends from anon;
grant select, insert, update, delete on table public.lends to authenticated;

alter table public.lends enable row level security;

drop policy if exists "Users can view their own lends" on public.lends;
create policy "Users can view their own lends"
  on public.lends
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own lends" on public.lends;
create policy "Users can create their own lends"
  on public.lends
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own lends" on public.lends;
create policy "Users can update their own lends"
  on public.lends
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own lends" on public.lends;
create policy "Users can delete their own lends"
  on public.lends
  for delete
  to authenticated
  using (auth.uid() = user_id);
