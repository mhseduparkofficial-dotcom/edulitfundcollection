-- Restore full table, view, sequence, and schema grants for service_role
grant usage on schema public to service_role;

grant select, insert, update, delete on
  public.profiles,
  public.portal_status,
  public.settings,
  public.batches,
  public.teams,
  public.students,
  public.transactions,
  public.expenses
to service_role;

grant select on
  public.student_summaries,
  public.batch_summaries,
  public.team_summaries,
  public.transaction_details,
  public.expense_details
to service_role;

grant usage, select, update on sequence
  public.receipt_seq,
  public.expense_seq
to service_role;
