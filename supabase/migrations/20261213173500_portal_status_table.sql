-- Replace public.portal_has_admin() SECURITY DEFINER RPC with a read-only
-- RLS-protected public.portal_status table updated by private.handle_new_user().

drop function if exists public.portal_has_admin();

create table if not exists public.portal_status (
  id integer primary key check (id = 1),
  has_admin boolean not null default false
);

alter table public.portal_status enable row level security;

revoke all on public.portal_status from public, anon, authenticated;
grant select on public.portal_status to anon, authenticated;

create policy "Anyone can check if portal admin is initialized"
  on public.portal_status for select
  to anon, authenticated
  using (true);

insert into public.portal_status (id, has_admin)
values (1, exists (select 1 from public.profiles where role = 'admin'))
on conflict (id) do update
  set has_admin = excluded.has_admin;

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

  if v_role = 'admin' then
    insert into public.portal_status (id, has_admin)
    values (1, true)
    on conflict (id) do update set has_admin = true;
  end if;

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', v_role)
  where id = new.id;

  return new;
end;
$$;
