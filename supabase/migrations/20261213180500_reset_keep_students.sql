-- Add RPC to reset all transactions and expenses while keeping students, batches, teams, and settings intact

create or replace function public.reset_collections_keep_students()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;

  delete from public.transactions where true;
  delete from public.expenses where true;

  perform setval('public.receipt_seq', 1, false);
  perform setval('public.expense_seq', 1, false);
end;
$$;

revoke all on function public.reset_collections_keep_students() from public, anon;
grant execute on function public.reset_collections_keep_students() to authenticated;
