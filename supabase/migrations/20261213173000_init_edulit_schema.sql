-- Edulit Fest Fund Collection & Expense Tracker Schema for Supabase
-- Migrated from SQLite + Express to Supabase Postgres + RLS + Auth

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- 1. Profiles & Admin Role Helper
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  display_name text not null default 'Edulit Admin',
  role text not null default 'pending' check (role in ('admin', 'pending')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (auth.uid() is not null) and exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_has_admin boolean;
  v_role text;
  v_display_name text;
begin
  perform pg_advisory_xact_lock(918273645);

  select exists (select 1 from public.profiles where role = 'admin')
  into v_has_admin;

  v_role := case when not v_has_admin then 'admin' else 'pending' end;

  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Edulit Admin'
  );

  insert into public.profiles (id, email, display_name, role)
  values (new.id, coalesce(new.email, ''), v_display_name, v_role)
  on conflict (id) do nothing;

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', v_role)
  where id = new.id;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update their own display name"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
  );

-- Unauthenticated check for first-time portal setup (returns boolean only, no PII)
create or replace function public.portal_has_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where role = 'admin');
$$;

revoke all on function public.portal_has_admin() from public;
grant execute on function public.portal_has_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Core Tables
-- ---------------------------------------------------------------------------
create table if not exists public.settings (
  key text primary key,
  value text not null
);

create table if not exists public.batches (
  id bigint generated always as identity primary key,
  name text not null,
  target_amount numeric(12,2) check (target_amount is null or target_amount >= 0),
  created_at timestamptz not null default now()
);

create unique index if not exists idx_batches_name_lower
  on public.batches (lower(name));

create table if not exists public.teams (
  id bigint generated always as identity primary key,
  name text not null,
  color text not null default '#1D4ED8',
  leader_name text not null default '',
  created_at timestamptz not null default now()
);

create unique index if not exists idx_teams_name_lower
  on public.teams (lower(name));

create table if not exists public.students (
  id bigint generated always as identity primary key,
  roll_no text,
  name text not null,
  batch_id bigint not null references public.batches(id) on delete restrict,
  team_id bigint not null references public.teams(id) on delete restrict,
  target_amount numeric(12,2) check (target_amount is null or target_amount >= 0),
  phone text not null default '',
  created_at timestamptz not null default now()
);

create unique index if not exists idx_students_roll_no_lower
  on public.students (lower(roll_no))
  where roll_no is not null;

create index if not exists idx_students_batch on public.students(batch_id);
create index if not exists idx_students_team on public.students(team_id);

create sequence if not exists public.receipt_seq start 1;
create sequence if not exists public.expense_seq start 1;

create table if not exists public.transactions (
  id bigint generated always as identity primary key,
  receipt_no text not null unique,
  student_id bigint not null references public.students(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  payment_mode text not null check (payment_mode in ('CASH', 'UPI')),
  upi_ref text not null default '',
  collected_by text not null default '',
  notes text not null default '',
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_student on public.transactions(student_id);
create index if not exists idx_transactions_mode on public.transactions(payment_mode);
create index if not exists idx_transactions_paid_at on public.transactions(paid_at desc);

create table if not exists public.expenses (
  id bigint generated always as identity primary key,
  expense_no text not null unique,
  title text not null,
  category text not null,
  amount numeric(12,2) not null check (amount > 0),
  payment_mode text not null check (payment_mode in ('CASH', 'UPI')),
  paid_to text not null default '',
  upi_ref text not null default '',
  team_id bigint references public.teams(id) on delete set null,
  notes text not null default '',
  spent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_expenses_category on public.expenses(category);
create index if not exists idx_expenses_mode on public.expenses(payment_mode);
create index if not exists idx_expenses_team on public.expenses(team_id);
create index if not exists idx_expenses_spent_at on public.expenses(spent_at desc);

-- Auto-generate receipt_no and expense_no on insert
create or replace function public.assign_receipt_no()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.receipt_no is null or btrim(new.receipt_no) = '' then
    new.receipt_no := 'EDU-' || lpad(nextval('public.receipt_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_assign_receipt_no on public.transactions;
create trigger trg_assign_receipt_no
  before insert on public.transactions
  for each row execute function public.assign_receipt_no();

create or replace function public.assign_expense_no()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.expense_no is null or btrim(new.expense_no) = '' then
    new.expense_no := 'EXP-' || lpad(nextval('public.expense_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_assign_expense_no on public.expenses;
create trigger trg_assign_expense_no
  before insert on public.expenses
  for each row execute function public.assign_expense_no();

-- ---------------------------------------------------------------------------
-- 3. Row Level Security & Grants
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

revoke all on public.profiles, public.settings, public.batches, public.teams,
  public.students, public.transactions, public.expenses from anon, public;

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on
  public.settings, public.batches, public.teams, public.students,
  public.transactions, public.expenses to authenticated;
grant usage, select, update on sequence public.receipt_seq, public.expense_seq to authenticated;

alter table public.settings enable row level security;
alter table public.batches enable row level security;
alter table public.teams enable row level security;
alter table public.students enable row level security;
alter table public.transactions enable row level security;
alter table public.expenses enable row level security;

create policy "Admins full access to settings"
  on public.settings for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admins full access to batches"
  on public.batches for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admins full access to teams"
  on public.teams for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admins full access to students"
  on public.students for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admins full access to transactions"
  on public.transactions for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admins full access to expenses"
  on public.expenses for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- 4. Security-Invoker Views (respect underlying RLS)
-- ---------------------------------------------------------------------------
create or replace view public.student_summaries
with (security_invoker = true) as
with cfg as (
  select coalesce(
    nullif((select value from public.settings where key = 'default_target_amount'), '')::numeric,
    0
  ) as default_target
),
base as (
  select
    s.id,
    s.roll_no,
    s.name,
    s.batch_id,
    b.name as batch_name,
    s.team_id,
    tm.name as team_name,
    tm.color as team_color,
    s.phone,
    s.target_amount::double precision as student_target_override,
    coalesce(s.target_amount, b.target_amount, cfg.default_target)::double precision as target_amount,
    coalesce(sum(case when tr.payment_mode = 'CASH' then tr.amount else 0 end), 0)::double precision as cash_paid,
    coalesce(sum(case when tr.payment_mode = 'UPI' then tr.amount else 0 end), 0)::double precision as upi_paid,
    coalesce(sum(tr.amount), 0)::double precision as total_paid,
    count(tr.id)::integer as payment_count,
    max(tr.paid_at) as last_paid_at,
    s.created_at
  from public.students s
  cross join cfg
  join public.batches b on b.id = s.batch_id
  join public.teams tm on tm.id = s.team_id
  left join public.transactions tr on tr.student_id = s.id
  group by s.id, b.name, b.target_amount, tm.name, tm.color, cfg.default_target
)
select
  id,
  roll_no,
  name,
  batch_id,
  batch_name,
  team_id,
  team_name,
  team_color,
  phone,
  student_target_override,
  target_amount,
  cash_paid,
  upi_paid,
  total_paid,
  payment_count,
  last_paid_at,
  created_at,
  greatest(target_amount - total_paid, 0)::double precision as balance,
  case
    when target_amount > 0 then round(((total_paid * 100.0) / target_amount)::numeric, 1)::double precision
    when total_paid > 0 then 100.0::double precision
    else 0.0::double precision
  end as completion_pct,
  case
    when target_amount > 0 and total_paid >= target_amount then 'PAID'
    when target_amount = 0 and total_paid > 0 then 'PAID'
    when total_paid > 0 then 'PARTIAL'
    else 'UNPAID'
  end as status
from base;

create or replace view public.batch_summaries
with (security_invoker = true) as
select
  b.id,
  b.name,
  b.target_amount::double precision as target_amount,
  b.created_at,
  count(ss.id)::integer as student_count,
  count(*) filter (where ss.status = 'PAID')::integer as paid_count,
  count(*) filter (where ss.status = 'PARTIAL')::integer as partial_count,
  count(*) filter (where ss.status = 'UNPAID')::integer as unpaid_count,
  coalesce(sum(ss.target_amount), 0)::double precision as total_target,
  coalesce(sum(ss.cash_paid), 0)::double precision as cash_collected,
  coalesce(sum(ss.upi_paid), 0)::double precision as upi_collected,
  coalesce(sum(ss.total_paid), 0)::double precision as total_collected,
  coalesce(sum(ss.balance), 0)::double precision as pending_balance,
  case
    when coalesce(sum(ss.target_amount), 0) > 0
      then round(((coalesce(sum(ss.total_paid), 0) * 100.0) / sum(ss.target_amount))::numeric, 1)::double precision
    else 0.0::double precision
  end as completion_pct
from public.batches b
left join public.student_summaries ss on ss.batch_id = b.id
group by b.id, b.name, b.target_amount, b.created_at;

create or replace view public.team_summaries
with (security_invoker = true) as
with team_exp as (
  select team_id, coalesce(sum(amount), 0)::double precision as team_expenses
  from public.expenses
  where team_id is not null
  group by team_id
),
team_stud as (
  select
    team_id,
    count(*)::integer as student_count,
    count(*) filter (where status = 'PAID')::integer as paid_count,
    count(*) filter (where status = 'PARTIAL')::integer as partial_count,
    count(*) filter (where status = 'UNPAID')::integer as unpaid_count,
    coalesce(sum(target_amount), 0)::double precision as total_target,
    coalesce(sum(cash_paid), 0)::double precision as cash_collected,
    coalesce(sum(upi_paid), 0)::double precision as upi_collected,
    coalesce(sum(total_paid), 0)::double precision as total_collected,
    coalesce(sum(balance), 0)::double precision as pending_balance
  from public.student_summaries
  group by team_id
)
select
  t.id,
  t.name,
  t.color,
  t.leader_name,
  t.created_at,
  coalesce(ts.student_count, 0)::integer as student_count,
  coalesce(ts.paid_count, 0)::integer as paid_count,
  coalesce(ts.partial_count, 0)::integer as partial_count,
  coalesce(ts.unpaid_count, 0)::integer as unpaid_count,
  coalesce(ts.total_target, 0)::double precision as total_target,
  coalesce(ts.cash_collected, 0)::double precision as cash_collected,
  coalesce(ts.upi_collected, 0)::double precision as upi_collected,
  coalesce(ts.total_collected, 0)::double precision as total_collected,
  coalesce(ts.pending_balance, 0)::double precision as pending_balance,
  coalesce(te.team_expenses, 0)::double precision as team_expenses,
  case
    when coalesce(ts.total_target, 0) > 0
      then round(((coalesce(ts.total_collected, 0) * 100.0) / ts.total_target)::numeric, 1)::double precision
    else 0.0::double precision
  end as completion_pct
from public.teams t
left join team_stud ts on ts.team_id = t.id
left join team_exp te on te.team_id = t.id;

create or replace view public.transaction_details
with (security_invoker = true) as
select
  tr.id,
  tr.receipt_no,
  tr.student_id,
  s.name as student_name,
  s.roll_no,
  b.id as batch_id,
  b.name as batch_name,
  tm.id as team_id,
  tm.name as team_name,
  tm.color as team_color,
  tr.amount::double precision as amount,
  tr.payment_mode,
  tr.upi_ref,
  tr.collected_by,
  tr.notes,
  tr.paid_at,
  tr.created_at
from public.transactions tr
join public.students s on s.id = tr.student_id
join public.batches b on b.id = s.batch_id
join public.teams tm on tm.id = s.team_id;

create or replace view public.expense_details
with (security_invoker = true) as
select
  e.id,
  e.expense_no,
  e.title,
  e.category,
  e.amount::double precision as amount,
  e.payment_mode,
  e.paid_to,
  e.upi_ref,
  e.team_id,
  tm.name as team_name,
  tm.color as team_color,
  e.notes,
  e.spent_at,
  e.created_at
from public.expenses e
left join public.teams tm on tm.id = e.team_id;

revoke all on public.student_summaries, public.batch_summaries, public.team_summaries,
  public.transaction_details, public.expense_details from anon, public;
grant select on public.student_summaries, public.batch_summaries, public.team_summaries,
  public.transaction_details, public.expense_details to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Initial Defaults & RPC Helpers (SECURITY INVOKER)
-- ---------------------------------------------------------------------------
insert into public.settings (key, value) values
  ('fest_name', 'Edulit'),
  ('default_target_amount', '0'),
  ('currency_symbol', '₹')
on conflict (key) do nothing;

create or replace function public.ensure_default_batches_teams()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;

  insert into public.batches (name)
  values
    ('Batch 1'),
    ('Batch 2'),
    ('Batch 3'),
    ('Batch 4'),
    ('Batch 5'),
    ('Batch 6'),
    ('Batch 7')
  on conflict (lower(name)) do nothing;

  insert into public.teams (name, color)
  values
    ('Bulqain', '#1D4ED8'),
    ('Juvain', '#7C3AED'),
    ('Sha''ran', '#059669'),
    ('Qazween', '#D97706'),
    ('Ru''yan', '#DC2626')
  on conflict (lower(name)) do nothing;
end;
$$;

-- Seed initial batches and teams during migration
insert into public.batches (name)
values
  ('Batch 1'),
  ('Batch 2'),
  ('Batch 3'),
  ('Batch 4'),
  ('Batch 5'),
  ('Batch 6'),
  ('Batch 7')
on conflict (lower(name)) do nothing;

insert into public.teams (name, color)
values
  ('Bulqain', '#1D4ED8'),
  ('Juvain', '#7C3AED'),
  ('Sha''ran', '#059669'),
  ('Qazween', '#D97706'),
  ('Ru''yan', '#DC2626')
on conflict (lower(name)) do nothing;

create or replace function public.import_students(p_rows jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_row jsonb;
  v_idx integer := 0;
  v_inserted integer := 0;
  v_updated integer := 0;
  v_errors text[] := array[]::text[];
  v_name text;
  v_batch_name text;
  v_team_name text;
  v_roll_no text;
  v_phone text;
  v_raw_target text;
  v_target numeric(12,2);
  v_batch_id bigint;
  v_team_id bigint;
  v_existing_id bigint;
  v_team_count integer;
  v_colors text[] := array['#1D4ED8', '#059669', '#7C3AED', '#D97706', '#DC2626', '#0891B2', '#DB2777'];
begin
  if not (select private.is_admin()) then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;

  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'No student rows provided for import';
  end if;

  for v_row in select * from jsonb_array_elements(p_rows) loop
    v_idx := v_idx + 1;
    v_name := btrim(coalesce(v_row ->> 'name', ''));
    v_batch_name := btrim(coalesce(v_row ->> 'batch', v_row ->> 'batchName', ''));
    v_team_name := btrim(coalesce(v_row ->> 'team', v_row ->> 'teamName', ''));
    v_roll_no := nullif(btrim(coalesce(v_row ->> 'rollNo', v_row ->> 'roll_no', '')), '');
    v_phone := btrim(coalesce(v_row ->> 'phone', ''));
    v_raw_target := nullif(btrim(coalesce(v_row ->> 'targetAmount', v_row ->> 'target_amount', v_row ->> 'target', '')), '');

    if v_name = '' or v_batch_name = '' or v_team_name = '' then
      v_errors := array_append(v_errors, format('Row %s: Name, Batch, and Team are required', v_idx));
      continue;
    end if;

    if v_raw_target is null then
      v_target := null;
    else
      begin
        v_target := v_raw_target::numeric(12,2);
      exception when others then
        v_errors := array_append(v_errors, format('Row %s: Invalid target amount', v_idx));
        continue;
      end;
      if v_target < 0 then
        v_errors := array_append(v_errors, format('Row %s: Invalid target amount', v_idx));
        continue;
      end if;
    end if;

    select id into v_batch_id from public.batches where lower(name) = lower(v_batch_name);
    if v_batch_id is null then
      insert into public.batches (name) values (v_batch_name) returning id into v_batch_id;
    end if;

    select id into v_team_id from public.teams where lower(name) = lower(v_team_name);
    if v_team_id is null then
      select count(*)::integer into v_team_count from public.teams;
      insert into public.teams (name, color)
      values (v_team_name, v_colors[(v_team_count % array_length(v_colors, 1)) + 1])
      returning id into v_team_id;
    end if;

    if v_roll_no is not null then
      select id into v_existing_id from public.students where lower(roll_no) = lower(v_roll_no);
      if v_existing_id is not null then
        update public.students
        set name = v_name,
            batch_id = v_batch_id,
            team_id = v_team_id,
            target_amount = v_target,
            phone = v_phone
        where id = v_existing_id;
        v_updated := v_updated + 1;
        continue;
      end if;
    end if;

    insert into public.students (roll_no, name, batch_id, team_id, target_amount, phone)
    values (v_roll_no, v_name, v_batch_id, v_team_id, v_target, v_phone);
    v_inserted := v_inserted + 1;
  end loop;

  return jsonb_build_object(
    'inserted', v_inserted,
    'updated', v_updated,
    'errors', to_jsonb(v_errors)
  );
end;
$$;

create or replace function public.seed_sample_data()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count bigint;
  b1 bigint; b2 bigint; b3 bigint; b4 bigint; b5 bigint; b6 bigint; b7 bigint;
  t1 bigint; t2 bigint; t3 bigint; t4 bigint; t5 bigint;
  s1 bigint; s2 bigint; s3 bigint; s4 bigint; s5 bigint; s6 bigint;
  s7 bigint; s8 bigint; s9 bigint; s10 bigint; s11 bigint; s12 bigint;
  v_now timestamptz := now();
begin
  if not (select private.is_admin()) then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;

  select count(*) into v_count from public.students;
  if v_count > 0 then
    raise exception 'Database already has student records. Clear existing data first if you want to load sample data.';
  end if;

  perform public.ensure_default_batches_teams();

  update public.batches set target_amount = coalesce(target_amount, 500) where lower(name) = 'batch 1' returning id into b1;
  update public.batches set target_amount = coalesce(target_amount, 500) where lower(name) = 'batch 2' returning id into b2;
  update public.batches set target_amount = coalesce(target_amount, 600) where lower(name) = 'batch 3' returning id into b3;
  update public.batches set target_amount = coalesce(target_amount, 600) where lower(name) = 'batch 4' returning id into b4;
  update public.batches set target_amount = coalesce(target_amount, 500) where lower(name) = 'batch 5' returning id into b5;
  update public.batches set target_amount = coalesce(target_amount, 500) where lower(name) = 'batch 6' returning id into b6;
  update public.batches set target_amount = coalesce(target_amount, 600) where lower(name) = 'batch 7' returning id into b7;

  select id into t1 from public.teams where lower(name) = 'bulqain';
  select id into t2 from public.teams where lower(name) = 'juvain';
  select id into t3 from public.teams where lower(name) = 'sha''ran';
  select id into t4 from public.teams where lower(name) = 'qazween';
  select id into t5 from public.teams where lower(name) = 'ru''yan';

  insert into public.students (roll_no, name, batch_id, team_id, target_amount, phone) values ('ED-101', 'Aarav Nair', b1, t1, null, '9847011101') returning id into s1;
  insert into public.students (roll_no, name, batch_id, team_id, target_amount, phone) values ('ED-102', 'Diya Krishnan', b1, t2, null, '9847011102') returning id into s2;
  insert into public.students (roll_no, name, batch_id, team_id, target_amount, phone) values ('ED-201', 'Karthik Pillai', b2, t3, null, '9847011103') returning id into s3;
  insert into public.students (roll_no, name, batch_id, team_id, target_amount, phone) values ('ED-202', 'Sneha Varghese', b2, t4, null, '9847011104') returning id into s4;
  insert into public.students (roll_no, name, batch_id, team_id, target_amount, phone) values ('ED-301', 'Meera Menon', b3, t5, null, '9847011201') returning id into s5;
  insert into public.students (roll_no, name, batch_id, team_id, target_amount, phone) values ('ED-302', 'Nikhil Raj', b3, t1, null, '9847011202') returning id into s6;
  insert into public.students (roll_no, name, batch_id, team_id, target_amount, phone) values ('ED-401', 'Ananya Joseph', b4, t2, null, '9847011203') returning id into s7;
  insert into public.students (roll_no, name, batch_id, team_id, target_amount, phone) values ('ED-402', 'Fathima Beevi', b4, t3, null, '9847011204') returning id into s8;
  insert into public.students (roll_no, name, batch_id, team_id, target_amount, phone) values ('ED-501', 'Rohan Das', b5, t4, null, '9847011301') returning id into s9;
  insert into public.students (roll_no, name, batch_id, team_id, target_amount, phone) values ('ED-502', 'Vishnu Prasad', b5, t5, null, '9847011302') returning id into s10;
  insert into public.students (roll_no, name, batch_id, team_id, target_amount, phone) values ('ED-601', 'Lakshmi Mohan', b6, t1, null, '9847011303') returning id into s11;
  insert into public.students (roll_no, name, batch_id, team_id, target_amount, phone) values ('ED-701', 'Gokul Suresh', b7, t2, null, '9847011304') returning id into s12;

  insert into public.transactions (receipt_no, student_id, amount, payment_mode, upi_ref, collected_by, notes, paid_at) values
    ('', s1, 500, 'UPI', 'UPI43291001', 'Admin', 'Full fest fee', v_now - interval '10 hours'),
    ('', s2, 300, 'CASH', '', 'Admin', 'First installment', v_now - interval '9 hours'),
    ('', s2, 200, 'UPI', 'UPI43291002', 'Admin', 'Balance settled', v_now - interval '8 hours'),
    ('', s3, 250, 'CASH', '', 'Admin', 'Partial cash', v_now - interval '7 hours'),
    ('', s5, 500, 'UPI', 'UPI43291003', 'Admin', 'Full fee', v_now - interval '6 hours'),
    ('', s6, 500, 'CASH', '', 'Admin', 'Cash desk', v_now - interval '5 hours'),
    ('', s7, 200, 'UPI', 'UPI43291004', 'Admin', 'Advance', v_now - interval '4 hours'),
    ('', s9, 600, 'UPI', 'UPI43291005', 'Admin', 'Final year full', v_now - interval '3 hours'),
    ('', s10, 400, 'CASH', '', 'Admin', 'Part payment', v_now - interval '2 hours'),
    ('', s11, 750, 'UPI', 'UPI43291006', 'Admin', 'Fee + extra fest support', v_now - interval '1 hour');

  insert into public.expenses (expense_no, title, category, amount, payment_mode, paid_to, upi_ref, team_id, notes, spent_at) values
    ('', 'Main Stage Backdrop & Flex', 'Decor & Printing', 1200, 'UPI', 'PrintCraft Studio', 'UPI88990011', null, 'Edulit main banner', v_now - interval '160 minutes'),
    ('', 'Sound & Mic Advance', 'Stage & Sound', 1000, 'CASH', 'Alpha Audio', '', null, 'Auditorium setup', v_now - interval '120 minutes'),
    ('', 'Quiz & Debate Refreshments', 'Food & Refreshments', 450, 'CASH', 'Campus Canteen', '', t1, 'Tea & snacks', v_now - interval '80 minutes'),
    ('', 'Winners Mementos Deposit', 'Prizes & Mementos', 800, 'UPI', 'Trophy House', 'UPI88990022', t2, '12 trophies', v_now - interval '40 minutes');
end;
$$;

create or replace function public.clear_all_data()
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
  delete from public.students where true;
  delete from public.batches where true;
  delete from public.teams where true;

  perform setval('public.receipt_seq', 1, false);
  perform setval('public.expense_seq', 1, false);

  perform public.ensure_default_batches_teams();
end;
$$;

revoke all on function public.ensure_default_batches_teams(),
  public.import_students(jsonb),
  public.seed_sample_data(),
  public.clear_all_data() from public, anon;

grant execute on function public.ensure_default_batches_teams(),
  public.import_students(jsonb),
  public.seed_sample_data(),
  public.clear_all_data() to authenticated;
