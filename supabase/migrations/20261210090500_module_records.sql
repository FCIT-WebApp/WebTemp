-- ============================================================================
-- 20261210090500 — Transitional store for legacy portal modules
-- ----------------------------------------------------------------------------
-- V2 shipped ~45 managed collections. The V3 core domains (CMS, quality,
-- operations, identity) now have normalised tables. The remaining legacy
-- modules (journal, labs & equipment, forms & surveys builders, regulations
-- engine, research projects, internships, partnerships, …) persist here so
-- that every existing portal keeps working against the real database with
-- authentication, per-module RLS and the audit trail.
--
-- Each row is one record of one module. `module` must be a registered
-- permission module, so access is governed by the same role_permissions
-- matrix. Normalising each module into its own table is tracked in
-- docs/IMPLEMENTATION_STATUS.md.
-- ============================================================================

create table if not exists public.module_records (
  module        text not null references public.modules(key) on update cascade,
  id            text not null check (length(id) between 1 and 128),
  data          jsonb not null check (jsonb_typeof(data) = 'object'),
  department_id text references public.departments(id) on delete set null,
  owner_id      uuid references public.profiles(id) on delete set null,
  status        text,
  is_public     boolean not null default false,
  created_at    timestamptz not null default now(),
  created_by    uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at    timestamptz not null default now(),
  updated_by    uuid references public.profiles(id) on delete set null,
  deleted_at    timestamptz,
  primary key (module, id),
  constraint module_records_not_wildcard check (module <> '*')
);
create index if not exists module_records_module_idx on public.module_records (module, updated_at desc) where deleted_at is null;
create index if not exists module_records_dept_idx on public.module_records (module, department_id);
create index if not exists module_records_data_gin on public.module_records using gin (data jsonb_path_ops);

drop trigger if exists a_updated on public.module_records;
create trigger a_updated before update on public.module_records
  for each row execute function public.set_updated_at();

-- Audit with a composite record id (module:id).
create or replace function public.audit_module_record() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_action text;
begin
  v_action := case
    when tg_op = 'INSERT' then 'create'
    when tg_op = 'DELETE' then 'delete'
    when old.deleted_at is null and new.deleted_at is not null then 'soft_delete'
    when old.deleted_at is not null and new.deleted_at is null then 'restore'
    when old.status is distinct from new.status and new.status in ('approved', 'published') then
      case when new.status = 'published' then 'publish' else 'approve' end
    when old.status is distinct from new.status and new.status = 'rejected' then 'reject'
    else 'update' end;
  perform public.write_audit(v_action, 'module:' || coalesce(new.module, old.module),
                             coalesce(new.id, old.id), v_old, v_new, null);
  return coalesce(new, old);
end $$;
drop trigger if exists zz_audit on public.module_records;
create trigger zz_audit after insert or update or delete on public.module_records
  for each row execute function public.audit_module_record();

-- Approve / reject status changes need the approve permission of the module.
create or replace function public.module_record_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'UPDATE' then
    new.module := old.module; new.id := old.id;
    new.created_by := old.created_by; new.created_at := old.created_at;
  end if;
  if (tg_op = 'INSERT' and new.status in ('approved', 'rejected', 'published'))
     or (tg_op = 'UPDATE' and new.status is distinct from old.status and new.status in ('approved', 'rejected')) then
    if not public.can_access(new.module, 'approve', new.department_id, new.owner_id) then
      raise exception 'Approving or rejecting requires the approve permission' using errcode = '42501';
    end if;
  end if;
  if (tg_op = 'INSERT' and new.status = 'published')
     or (tg_op = 'UPDATE' and new.status is distinct from old.status and (new.status = 'published' or old.status = 'published')) then
    if not public.can_access(new.module, 'publish', new.department_id, new.owner_id) then
      raise exception 'Publishing requires the publish permission' using errcode = '42501';
    end if;
  end if;
  if tg_op = 'UPDATE' and new.data is distinct from old.data
     and not public.can_access(new.module, 'edit', new.department_id, new.owner_id) then
    raise exception 'Editing this record requires the edit permission' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and new.is_public and not old.is_public
     and not public.can_access(new.module, 'publish', new.department_id, new.owner_id) then
    raise exception 'Making a record public requires the publish permission' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists a0_guard on public.module_records;
create trigger a0_guard before insert or update on public.module_records
  for each row execute function public.module_record_guard();

alter table public.module_records enable row level security;

drop policy if exists module_records_public_select on public.module_records;
create policy module_records_public_select on public.module_records for select to anon, authenticated
  using (is_public and deleted_at is null);

drop policy if exists module_records_select on public.module_records;
create policy module_records_select on public.module_records for select to authenticated
  using ((public.can_access(module, 'view', department_id, owner_id) or owner_id = (select auth.uid()))
         and (deleted_at is null or public.can_access(module, 'delete', department_id, owner_id)));

drop policy if exists module_records_insert on public.module_records;
create policy module_records_insert on public.module_records for insert to authenticated
  with check (public.can_access(module, 'create', department_id, owner_id));

drop policy if exists module_records_update on public.module_records;
create policy module_records_update on public.module_records for update to authenticated
  using (public.can_access(module, 'edit', department_id, owner_id)
      or public.can_access(module, 'approve', department_id, owner_id)
      or public.can_access(module, 'delete', department_id, owner_id))
  with check (public.can_access(module, 'edit', department_id, owner_id)
      or public.can_access(module, 'approve', department_id, owner_id)
      or public.can_access(module, 'delete', department_id, owner_id));

drop policy if exists module_records_delete on public.module_records;
create policy module_records_delete on public.module_records for delete to authenticated
  using (public.can_access(module, 'delete', department_id, owner_id));
