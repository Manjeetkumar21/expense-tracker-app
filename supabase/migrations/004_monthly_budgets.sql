-- 4. Per-month budgets and savings history
-- Run in the Supabase SQL Editor after 001, 002 and 003.
--
-- Each row is the monthly limit that applies from `month` onwards, until a newer
-- row exists. Past months keep their own limit, so their savings stay accurate.

create table if not exists public.monthly_budgets (
  user_id uuid not null references auth.users(id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'), -- YYYY-MM
  monthly_limit numeric(12, 2) not null default 0 check (monthly_limit >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, month)
);

-- Carry existing monthly limits over into the current month (India time),
-- so nobody's budget disappears when this migration runs.
insert into public.monthly_budgets (user_id, month, monthly_limit)
select
  b.user_id,
  to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM'),
  b.monthly_limit
from public.budgets b
where b.monthly_limit > 0
on conflict (user_id, month) do nothing;

revoke all on table public.monthly_budgets from anon;
grant select, insert, update, delete on table public.monthly_budgets to authenticated;

alter table public.monthly_budgets enable row level security;

drop policy if exists "Users can view their own monthly budgets" on public.monthly_budgets;
create policy "Users can view their own monthly budgets"
  on public.monthly_budgets
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own monthly budgets" on public.monthly_budgets;
create policy "Users can create their own monthly budgets"
  on public.monthly_budgets
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own monthly budgets" on public.monthly_budgets;
create policy "Users can update their own monthly budgets"
  on public.monthly_budgets
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own monthly budgets" on public.monthly_budgets;
create policy "Users can delete their own monthly budgets"
  on public.monthly_budgets
  for delete
  to authenticated
  using (auth.uid() = user_id);
