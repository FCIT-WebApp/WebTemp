-- ============================================================================
-- 20261210130000 — Multiple roles per user, scoped assignments, account admin
-- ----------------------------------------------------------------------------
-- user_roles        one row per (user, role[, department]) assignment. A user's
--                   permissions in SQL are the UNION of all active assignments;
--                   each assignment can carry its own department scope.
-- roles.is_privileged
--                   privileged roles can only be granted by holders of
--                   security.manage_permissions; super_admin only by super_admin.
-- profiles.role_key becomes a derived "primary role" (kept for compatibility),
--                   maintained from user_roles and read-only for clients.
-- admin_user_directory()   user list with roles + last sign-in for admins.
-- ============================================================================

alter table public.roles add column if not exists is_privileged boolean not null default false;
update public.roles set is_privileged = true
 where key in ('super_admin', 'dean', 'vice_dean', 'faculty_admin', 'quality_manager');

create table if not exists public.user_roles (
  id            text primary key default gen_random_uuid()::text,
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  role_key      text not null references public.roles(key) on update cascade on delete cascade,
  department_id text references public.departments(id) on delete set null,
  is_primary    boolean not null default false,
  expires_at    timestamptz,
  granted_by    uuid references public.profiles(id) on delete set null,
  granted_at    timestamptz not null default now(),
  note          text
);
create unique index if not exists user_roles_unique
  on public.user_roles (profile_id, role_key, coalesce(department_id, ''));
create unique index if not exists user_roles_one_primary
  on public.user_roles (profile_id) where is_primary;
create index if not exists user_roles_role_idx on public.user_roles (role_key);

-- Existing single-role assignments become the primary assignment.
insert into public.user_roles (profile_id, role_key, is_primary)
select id, role_key, true from public.profiles p
where role_key is not null
  and not exists (select 1 from public.user_roles ur where ur.profile_id = p.id and ur.role_key = p.role_key);

-- ---------------------------------------------------------------------------
-- Permission helpers now evaluate every active assignment.
-- ---------------------------------------------------------------------------
create or replace function public.active_assignments()
returns table (role_key text, department_id text, is_primary boolean)
language sql stable security definer set search_path = public as $$
  select ur.role_key, coalesce(ur.department_id, p.department_id), ur.is_primary
  from public.user_roles ur
  join public.profiles p on p.id = ur.profile_id and p.is_active and p.deleted_at is null
  join public.roles r on r.key = ur.role_key and r.is_active
  where ur.profile_id = auth.uid()
    and (ur.expires_at is null or ur.expires_at > now())
$$;

create or replace function public.current_profile_role() returns text
language sql stable security definer set search_path = public as $$
  select role_key from public.active_assignments() order by is_primary desc, role_key limit 1
$$;

create or replace function public.has_permission(p_module text, p_action text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.active_assignments() a
    join public.role_permissions rp on rp.role_key = a.role_key
    where rp.module_key in (p_module, '*') and rp.action = p_action
  )
$$;

create or replace function public.can_access(
  p_module text, p_action text, p_department_id text default null, p_owner_id uuid default null
) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.active_assignments() a
    join public.role_permissions rp on rp.role_key = a.role_key
    where rp.module_key in (p_module, '*')
      and rp.action = p_action
      and (
        rp.scope = 'all'
        or (rp.scope = 'department' and p_department_id is not null and p_department_id = a.department_id)
        or (rp.scope = 'own' and p_owner_id is not null and p_owner_id = auth.uid())
      )
  )
$$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.active_assignments() where role_key = 'super_admin')
$$;

-- Effective permissions: my_permissions() keeps its signature (the union over
-- all assignments); my_role_permissions() reports them per assignment so the
-- app can build one workspace per role.
create or replace function public.my_permissions()
returns table (module_key text, action text, scope public.permission_scope)
language sql stable security definer set search_path = public as $$
  select distinct rp.module_key, rp.action, rp.scope
  from public.active_assignments() a
  join public.role_permissions rp on rp.role_key = a.role_key
$$;

create or replace function public.my_role_permissions()
returns table (role_key text, department_id text, is_primary boolean, module_key text, action text, scope public.permission_scope)
language sql stable security definer set search_path = public as $$
  select a.role_key, a.department_id, a.is_primary, rp.module_key, rp.action, rp.scope
  from public.active_assignments() a
  left join public.role_permissions rp on rp.role_key = a.role_key
$$;

-- ---------------------------------------------------------------------------
-- profiles.role_key mirrors the primary assignment (derived, read-only).
-- ---------------------------------------------------------------------------
create or replace function public.sync_primary_role() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_profile uuid := coalesce(new.profile_id, old.profile_id);
begin
  perform set_config('app.syncing_roles', 'on', true);
  update public.profiles p set role_key = (
    select ur.role_key from public.user_roles ur
    where ur.profile_id = v_profile and (ur.expires_at is null or ur.expires_at > now())
    order by ur.is_primary desc, ur.granted_at
    limit 1)
  where p.id = v_profile;
  perform set_config('app.syncing_roles', 'off', true);
  return null;
end $$;

drop trigger if exists zz_sync_primary on public.user_roles;
create trigger zz_sync_primary after insert or update or delete on public.user_roles
  for each row execute function public.sync_primary_role();

create or replace function public.protect_profile_privileges() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return new; -- trusted context (migrations, service role)
  end if;
  if new.role_key is distinct from old.role_key
     and coalesce(current_setting('app.syncing_roles', true), 'off') <> 'on' then
    raise exception 'Roles are assigned through user_roles' using errcode = '42501';
  end if;
  if new.department_id is distinct from old.department_id
     or new.is_active is distinct from old.is_active
     or new.email is distinct from old.email then
    if not (public.has_permission('users', 'edit') or public.has_permission('security', 'manage_permissions')) then
      raise exception 'Only user administrators can change department, e-mail or activation'
        using errcode = '42501';
    end if;
    if new.id = auth.uid() and new.is_active is distinct from old.is_active then
      raise exception 'Administrators cannot deactivate themselves' using errcode = '42501';
    end if;
    if new.is_active is distinct from old.is_active
       and exists (select 1 from public.user_roles ur join public.roles r on r.key = ur.role_key
                   where ur.profile_id = new.id and r.is_privileged)
       and not public.has_permission('security', 'manage_permissions') then
      raise exception 'Only security administrators can (de)activate holders of privileged roles'
        using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Assignment guard: who may grant or revoke which role.
-- ---------------------------------------------------------------------------
create or replace function public.user_roles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r public.user_roles := coalesce(new, old);
  v_priv boolean;
begin
  if auth.uid() is null then
    if tg_op = 'INSERT' then new.granted_at := coalesce(new.granted_at, now()); end if;
    return coalesce(new, old);
  end if;
  if r.profile_id = auth.uid() then
    raise exception 'You cannot change your own role assignments' using errcode = '42501';
  end if;
  select is_privileged into v_priv from public.roles where key = r.role_key;
  if r.role_key = 'super_admin' and not public.is_super_admin() then
    raise exception 'Only a system administrator can grant or revoke the system administrator role' using errcode = '42501';
  elsif coalesce(v_priv, false) and not public.has_permission('security', 'manage_permissions') then
    raise exception 'Granting privileged roles requires security.manage_permissions' using errcode = '42501';
  elsif not (public.has_permission('users', 'edit') or public.has_permission('security', 'manage_permissions')) then
    raise exception 'Assigning roles requires users.edit' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and (new.profile_id <> old.profile_id or new.role_key <> old.role_key) then
    raise exception 'Revoke the assignment and grant a new one instead' using errcode = '22023';
  end if;
  if tg_op = 'INSERT' then
    new.granted_by := auth.uid();
    new.granted_at := now();
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists a_guard on public.user_roles;
create trigger a_guard before insert or update or delete on public.user_roles
  for each row execute function public.user_roles_guard();

-- Audit every assignment change as a permission change.
create or replace function public.audit_user_roles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.write_audit('permission_change', 'user_roles', coalesce(new.id, old.id),
    case when tg_op <> 'INSERT' then to_jsonb(old) end,
    case when tg_op <> 'DELETE' then to_jsonb(new) end,
    case tg_op when 'INSERT' then 'Role granted' when 'DELETE' then 'Role revoked' else 'Role assignment changed' end);
  return null;
end $$;
drop trigger if exists zz_audit on public.user_roles;
create trigger zz_audit after insert or update or delete on public.user_roles
  for each row execute function public.audit_user_roles();

alter table public.user_roles enable row level security;
drop policy if exists user_roles_select on public.user_roles;
create policy user_roles_select on public.user_roles for select to authenticated
  using (profile_id = (select auth.uid())
         or public.has_permission('users', 'view') or public.has_permission('security', 'view'));
drop policy if exists user_roles_insert on public.user_roles;
create policy user_roles_insert on public.user_roles for insert to authenticated
  with check (public.has_permission('users', 'edit') or public.has_permission('security', 'manage_permissions'));
drop policy if exists user_roles_update on public.user_roles;
create policy user_roles_update on public.user_roles for update to authenticated
  using (public.has_permission('users', 'edit') or public.has_permission('security', 'manage_permissions'))
  with check (public.has_permission('users', 'edit') or public.has_permission('security', 'manage_permissions'));
drop policy if exists user_roles_delete on public.user_roles;
create policy user_roles_delete on public.user_roles for delete to authenticated
  using (public.has_permission('users', 'edit') or public.has_permission('security', 'manage_permissions'));

-- ---------------------------------------------------------------------------
-- Admin directory: profiles + assignments + last sign-in (auth.users).
-- ---------------------------------------------------------------------------
create or replace function public.admin_user_directory()
returns table (
  id uuid, email text, full_name_en text, full_name_ar text, department_id text, is_active boolean,
  roles jsonb, last_sign_in_at timestamptz, created_at timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.has_permission('users', 'view') or public.has_permission('security', 'view')) then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  return query
  select p.id, p.email, p.full_name_en, p.full_name_ar, p.department_id, p.is_active,
         coalesce((select jsonb_agg(jsonb_build_object('id', ur.id, 'role', ur.role_key, 'department_id', ur.department_id,
                                                       'is_primary', ur.is_primary, 'expires_at', ur.expires_at)
                                    order by ur.is_primary desc, ur.role_key)
                   from public.user_roles ur where ur.profile_id = p.id), '[]'::jsonb),
         u.last_sign_in_at, p.created_at
  from public.profiles p
  left join auth.users u on u.id = p.id
  where p.deleted_at is null
    and (public.can_access('users', 'view', p.department_id, p.id) or public.has_permission('security', 'view'))
  order by p.full_name_en;
end $$;

-- Notification links follow the path-based portal routes from V3.1.
create or replace function public.portal_link(p_portal text, p_page text, p_id text)
returns text language sql immutable as $$
  select '/portal/' || p_portal || '/' || p_page || case when p_id is null then '' else '?id=' || p_id end
$$;

-- ---------------------------------------------------------------------------
-- Deactivated accounts lose ALL database access immediately.
-- Ownership shortcuts in earlier policies (e.g. "responsible_id = auth.uid()")
-- do not consult the permission matrix, so a deactivated owner could still
-- read their own rows with a JWT issued before deactivation. A RESTRICTIVE
-- policy is ANDed with every permissive policy, closing that hole for every
-- RLS-protected table in one place. The public website reads as `anon`, which
-- this policy does not touch.
-- ---------------------------------------------------------------------------
create or replace function public.is_active_account() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and is_active and deleted_at is null)
$$;

create or replace function public.enforce_active_account(p_table regclass) returns void
language plpgsql security definer set search_path = public as $$
begin
  execute format('drop policy if exists active_account_only on %s', p_table);
  execute format($p$create policy active_account_only on %s as restrictive for all to authenticated
                    using ((select public.is_active_account())) with check ((select public.is_active_account()))$p$, p_table);
end $$;
revoke all on function public.enforce_active_account(regclass) from public, anon, authenticated;

do $$
declare t record;
begin
  for t in select format('%I.%I', schemaname, tablename) as fq
           from pg_tables
           where schemaname = 'public' and rowsecurity
  loop
    perform public.enforce_active_account(t.fq::regclass);
  end loop;
  perform public.enforce_active_account('storage.objects'::regclass);
end $$;

-- The signed-in caller's own account state, readable even when deactivated,
-- so the app can explain why access was refused instead of failing silently.
create or replace function public.my_account()
returns table (
  id uuid, email text, full_name_en text, full_name_ar text, title_en text, title_ar text,
  department_id text, is_active boolean, active_role_count integer
)
language sql stable security definer set search_path = public as $$
  select p.id, p.email, p.full_name_en, p.full_name_ar, p.title_en, p.title_ar, p.department_id,
         (p.is_active and p.deleted_at is null),
         (select count(*)::int from public.user_roles ur join public.roles r on r.key = ur.role_key and r.is_active
          where ur.profile_id = p.id and (ur.expires_at is null or ur.expires_at > now()))
  from public.profiles p
  where p.id = auth.uid()
$$;

-- Client-loggable session events now include workspace switches.
create or replace function public.log_event(
  p_action text, p_entity text, p_record_id text default null, p_summary text default null
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if p_action not in ('login', 'logout', 'export', 'print', 'view_sensitive', 'password_reset', 'workspace_switch') then
    raise exception 'event % is not loggable from the client', p_action using errcode = '22023';
  end if;
  perform public.write_audit(p_action, left(p_entity, 64), left(p_record_id, 128), null, null, left(p_summary, 500));
end $$;

-- Make one assignment the user's primary role (one statement for the UI; the
-- caller's own RLS and the user_roles guard apply to both updates).
create or replace function public.set_primary_role(p_assignment text) returns void
language plpgsql security invoker set search_path = public as $$
declare v_profile uuid;
begin
  select profile_id into v_profile from public.user_roles where id = p_assignment;
  if v_profile is null then
    raise exception 'assignment not found' using errcode = 'P0002';
  end if;
  update public.user_roles set is_primary = false where profile_id = v_profile and is_primary and id <> p_assignment;
  update public.user_roles set is_primary = true where id = p_assignment;
  if not found then
    raise exception 'permission denied' using errcode = '42501';
  end if;
end $$;

-- Notification links use the path-based, server-guarded portal routes:
-- '/portal#/quality/evidence?id=x' (V3 hash form) → '/portal/quality/review?id=x'.
create or replace function public.normalize_notification_link() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.link like '/portal#/%' then
    new.link := '/portal/' || substr(new.link, 10);
  end if;
  new.link := replace(new.link, '/portal/quality/evidence', '/portal/quality/review');
  new.link := replace(new.link, '/portal/operations/tasks', '/portal/dashboard');
  return new;
end $$;

drop trigger if exists a_normalize_link on public.notifications;
create trigger a_normalize_link before insert or update of link on public.notifications
  for each row execute function public.normalize_notification_link();

update public.notifications set link = link where link like '/portal#/%';
