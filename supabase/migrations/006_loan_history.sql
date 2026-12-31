begin;

alter table public.lends add column kind text not null default 'lent'
  check (kind in ('lent','borrowed','received','repaid'));

create index lends_person_history on public.lends(user_id, person_name, lend_date);

-- Serialize changes to each owner's ledger, including edits and deletes from other devices.
create function public.check_loan_history() returns trigger
language plpgsql set search_path = '' as $$
declare
  owner_id uuid := coalesce(new.user_id, old.user_id);
  names text[];
begin
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 0));
  names := array[old.person_name, new.person_name];
  if exists (
    select 1 from (
      select sum(sum(case when kind in ('lent','borrowed') then amount else -amount end))
        over (partition by person_name, (kind in ('lent','received')) order by lend_date) as balance
      from public.lends
      where user_id = owner_id and person_name = any(names)
      group by person_name, (kind in ('lent','received')), lend_date
    ) history where balance < 0
  ) then
    raise exception 'Repayments exceed the outstanding amount on this date. Check the person, date and amount.';
  end if;
  return null;
end;
$$;
create trigger validate_loan_history after insert or update or delete on public.lends
for each row execute function public.check_loan_history();
commit;
