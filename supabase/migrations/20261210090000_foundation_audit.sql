-- ============================================================================
-- 20261210090000 — Foundation: extensions, shared helpers, centralized audit log
-- ----------------------------------------------------------------------------
-- * set_updated_at()      generic BEFORE UPDATE trigger (timestamps + editor)
-- * audit_log             append-only, written only by triggers / log_event()
-- * attach_audit(table)   helper used by later migrations to wire tables in
--
-- Security notes
--   - audit_log has RLS enabled with a SELECT policy only: clients can never
--     INSERT/UPDATE/DELETE. Rows are written by SECURITY DEFINER functions.
--   - A BEFORE UPDATE/DELETE/TRUNCATE trigger makes the table immutable even
--     for the table owner and the service role.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Shared enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.content_status as enum ('draft', 'under_review', 'approved', 'published', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.evidence_status as enum
    ('pending_submission', 'submitted', 'under_review', 'revision_required', 'approved');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.permission_scope as enum ('all', 'department', 'own');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Generic timestamp trigger
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  if to_jsonb(new) ? 'updated_by' then
    new := jsonb_populate_record(new, jsonb_build_object('updated_by', auth.uid()));
  end if;
  if tg_op = 'UPDATE' and to_jsonb(new) ? 'created_at' then
    -- creation metadata is immutable
    new := jsonb_populate_record(new, jsonb_build_object(
      'created_at', to_jsonb(old)->'created_at',
      'created_by', to_jsonb(old)->'created_by'));
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Audit log
-- ---------------------------------------------------------------------------
create table if not exists public.audit_log (
  id             bigint generated always as identity primary key,
  occurred_at    timestamptz not null default now(),
  actor_id       uuid,
  actor_email    text,
  actor_role     text,
  action         text not null,
  entity         text not null,
  record_id      text,
  old_values     jsonb,
  new_values     jsonb,
  changed_fields text[],
  summary        text,
  request_ip     text,
  user_agent     text,
  request_id     text
);

create index if not exists audit_log_occurred_idx on public.audit_log (occurred_at desc);
create index if not exists audit_log_entity_idx   on public.audit_log (entity, record_id);
create index if not exists audit_log_actor_idx    on public.audit_log (actor_id, occurred_at desc);
create index if not exists audit_log_action_idx   on public.audit_log (action);

comment on table public.audit_log is
  'Append-only institutional audit trail. Written by triggers and log_event(); never editable.';

-- Request context forwarded by PostgREST (Supabase) as the request.headers GUC.
create or replace function public.request_header(p_name text) returns text
language plpgsql stable as $$
begin
  return nullif(current_setting('request.headers', true), '')::jsonb ->> lower(p_name);
exception when others then
  return null;
end $$;

create or replace function public.write_audit(
  p_action text, p_entity text, p_record_id text,
  p_old jsonb, p_new jsonb, p_summary text default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_email text;
  v_role  text;
  v_changed text[];
begin
  if v_uid is not null then
    begin
      execute 'select email, role_key from public.profiles where id = $1'
        into v_email, v_role using v_uid;
    exception when undefined_table then null;
    end;
  end if;

  if p_old is not null and p_new is not null then
    select coalesce(array_agg(k order by k), '{}') into v_changed
    from (
      select key as k from jsonb_each(p_new)
      where p_old -> key is distinct from p_new -> key
        and key not in ('updated_at', 'updated_by')
    ) d;
  end if;

  insert into public.audit_log
    (actor_id, actor_email, actor_role, action, entity, record_id,
     old_values, new_values, changed_fields, summary,
     request_ip, user_agent, request_id)
  values
    (v_uid, v_email, v_role, p_action, p_entity, p_record_id,
     p_old, p_new, v_changed, p_summary,
     coalesce(split_part(public.request_header('x-forwarded-for'), ',', 1), public.request_header('x-real-ip')),
     public.request_header('user-agent'),
     public.request_header('x-request-id'));
end $$;

-- Row-level audit trigger. Classifies workflow transitions so that reports can
-- filter on approve / publish / reject instead of a generic "update".
create or replace function public.audit_row_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_action text;
  v_old_status text := v_old ->> 'status';
  v_new_status text := v_new ->> 'status';
begin
  if tg_op = 'INSERT' then
    v_action := 'create';
  elsif tg_op = 'DELETE' then
    v_action := 'delete';
  elsif (v_old ->> 'deleted_at') is null and (v_new ->> 'deleted_at') is not null then
    v_action := 'soft_delete';
  elsif (v_old ->> 'deleted_at') is not null and (v_new ->> 'deleted_at') is null then
    v_action := 'restore';
  elsif v_old_status is distinct from v_new_status then
    v_action := case
      when v_new_status = 'published' then 'publish'
      when v_old_status = 'published' then 'unpublish'
      when v_new_status = 'approved' then 'approve'
      when v_new_status in ('revision_required', 'rejected')
        or (v_old_status = 'under_review' and v_new_status = 'draft') then 'reject'
      when v_new_status in ('under_review', 'submitted') then 'submit'
      when v_new_status = 'archived' then 'archive'
      else 'status_change'
    end;
  elsif tg_table_name in ('role_permissions', 'roles')
     or (tg_table_name = 'profiles' and (
          v_old -> 'role_key' is distinct from v_new -> 'role_key'
       or v_old -> 'department_id' is distinct from v_new -> 'department_id'
       or v_old -> 'is_active' is distinct from v_new -> 'is_active')) then
    v_action := 'permission_change';
  else
    v_action := 'update';
  end if;

  if tg_table_name in ('role_permissions', 'roles') and tg_op <> 'UPDATE' then
    v_action := 'permission_change';
  end if;

  perform public.write_audit(
    v_action, tg_table_name,
    coalesce(v_new ->> 'id', v_old ->> 'id',
             concat_ws(':', coalesce(v_new, v_old) ->> 'role_key',
                            coalesce(v_new, v_old) ->> 'module_key',
                            coalesce(v_new, v_old) ->> 'action')),
    v_old, v_new, null);
  return coalesce(new, old);
end $$;

create or replace function public.attach_audit(p_table regclass) returns void
language plpgsql as $$
declare
  v_name text := (select relname from pg_class where oid = p_table);
begin
  execute format('drop trigger if exists zz_audit on %s', p_table);
  execute format(
    'create trigger zz_audit after insert or update or delete on %s
       for each row execute function public.audit_row_change()', p_table);
  perform v_name;
end $$;

-- Immutability guard
create or replace function public.audit_log_immutable() returns trigger
language plpgsql as $$
begin
  raise exception 'audit_log is append-only (attempted %)', tg_op
    using errcode = '42501';
end $$;

drop trigger if exists audit_log_no_update on public.audit_log;
create trigger audit_log_no_update before update or delete on public.audit_log
  for each row execute function public.audit_log_immutable();
drop trigger if exists audit_log_no_truncate on public.audit_log;
create trigger audit_log_no_truncate before truncate on public.audit_log
  for each statement execute function public.audit_log_immutable();

alter table public.audit_log enable row level security;
alter table public.audit_log force row level security;
-- SELECT policy is created in the RBAC migration (needs has_permission()).

-- Application-level events that do not change a row (sign-in, export, …).
-- The actor is always the caller: it cannot be spoofed.
create or replace function public.log_event(
  p_action text, p_entity text, p_record_id text default null, p_summary text default null
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_action not in ('login', 'logout', 'export', 'print', 'view_sensitive', 'password_reset') then
    raise exception 'event % is not loggable from the client', p_action using errcode = '22023';
  end if;
  perform public.write_audit(p_action, left(p_entity, 64), left(p_record_id, 128), null, null, left(p_summary, 500));
end $$;

revoke all on function public.write_audit(text, text, text, jsonb, jsonb, text) from public;
