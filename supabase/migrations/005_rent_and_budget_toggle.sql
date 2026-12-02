-- 1. Add the Rent category
-- 2. Let a Home expense be recorded without counting it toward the home budgets
-- Run this script in the Supabase SQL Editor after 004.

alter table public.expenses
  drop constraint if exists expenses_category_check;

alter table public.expenses
  add constraint expenses_category_check check (
    category in (
      'Food', 'Travel', 'Shopping', 'Entertainment', 'Bills', 'Home', 'Rent', 'Petrol', 'Other'
    )
  );

-- Existing expenses keep counting toward budgets, so nothing changes for past data.
alter table public.expenses
  add column if not exists counts_toward_budget boolean not null default true;
