-- ============================================================================
-- 20261210090200 — Content management (public website) with publishing workflow
-- ----------------------------------------------------------------------------
-- Workflow:  draft → under_review → approved → published   (+ archived)
--   draft        → under_review   edit
--   under_review → draft          approve (return) or edit (withdraw)
--   under_review → approved       approve
--   under_review → published      approve + publish (one-step "approve & publish")
--   approved     → published      publish
--   approved     → draft          approve
--   published    → approved       publish (unpublish)
--   * (not published) → archived  delete
--   archived     → draft          edit
-- Editing content of an approved record requires approve; of a published
-- record requires publish. Workflow stamps (submitted/reviewed/approved/
-- published by/at) are written by the trigger and cannot be forged.
--
-- Public visibility (anon + everyone):
--   status = 'published' AND deleted_at IS NULL
--   AND (publish_at IS NULL OR publish_at <= now())      ← scheduling
--   AND (expires_at IS NULL OR expires_at  > now())
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.add_workflow_columns(p_table regclass) returns void
language plpgsql as $$
begin
  execute format($f$
    alter table %s
      add column if not exists status       public.content_status not null default 'draft',
      add column if not exists publish_at   timestamptz,
      add column if not exists expires_at   timestamptz,
      add column if not exists submitted_at timestamptz,
      add column if not exists submitted_by uuid references public.profiles(id) on delete set null,
      add column if not exists reviewed_at  timestamptz,
      add column if not exists reviewed_by  uuid references public.profiles(id) on delete set null,
      add column if not exists review_note  text,
      add column if not exists approved_at  timestamptz,
      add column if not exists approved_by  uuid references public.profiles(id) on delete set null,
      add column if not exists published_at timestamptz,
      add column if not exists published_by uuid references public.profiles(id) on delete set null,
      add column if not exists attributes   jsonb not null default '{}',
      add column if not exists created_at   timestamptz not null default now(),
      add column if not exists created_by   uuid default auth.uid() references public.profiles(id) on delete set null,
      add column if not exists updated_at   timestamptz not null default now(),
      add column if not exists updated_by   uuid references public.profiles(id) on delete set null,
      add column if not exists deleted_at   timestamptz
  $f$, p_table);
  execute format('create index if not exists %s on %s (status, publish_at) where deleted_at is null',
                 replace(p_table::text, 'public.', '') || '_status_idx', p_table);
end $$;

create or replace function public.is_publicly_visible(
  p_status public.content_status, p_deleted timestamptz, p_publish_at timestamptz, p_expires_at timestamptz
) returns boolean
language sql stable as $$
  select p_status = 'published'
     and p_deleted is null
     and (p_publish_at is null or p_publish_at <= now())
     and (p_expires_at is null or p_expires_at > now())
$$;

create or replace function public.content_workflow_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  m        text := tg_argv[0];
  uid      uuid := auth.uid();
  j_new    jsonb := to_jsonb(new);
  j_old    jsonb;
  dept     text := j_new ->> 'department_id';
  owner_id uuid;
  from_s   text;
  to_s     text := j_new ->> 'status';
  wf_cols  text[] := array[
    'status', 'publish_at', 'expires_at', 'submitted_at', 'submitted_by', 'reviewed_at',
    'reviewed_by', 'review_note', 'approved_at', 'approved_by', 'published_at', 'published_by',
    'created_at', 'created_by', 'updated_at', 'updated_by', 'deleted_at'];
  stamp_cols text[] := array[
    'submitted_at', 'submitted_by', 'reviewed_at', 'reviewed_by', 'approved_at', 'approved_by',
    'published_at', 'published_by', 'created_at', 'created_by'];
  base  jsonb := '{}';
  stamp jsonb := '{}';
  c text;
begin
  if uid is null then
    if current_user in ('anon', 'authenticated') then
      raise exception 'authentication required' using errcode = '42501';
    end if;
    return new; -- trusted context: migrations, seeds, service role
  end if;

  if tg_op = 'INSERT' then
    if to_s = 'archived' then
      raise exception 'New content cannot be created as archived' using errcode = '22023';
    elsif to_s = 'approved' and not public.can_access(m, 'approve', dept, uid) then
      raise exception 'Creating approved content requires the approve permission' using errcode = '42501';
    elsif to_s = 'published' and not (public.can_access(m, 'approve', dept, uid) and public.can_access(m, 'publish', dept, uid)) then
      raise exception 'Publishing directly requires approve and publish permissions' using errcode = '42501';
    end if;
    stamp := jsonb_build_object(
      'created_by', uid, 'created_at', now(), 'updated_by', uid, 'updated_at', now(),
      'submitted_by', null, 'submitted_at', null, 'reviewed_by', null, 'reviewed_at', null,
      'approved_by', null, 'approved_at', null, 'published_by', null, 'published_at', null,
      'deleted_at', null);
    if to_s = 'under_review' then
      stamp := stamp || jsonb_build_object('submitted_by', uid, 'submitted_at', now());
    end if;
    if to_s in ('approved', 'published') then
      stamp := stamp || jsonb_build_object('approved_by', uid, 'approved_at', now(),
                                           'reviewed_by', uid, 'reviewed_at', now());
    end if;
    if to_s = 'published' then
      stamp := stamp || jsonb_build_object('published_by', uid, 'published_at', now());
    end if;
    new := jsonb_populate_record(new, stamp);
    return new;
  end if;

  -- UPDATE -------------------------------------------------------------------
  j_old    := to_jsonb(old);
  owner_id := nullif(j_old ->> 'created_by', '')::uuid;
  dept     := coalesce(j_old ->> 'department_id', dept);
  from_s   := j_old ->> 'status';

  if (j_new ->> 'department_id') is distinct from (j_old ->> 'department_id')
     and not public.can_access(m, 'edit', j_new ->> 'department_id', owner_id) then
    raise exception 'You cannot move this record to that department' using errcode = '42501';
  end if;

  if (j_old ->> 'deleted_at') is distinct from (j_new ->> 'deleted_at')
     and not public.can_access(m, 'delete', dept, owner_id) then
    raise exception 'Deleting or restoring requires the delete permission' using errcode = '42501';
  end if;

  if from_s is distinct from to_s then
    if not (
         (from_s = 'draft'        and to_s = 'under_review' and public.can_access(m, 'edit', dept, owner_id))
      or (from_s = 'under_review' and to_s = 'draft'        and (public.can_access(m, 'approve', dept, owner_id) or public.can_access(m, 'edit', dept, owner_id)))
      or (from_s = 'under_review' and to_s = 'approved'     and public.can_access(m, 'approve', dept, owner_id))
      or (from_s = 'under_review' and to_s = 'published'    and public.can_access(m, 'approve', dept, owner_id) and public.can_access(m, 'publish', dept, owner_id))
      or (from_s = 'approved'     and to_s = 'published'    and public.can_access(m, 'publish', dept, owner_id))
      or (from_s = 'approved'     and to_s = 'draft'        and public.can_access(m, 'approve', dept, owner_id))
      or (from_s = 'published'    and to_s = 'approved'     and public.can_access(m, 'publish', dept, owner_id))
      or (from_s <> 'published'   and to_s = 'archived'     and public.can_access(m, 'delete', dept, owner_id))
      or (from_s = 'archived'     and to_s = 'draft'        and public.can_access(m, 'edit', dept, owner_id))
    ) then
      raise exception 'Workflow transition % -> % is not allowed for your role', from_s, to_s
        using errcode = '42501';
    end if;

    if to_s = 'under_review' then
      stamp := jsonb_build_object('submitted_by', uid, 'submitted_at', now());
    elsif from_s = 'under_review' and to_s = 'draft' then
      stamp := jsonb_build_object('reviewed_by', uid, 'reviewed_at', now());
    elsif to_s = 'approved' and from_s = 'under_review' then
      stamp := jsonb_build_object('reviewed_by', uid, 'reviewed_at', now(),
                                  'approved_by', uid, 'approved_at', now());
    elsif to_s = 'published' then
      stamp := jsonb_build_object('published_by', uid, 'published_at', now());
      if from_s = 'under_review' then
        stamp := stamp || jsonb_build_object('reviewed_by', uid, 'reviewed_at', now(),
                                             'approved_by', uid, 'approved_at', now());
      end if;
    end if;
  end if;

  if (j_new - wf_cols) is distinct from (j_old - wf_cols) then
    if from_s = 'archived' then
      raise exception 'Restore the record before editing it' using errcode = '42501';
    elsif from_s = 'approved' and not public.can_access(m, 'approve', dept, owner_id) then
      raise exception 'Editing approved content requires the approve permission' using errcode = '42501';
    elsif from_s = 'published' and not public.can_access(m, 'publish', dept, owner_id) then
      raise exception 'Editing published content requires the publish permission' using errcode = '42501';
    elsif from_s in ('draft', 'under_review') and not public.can_access(m, 'edit', dept, owner_id) then
      raise exception 'You do not have permission to edit this content' using errcode = '42501';
    end if;
  end if;

  -- Workflow stamps are trigger-owned: restore old values, then apply stamps.
  foreach c in array stamp_cols loop
    base := base || jsonb_build_object(c, j_old -> c);
  end loop;
  new := jsonb_populate_record(new, base || stamp || jsonb_build_object('updated_by', uid, 'updated_at', now()));
  return new;
end $$;

-- Creates triggers + per-operation RLS policies for a workflow-managed table.
create or replace function public.secure_content_table(p_table regclass, p_module text, p_has_department boolean)
returns void
language plpgsql as $$
declare
  t    text := replace(p_table::text, 'public.', '');
  dept text := case when p_has_department then 'department_id' else 'null::text' end;
begin
  execute format('drop trigger if exists a_workflow on %s', p_table);
  execute format('create trigger a_workflow before insert or update on %s
                    for each row execute function public.content_workflow_guard(%L)', p_table, p_module);
  perform public.attach_audit(p_table);

  execute format('alter table %s enable row level security', p_table);

  execute format('drop policy if exists %I on %s', t || '_public_select', p_table);
  execute format($p$create policy %I on %s for select to anon, authenticated
                    using (public.is_publicly_visible(status, deleted_at, publish_at, expires_at))$p$,
                 t || '_public_select', p_table);

  execute format('drop policy if exists %I on %s', t || '_staff_select', p_table);
  execute format($p$create policy %I on %s for select to authenticated
                    using (public.can_access(%L, 'view', %s, created_by)
                           and (deleted_at is null or public.can_access(%L, 'delete', %s, created_by)))$p$,
                 t || '_staff_select', p_table, p_module, dept, p_module, dept);

  execute format('drop policy if exists %I on %s', t || '_insert', p_table);
  execute format($p$create policy %I on %s for insert to authenticated
                    with check (public.can_access(%L, 'create', %s, created_by))$p$,
                 t || '_insert', p_table, p_module, dept);

  execute format('drop policy if exists %I on %s', t || '_update', p_table);
  execute format($p$create policy %1$I on %2$s for update to authenticated
                    using (public.can_access(%3$L, 'edit', %4$s, created_by)
                        or public.can_access(%3$L, 'approve', %4$s, created_by)
                        or public.can_access(%3$L, 'publish', %4$s, created_by)
                        or public.can_access(%3$L, 'delete', %4$s, created_by))
                    with check (public.can_access(%3$L, 'edit', %4$s, created_by)
                        or public.can_access(%3$L, 'approve', %4$s, created_by)
                        or public.can_access(%3$L, 'publish', %4$s, created_by)
                        or public.can_access(%3$L, 'delete', %4$s, created_by))$p$,
                 t || '_update', p_table, p_module, dept);

  -- Hard delete only for drafts or archived records (published content must
  -- be unpublished and archived first).
  execute format('drop policy if exists %I on %s', t || '_delete', p_table);
  execute format($p$create policy %I on %s for delete to authenticated
                    using (status in ('draft', 'archived')
                           and public.can_access(%L, 'delete', %s, created_by))$p$,
                 t || '_delete', p_table, p_module, dept);
end $$;

-- ---------------------------------------------------------------------------
-- Departments (table created in the identity migration)
-- ---------------------------------------------------------------------------
select public.secure_content_table('public.departments', 'departments', false);

-- ---------------------------------------------------------------------------
-- Academic programmes
-- ---------------------------------------------------------------------------
create table if not exists public.academic_programs (
  id             text primary key default gen_random_uuid()::text,
  slug           text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  department_id  text references public.departments(id) on delete set null,
  degree_level   text not null check (degree_level in ('bachelor', 'diploma', 'master', 'phd')),
  name_en        text not null check (length(trim(name_en)) > 0),
  name_ar        text not null check (length(trim(name_ar)) > 0),
  summary_en     text, summary_ar text,
  description_en text, description_ar text,
  credit_hours   int check (credit_hours is null or credit_hours between 1 and 400),
  duration_years numeric(3,1) check (duration_years is null or duration_years between 0.5 and 10),
  language_of_instruction text,
  tracks         jsonb not null default '[]',
  career_paths   jsonb not null default '[]',
  image_url      text,
  sort_order     int not null default 0,
  verification   text not null default 'pending_approval' check (verification in ('verified', 'pending_approval')),
  source_url     text
);
select public.add_workflow_columns('public.academic_programs');
select public.secure_content_table('public.academic_programs', 'programs', true);
create index if not exists academic_programs_department_idx on public.academic_programs (department_id);

-- ---------------------------------------------------------------------------
-- Faculty profiles (public directory) — "own" scope lets members edit their
-- own profile, which then goes through review before publication.
-- ---------------------------------------------------------------------------
create table if not exists public.faculty_profiles (
  id             text primary key default gen_random_uuid()::text,
  profile_id     uuid unique references public.profiles(id) on delete set null,
  department_id  text references public.departments(id) on delete set null,
  full_name_en   text not null check (length(trim(full_name_en)) > 0),
  full_name_ar   text not null check (length(trim(full_name_ar)) > 0),
  academic_rank  text not null default 'lecturer'
                 check (academic_rank in ('professor', 'associate_professor', 'assistant_professor',
                                          'lecturer', 'assistant_lecturer', 'teaching_assistant', 'other')),
  position_en    text, position_ar text,
  email          text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  research_interests_en text, research_interests_ar text,
  bio_en         text, bio_ar text,
  photo_url      text,
  scholar_url    text,
  orcid          text check (orcid is null or orcid ~ '^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$'),
  is_leadership  boolean not null default false,
  sort_order     int not null default 0
);
select public.add_workflow_columns('public.faculty_profiles');
select public.secure_content_table('public.faculty_profiles', 'staff_members', true);
create index if not exists faculty_profiles_department_idx on public.faculty_profiles (department_id);

-- ---------------------------------------------------------------------------
-- Pages (About, Identity, Vision & Mission, Dean's message, Quality, …)
-- ---------------------------------------------------------------------------
create table if not exists public.cms_pages (
  id            text primary key default gen_random_uuid()::text,
  slug          text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  title_en      text not null, title_ar text not null,
  summary_en    text, summary_ar text,
  body_en       text, body_ar text,
  sections      jsonb not null default '[]',
  hero_image_url text,
  seo_title_en  text, seo_title_ar text,
  seo_description_en text, seo_description_ar text,
  verification  text not null default 'pending_approval' check (verification in ('verified', 'pending_approval')),
  source_url    text
);
select public.add_workflow_columns('public.cms_pages');
select public.secure_content_table('public.cms_pages', 'pages', false);

-- ---------------------------------------------------------------------------
-- Homepage hero slides
-- ---------------------------------------------------------------------------
create table if not exists public.cms_hero_slides (
  id          text primary key default gen_random_uuid()::text,
  title_en    text not null, title_ar text not null,
  subtitle_en text, subtitle_ar text,
  image_url   text not null,
  image_alt_en text, image_alt_ar text,
  cta_label_en text, cta_label_ar text,
  cta_href    text check (cta_href is null or cta_href ~ '^(/|https://)'),
  sort_order  int not null default 0
);
select public.add_workflow_columns('public.cms_hero_slides');
select public.secure_content_table('public.cms_hero_slides', 'hero_slides', false);

-- ---------------------------------------------------------------------------
-- News categories (no workflow; managed reference list)
-- ---------------------------------------------------------------------------
create table if not exists public.cms_categories (
  id         text primary key default gen_random_uuid()::text,
  slug       text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  name_en    text not null, name_ar text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);
drop trigger if exists cms_categories_updated on public.cms_categories;
create trigger cms_categories_updated before update on public.cms_categories
  for each row execute function public.set_updated_at();
select public.attach_audit('public.cms_categories');
alter table public.cms_categories enable row level security;
drop policy if exists cms_categories_select on public.cms_categories;
create policy cms_categories_select on public.cms_categories for select to anon, authenticated using (true);
drop policy if exists cms_categories_insert on public.cms_categories;
create policy cms_categories_insert on public.cms_categories for insert to authenticated
  with check (public.has_permission('blog_categories', 'create'));
drop policy if exists cms_categories_update on public.cms_categories;
create policy cms_categories_update on public.cms_categories for update to authenticated
  using (public.has_permission('blog_categories', 'edit'))
  with check (public.has_permission('blog_categories', 'edit'));
drop policy if exists cms_categories_delete on public.cms_categories;
create policy cms_categories_delete on public.cms_categories for delete to authenticated
  using (public.has_permission('blog_categories', 'delete'));

-- ---------------------------------------------------------------------------
-- News
-- ---------------------------------------------------------------------------
create table if not exists public.cms_news (
  id              text primary key default gen_random_uuid()::text,
  slug            text not null unique check (slug ~ '^[a-z0-9-]{2,120}$'),
  category_id     text references public.cms_categories(id) on delete set null,
  department_id   text references public.departments(id) on delete set null,
  title_en        text not null, title_ar text not null,
  excerpt_en      text, excerpt_ar text,
  body_en         text, body_ar text,
  cover_image_url text,
  cover_alt_en    text, cover_alt_ar text,
  author_name     text,
  tags            text[] not null default '{}',
  is_featured     boolean not null default false,
  published_on    date
);
select public.add_workflow_columns('public.cms_news');
select public.secure_content_table('public.cms_news', 'news', true);
create index if not exists cms_news_published_on_idx on public.cms_news (published_on desc) where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Events
-- ---------------------------------------------------------------------------
create table if not exists public.cms_events (
  id               text primary key default gen_random_uuid()::text,
  slug             text not null unique check (slug ~ '^[a-z0-9-]{2,120}$'),
  department_id    text references public.departments(id) on delete set null,
  title_en         text not null, title_ar text not null,
  description_en   text, description_ar text,
  location_en      text, location_ar text,
  starts_at        timestamptz not null,
  ends_at          timestamptz,
  kind             text not null default 'event' check (kind in ('event', 'conference', 'workshop', 'seminar', 'competition', 'activity', 'other')),
  image_url        text,
  registration_url text check (registration_url is null or registration_url ~ '^https://'),
  constraint cms_events_dates check (ends_at is null or ends_at >= starts_at)
);
select public.add_workflow_columns('public.cms_events');
select public.secure_content_table('public.cms_events', 'events', true);
create index if not exists cms_events_starts_idx on public.cms_events (starts_at) where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Announcements
-- ---------------------------------------------------------------------------
create table if not exists public.cms_announcements (
  id         text primary key default gen_random_uuid()::text,
  title_en   text not null, title_ar text not null,
  body_en    text, body_ar text,
  audience   text not null default 'public' check (audience in ('public', 'students', 'staff', 'all_internal')),
  priority   text not null default 'normal' check (priority in ('normal', 'important', 'urgent')),
  is_pinned  boolean not null default false,
  link_href  text
);
select public.add_workflow_columns('public.cms_announcements');
select public.secure_content_table('public.cms_announcements', 'announcements', false);

-- Internal announcements must never be readable anonymously: tighten the public
-- policy for this table to the 'public' audience.
drop policy if exists cms_announcements_public_select on public.cms_announcements;
create policy cms_announcements_public_select on public.cms_announcements for select to anon, authenticated
  using (audience = 'public' and public.is_publicly_visible(status, deleted_at, publish_at, expires_at));
drop policy if exists cms_announcements_internal_select on public.cms_announcements;
create policy cms_announcements_internal_select on public.cms_announcements for select to authenticated
  using (audience <> 'public' and public.is_publicly_visible(status, deleted_at, publish_at, expires_at));

-- ---------------------------------------------------------------------------
-- Research highlights & gallery
-- ---------------------------------------------------------------------------
create table if not exists public.cms_research_highlights (
  id            text primary key default gen_random_uuid()::text,
  department_id text references public.departments(id) on delete set null,
  title_en      text not null, title_ar text not null,
  summary_en    text, summary_ar text,
  image_url     text,
  link_href     text,
  sort_order    int not null default 0
);
select public.add_workflow_columns('public.cms_research_highlights');
select public.secure_content_table('public.cms_research_highlights', 'research_highlights', true);

create table if not exists public.cms_gallery_items (
  id         text primary key default gen_random_uuid()::text,
  album      text not null default 'campus',
  title_en   text not null, title_ar text not null,
  image_url  text not null,
  alt_en     text, alt_ar text,
  taken_on   date,
  sort_order int not null default 0
);
select public.add_workflow_columns('public.cms_gallery_items');
select public.secure_content_table('public.cms_gallery_items', 'gallery', false);

-- ---------------------------------------------------------------------------
-- Site settings (contact, footer, social) and navigation menus
-- Changes are immediate but restricted to holders of site_settings.edit.
-- ---------------------------------------------------------------------------
create table if not exists public.cms_site_settings (
  key          text primary key check (key ~ '^[a-z][a-z0-9_.]{1,80}$'),
  group_key    text not null default 'general',
  value_en     text,
  value_ar     text,
  value_json   jsonb,
  verification text not null default 'pending_approval' check (verification in ('verified', 'pending_approval')),
  source_url   text,
  updated_at   timestamptz not null default now(),
  updated_by   uuid references public.profiles(id) on delete set null
);
drop trigger if exists cms_site_settings_updated on public.cms_site_settings;
create trigger cms_site_settings_updated before update on public.cms_site_settings
  for each row execute function public.set_updated_at();
select public.attach_audit('public.cms_site_settings');
alter table public.cms_site_settings enable row level security;
drop policy if exists cms_site_settings_select on public.cms_site_settings;
create policy cms_site_settings_select on public.cms_site_settings for select to anon, authenticated using (true);
drop policy if exists cms_site_settings_insert on public.cms_site_settings;
create policy cms_site_settings_insert on public.cms_site_settings for insert to authenticated
  with check (public.has_permission('site_settings', 'create'));
drop policy if exists cms_site_settings_update on public.cms_site_settings;
create policy cms_site_settings_update on public.cms_site_settings for update to authenticated
  using (public.has_permission('site_settings', 'edit'))
  with check (public.has_permission('site_settings', 'edit'));
drop policy if exists cms_site_settings_delete on public.cms_site_settings;
create policy cms_site_settings_delete on public.cms_site_settings for delete to authenticated
  using (public.has_permission('site_settings', 'delete'));

create table if not exists public.cms_navigation_items (
  id          text primary key default gen_random_uuid()::text,
  menu        text not null check (menu in ('header', 'footer', 'quick_links', 'utility')),
  parent_id   text references public.cms_navigation_items(id) on delete cascade,
  label_en    text not null, label_ar text not null,
  href        text not null check (href ~ '^(/|https://|mailto:|tel:)'),
  is_external boolean not null default false,
  is_visible  boolean not null default true,
  sort_order  int not null default 0,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references public.profiles(id) on delete set null
);
create index if not exists cms_navigation_menu_idx on public.cms_navigation_items (menu, parent_id, sort_order);
drop trigger if exists cms_navigation_updated on public.cms_navigation_items;
create trigger cms_navigation_updated before update on public.cms_navigation_items
  for each row execute function public.set_updated_at();
select public.attach_audit('public.cms_navigation_items');
alter table public.cms_navigation_items enable row level security;
drop policy if exists cms_navigation_select on public.cms_navigation_items;
create policy cms_navigation_select on public.cms_navigation_items for select to anon, authenticated
  using (is_visible or public.has_permission('navigation', 'view'));
drop policy if exists cms_navigation_insert on public.cms_navigation_items;
create policy cms_navigation_insert on public.cms_navigation_items for insert to authenticated
  with check (public.has_permission('navigation', 'create'));
drop policy if exists cms_navigation_update on public.cms_navigation_items;
create policy cms_navigation_update on public.cms_navigation_items for update to authenticated
  using (public.has_permission('navigation', 'edit'))
  with check (public.has_permission('navigation', 'edit'));
drop policy if exists cms_navigation_delete on public.cms_navigation_items;
create policy cms_navigation_delete on public.cms_navigation_items for delete to authenticated
  using (public.has_permission('navigation', 'delete'));
