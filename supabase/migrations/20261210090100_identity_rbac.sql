-- ============================================================================
-- 20261210090100 — Identity, departments and configurable RBAC
-- ----------------------------------------------------------------------------
-- roles              configurable role catalogue (no enum: add roles as data)
-- modules            permission-managed modules (collection / table groups)
-- permission_actions view, create, edit, delete, approve, publish, export,
--                    manage_permissions
-- role_permissions   (role, module, action, scope)  scope = all | department | own
-- departments        academic departments (public content, workflow-managed)
-- profiles           1:1 with auth.users; role + department assignment
--
-- Helper functions (SECURITY DEFINER, stable) used by every RLS policy:
--   current_profile_role(), current_department_id(), is_super_admin(),
--   has_permission(module, action)            any scope
--   can_access(module, action, dept, owner)   scope-aware
-- ============================================================================

create table if not exists public.permission_actions (
  key text primary key,
  sort_order int not null default 0
);

insert into public.permission_actions (key, sort_order) values
  ('view', 1), ('create', 2), ('edit', 3), ('delete', 4),
  ('approve', 5), ('publish', 6), ('export', 7), ('manage_permissions', 8)
on conflict (key) do nothing;

create table if not exists public.modules (
  key        text primary key check (key = '*' or key ~ '^[a-z][a-z0-9_]{1,48}$'),
  name_en    text not null,
  name_ar    text not null,
  category   text not null default 'general',
  sort_order int  not null default 100
);

create table if not exists public.roles (
  key            text primary key check (key ~ '^[a-z][a-z0-9_]{1,40}$'),
  name_en        text not null,
  name_ar        text not null,
  description_en text,
  description_ar text,
  rank           int not null default 100,
  is_system      boolean not null default false,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.role_permissions (
  role_key   text not null references public.roles(key) on update cascade on delete cascade,
  module_key text not null references public.modules(key) on update cascade on delete cascade,
  action     text not null references public.permission_actions(key),
  scope      public.permission_scope not null default 'all',
  primary key (role_key, module_key, action)
);
create index if not exists role_permissions_module_idx on public.role_permissions (module_key, action);

-- ---------------------------------------------------------------------------
-- Departments (also public website content → workflow columns)
-- ---------------------------------------------------------------------------
create table if not exists public.departments (
  id              text primary key default gen_random_uuid()::text,
  slug            text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  code            text unique,
  name_en         text not null check (length(trim(name_en)) > 0),
  name_ar         text not null check (length(trim(name_ar)) > 0),
  summary_en      text,
  summary_ar      text,
  description_en  text,
  description_ar  text,
  head_profile_id uuid,
  image_url       text,
  sort_order      int not null default 0,
  verification    text not null default 'pending_approval' check (verification in ('verified', 'pending_approval')),
  source_url      text,
  status          public.content_status not null default 'draft',
  publish_at      timestamptz,
  expires_at      timestamptz,
  submitted_at    timestamptz, submitted_by uuid,
  reviewed_at     timestamptz, reviewed_by  uuid, review_note text,
  approved_at     timestamptz, approved_by  uuid,
  published_at    timestamptz, published_by uuid,
  attributes      jsonb not null default '{}',
  created_at      timestamptz not null default now(),
  created_by      uuid default auth.uid(),
  updated_at      timestamptz not null default now(),
  updated_by      uuid,
  deleted_at      timestamptz
);

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text not null unique,
  full_name_en  text not null default '',
  full_name_ar  text not null default '',
  title_en      text,
  title_ar      text,
  role_key      text references public.roles(key) on update cascade on delete set null,
  department_id text references public.departments(id) on delete set null,
  phone         text,
  avatar_url    text,
  locale        text not null default 'ar' check (locale in ('ar', 'en')),
  is_active     boolean not null default true,
  attributes    jsonb not null default '{}',
  created_at    timestamptz not null default now(),
  created_by    uuid,
  updated_at    timestamptz not null default now(),
  updated_by    uuid,
  deleted_at    timestamptz
);
create index if not exists profiles_role_idx on public.profiles (role_key);
create index if not exists profiles_department_idx on public.profiles (department_id);

alter table public.departments
  drop constraint if exists departments_head_profile_fk,
  add constraint departments_head_profile_fk
    foreign key (head_profile_id) references public.profiles(id) on delete set null;

-- New auth users get a profile with NO role (least privilege). An administrator
-- assigns the role; self sign-up therefore grants nothing.
create or replace function public.handle_new_auth_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name_en, full_name_ar)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name_en', new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'full_name_ar', '')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- ---------------------------------------------------------------------------
-- Permission helpers
-- ---------------------------------------------------------------------------
create or replace function public.current_profile_role() returns text
language sql stable security definer set search_path = public as $$
  select p.role_key
  from public.profiles p
  join public.roles r on r.key = p.role_key and r.is_active
  where p.id = auth.uid() and p.is_active and p.deleted_at is null
$$;

create or replace function public.current_department_id() returns text
language sql stable security definer set search_path = public as $$
  select department_id from public.profiles
  where id = auth.uid() and is_active and deleted_at is null
$$;

create or replace function public.has_permission(p_module text, p_action text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.profiles p
    join public.roles r on r.key = p.role_key and r.is_active
    join public.role_permissions rp on rp.role_key = p.role_key
    where p.id = auth.uid() and p.is_active and p.deleted_at is null
      and rp.module_key in (p_module, '*')
      and rp.action = p_action
  )
$$;

create or replace function public.can_access(
  p_module text, p_action text, p_department_id text default null, p_owner_id uuid default null
) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.profiles p
    join public.roles r on r.key = p.role_key and r.is_active
    join public.role_permissions rp on rp.role_key = p.role_key
    where p.id = auth.uid() and p.is_active and p.deleted_at is null
      and rp.module_key in (p_module, '*')
      and rp.action = p_action
      and (
        rp.scope = 'all'
        or (rp.scope = 'department' and p_department_id is not null and p_department_id = p.department_id)
        or (rp.scope = 'own' and p_owner_id is not null and p_owner_id = p.id)
      )
  )
$$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.current_profile_role() = 'super_admin'
$$;

-- Effective permissions of the caller — consumed by the app to render the UI
-- (the server and the database still enforce independently).
create or replace function public.my_permissions()
returns table (module_key text, action text, scope public.permission_scope)
language sql stable security definer set search_path = public as $$
  select rp.module_key, rp.action, rp.scope
  from public.profiles p
  join public.roles r on r.key = p.role_key and r.is_active
  join public.role_permissions rp on rp.role_key = p.role_key
  where p.id = auth.uid() and p.is_active and p.deleted_at is null
$$;

-- ---------------------------------------------------------------------------
-- Guards
-- ---------------------------------------------------------------------------
-- Users may edit their own name/title/avatar but never their role, department
-- or activation state. Only holders of security.manage_permissions may, and
-- nobody may change their own role (self-lock guard).
create or replace function public.protect_profile_privileges() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return new; -- trusted context (migrations, service role)
  end if;
  if new.role_key is distinct from old.role_key
     or new.department_id is distinct from old.department_id
     or new.is_active is distinct from old.is_active
     or new.email is distinct from old.email then
    if not public.has_permission('security', 'manage_permissions') then
      raise exception 'Only security administrators can change role, department, e-mail or activation'
        using errcode = '42501';
    end if;
    if new.id = auth.uid() and (new.role_key is distinct from old.role_key or new.is_active is distinct from old.is_active) then
      raise exception 'Administrators cannot change their own role or deactivate themselves'
        using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_privileges();

-- The super-admin wildcard can never be removed (prevents total lock-out).
create or replace function public.protect_superadmin_grant() returns trigger
language plpgsql as $$
begin
  if old.role_key = 'super_admin' and old.module_key = '*' then
    raise exception 'The super_admin wildcard grant is protected' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists role_permissions_protect on public.role_permissions;
create trigger role_permissions_protect before update or delete on public.role_permissions
  for each row execute function public.protect_superadmin_grant();

create or replace function public.protect_system_roles() returns trigger
language plpgsql as $$
begin
  if old.is_system and (tg_op = 'DELETE' or new.key <> old.key or not new.is_active) then
    raise exception 'System role % cannot be deleted, renamed or deactivated', old.key
      using errcode = '42501';
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists roles_protect on public.roles;
create trigger roles_protect before update or delete on public.roles
  for each row execute function public.protect_system_roles();

-- Timestamps
drop trigger if exists roles_updated on public.roles;
create trigger roles_updated before update on public.roles
  for each row execute function public.set_updated_at();
drop trigger if exists profiles_updated on public.profiles;
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- Audit
select public.attach_audit('public.roles');
select public.attach_audit('public.role_permissions');
select public.attach_audit('public.profiles');
select public.attach_audit('public.departments');

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.permission_actions enable row level security;
alter table public.modules            enable row level security;
alter table public.roles              enable row level security;
alter table public.role_permissions   enable row level security;
alter table public.profiles           enable row level security;
alter table public.departments        enable row level security;

-- Reference catalogues: readable by signed-in users; writable by security admins.
drop policy if exists permission_actions_select on public.permission_actions;
create policy permission_actions_select on public.permission_actions
  for select to authenticated using (true);

drop policy if exists modules_select on public.modules;
create policy modules_select on public.modules for select to authenticated using (true);
drop policy if exists modules_insert on public.modules;
create policy modules_insert on public.modules for insert to authenticated
  with check (public.has_permission('security', 'manage_permissions'));

drop policy if exists roles_select on public.roles;
create policy roles_select on public.roles for select to authenticated using (true);
drop policy if exists roles_insert on public.roles;
create policy roles_insert on public.roles for insert to authenticated
  with check (public.has_permission('security', 'manage_permissions'));
drop policy if exists roles_update on public.roles;
create policy roles_update on public.roles for update to authenticated
  using (public.has_permission('security', 'manage_permissions'))
  with check (public.has_permission('security', 'manage_permissions'));
drop policy if exists roles_delete on public.roles;
create policy roles_delete on public.roles for delete to authenticated
  using (public.has_permission('security', 'manage_permissions'));

drop policy if exists role_permissions_select on public.role_permissions;
create policy role_permissions_select on public.role_permissions for select to authenticated
  using (role_key = public.current_profile_role() or public.has_permission('security', 'view'));
drop policy if exists role_permissions_insert on public.role_permissions;
create policy role_permissions_insert on public.role_permissions for insert to authenticated
  with check (public.has_permission('security', 'manage_permissions'));
drop policy if exists role_permissions_update on public.role_permissions;
create policy role_permissions_update on public.role_permissions for update to authenticated
  using (public.has_permission('security', 'manage_permissions'))
  with check (public.has_permission('security', 'manage_permissions'));
drop policy if exists role_permissions_delete on public.role_permissions;
create policy role_permissions_delete on public.role_permissions for delete to authenticated
  using (public.has_permission('security', 'manage_permissions'));

-- Profiles: own row, or user administrators (department-scoped if so granted).
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or public.can_access('users', 'view', department_id, id)
  );
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.can_access('users', 'edit', department_id, id))
  with check (id = (select auth.uid()) or public.can_access('users', 'edit', department_id, id));
-- INSERT happens through the auth trigger; DELETE through auth.users cascade.

-- Audit log read access (table created in the previous migration).
drop policy if exists audit_log_select on public.audit_log;
create policy audit_log_select on public.audit_log for select to authenticated
  using (public.has_permission('audit', 'view'));

-- Departments: policies are created with the other content tables in the CMS
-- migration (shared workflow helpers).
