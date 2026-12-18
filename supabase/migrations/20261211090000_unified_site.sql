-- ============================================================================
-- V3.2 — Unified role-adaptive website: connected content model
-- ----------------------------------------------------------------------------
--  * Department pages managed by their own department head (scope on id).
--  * Faculty profiles: public slug, qualifications, publications, courses,
--    links, council membership; "own" scope uses profile_id (the account the
--    profile belongs to), not created_by.
--  * New content tables, all with the publishing workflow, audit and RLS:
--      laboratories, research_projects, publications, partnership_categories,
--      cms_partnerships, academic_documents, student_activities
--  * cms_social_links (header utility bar), contact_messages (+ RPC).
--  * Rich media on news / events (images, videos, captions, alt text, order).
-- Idempotent: safe to re-apply. Never deletes or overwrites existing rows.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_json_array(p jsonb) returns boolean
language sql immutable as $$ select p is null or jsonb_typeof(p) = 'array' $$;

-- Validated https URL or site-relative path (no javascript:, data:, //host).
create or replace function public.is_safe_link(p text) returns boolean
language sql immutable as $$
  select p is null or p ~ '^https://[^\s]+$' or (p ~ '^/[A-Za-z0-9/_.~%-]*$' and p !~ '^//')
$$;

-- ---------------------------------------------------------------------------
-- Departments: a department head manages the page of HIS department only
-- (the generic policy has no department column for this table).
-- ---------------------------------------------------------------------------
alter table public.departments
  add column if not exists vision_en text, add column if not exists vision_ar text,
  add column if not exists mission_en text, add column if not exists mission_ar text,
  add column if not exists research_areas jsonb not null default '[]',
  add column if not exists contact_email text;
do $$ begin
  alter table public.departments add constraint departments_research_areas_array check (public.is_json_array(research_areas));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.departments add constraint departments_contact_email check (contact_email is null or contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');
exception when duplicate_object then null; end $$;

drop policy if exists departments_staff_select on public.departments;
create policy departments_staff_select on public.departments for select to authenticated
  using (public.can_access('departments', 'view', id, created_by)
         and (deleted_at is null or public.can_access('departments', 'delete', id, created_by)));
drop policy if exists departments_update on public.departments;
create policy departments_update on public.departments for update to authenticated
  using (public.can_access('departments', 'edit', id, created_by) or public.can_access('departments', 'approve', id, created_by)
         or public.can_access('departments', 'publish', id, created_by) or public.can_access('departments', 'delete', id, created_by))
  with check (public.can_access('departments', 'edit', id, created_by) or public.can_access('departments', 'approve', id, created_by)
         or public.can_access('departments', 'publish', id, created_by) or public.can_access('departments', 'delete', id, created_by));

-- ---------------------------------------------------------------------------
-- Faculty profiles (public directory + profile pages)
-- ---------------------------------------------------------------------------
alter table public.faculty_profiles
  add column if not exists slug text,
  add column if not exists qualifications jsonb not null default '[]',
  add column if not exists publications  jsonb not null default '[]',
  add column if not exists courses       jsonb not null default '[]',
  add column if not exists links         jsonb not null default '[]',
  add column if not exists is_council_member boolean not null default false,
  add column if not exists council_role_en text, add column if not exists council_role_ar text,
  add column if not exists office_en text, add column if not exists office_ar text;
do $$ begin
  alter table public.faculty_profiles add constraint faculty_profiles_slug_format check (slug is null or slug ~ '^[a-z0-9-]{2,120}$');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.faculty_profiles add constraint faculty_profiles_json_arrays
    check (public.is_json_array(qualifications) and public.is_json_array(publications) and public.is_json_array(courses) and public.is_json_array(links));
exception when duplicate_object then null; end $$;
create unique index if not exists faculty_profiles_slug_key on public.faculty_profiles (slug) where slug is not null;

-- "own" = the profile belongs to the signed-in account (profile_id).
drop policy if exists faculty_profiles_staff_select on public.faculty_profiles;
create policy faculty_profiles_staff_select on public.faculty_profiles for select to authenticated
  using (public.can_access('staff_members', 'view', department_id, profile_id)
         and (deleted_at is null or public.can_access('staff_members', 'delete', department_id, profile_id)));
drop policy if exists faculty_profiles_update on public.faculty_profiles;
create policy faculty_profiles_update on public.faculty_profiles for update to authenticated
  using (public.can_access('staff_members', 'edit', department_id, profile_id) or public.can_access('staff_members', 'approve', department_id, profile_id)
         or public.can_access('staff_members', 'publish', department_id, profile_id) or public.can_access('staff_members', 'delete', department_id, profile_id))
  with check (public.can_access('staff_members', 'edit', department_id, profile_id) or public.can_access('staff_members', 'approve', department_id, profile_id)
         or public.can_access('staff_members', 'publish', department_id, profile_id) or public.can_access('staff_members', 'delete', department_id, profile_id));

-- A member editing their own profile cannot move it to another department
-- or re-link it to another account (only all-scope editors may).
create or replace function public.faculty_profile_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;  -- migrations / seeds / service role
  if (new.department_id is distinct from old.department_id or new.profile_id is distinct from old.profile_id)
     and not exists (select 1 from public.active_assignments() a
                     join public.role_permissions rp on rp.role_key = a.role_key
                     where rp.module_key in ('staff_members', '*') and rp.action = 'edit' and rp.scope = 'all') then
    raise exception 'Only faculty-wide editors may change the department or account of a profile' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists b_faculty_profile_guard on public.faculty_profiles;
create trigger b_faculty_profile_guard before update on public.faculty_profiles
  for each row execute function public.faculty_profile_guard();

-- ---------------------------------------------------------------------------
-- Laboratories
-- ---------------------------------------------------------------------------
create table if not exists public.laboratories (
  id              text primary key default gen_random_uuid()::text,
  slug            text not null unique check (slug ~ '^[a-z0-9-]{2,120}$'),
  code            text unique,
  department_id   text references public.departments(id) on delete set null,
  name_en         text not null check (length(trim(name_en)) > 0),
  name_ar         text not null check (length(trim(name_ar)) > 0),
  overview_en     text, overview_ar text,
  room            text,
  capacity        int check (capacity is null or capacity between 0 and 1000),
  workstations    int check (workstations is null or workstations between 0 and 1000),
  is_operational  boolean not null default true,
  responsible_profile_id text references public.faculty_profiles(id) on delete set null,
  facilities      jsonb not null default '[]' check (public.is_json_array(facilities)),
  equipment       jsonb not null default '[]' check (public.is_json_array(equipment)),
  applications    jsonb not null default '[]' check (public.is_json_array(applications)),
  courses         jsonb not null default '[]' check (public.is_json_array(courses)),
  media           jsonb not null default '[]' check (public.is_json_array(media)),
  image_url       text check (public.is_safe_link(image_url)),
  sort_order      int not null default 0
);
select public.add_workflow_columns('public.laboratories');
select public.secure_content_table('public.laboratories', 'labs', true);
create index if not exists laboratories_department_idx on public.laboratories (department_id) where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Research projects and publications
-- ---------------------------------------------------------------------------
create table if not exists public.research_projects (
  id              text primary key default gen_random_uuid()::text,
  slug            text not null unique check (slug ~ '^[a-z0-9-]{2,120}$'),
  department_id   text references public.departments(id) on delete set null,
  laboratory_id   text references public.laboratories(id) on delete set null,
  title_en        text not null check (length(trim(title_en)) > 0),
  title_ar        text not null check (length(trim(title_ar)) > 0),
  summary_en      text, summary_ar text,
  area_en         text, area_ar text,
  stage           text not null default 'ongoing' check (stage in ('proposed', 'ongoing', 'completed')),
  start_year      int check (start_year is null or start_year between 2000 and 2100),
  end_year        int check (end_year is null or end_year between 2000 and 2100),
  lead_profile_id text references public.faculty_profiles(id) on delete set null,
  researcher_ids  text[] not null default '{}',
  funding_en      text, funding_ar text,
  image_url       text check (public.is_safe_link(image_url)),
  media           jsonb not null default '[]' check (public.is_json_array(media)),
  constraint research_projects_years check (end_year is null or start_year is null or end_year >= start_year)
);
select public.add_workflow_columns('public.research_projects');
select public.secure_content_table('public.research_projects', 'research_projects', true);
create index if not exists research_projects_department_idx on public.research_projects (department_id) where deleted_at is null;
create index if not exists research_projects_lab_idx on public.research_projects (laboratory_id) where deleted_at is null;

create table if not exists public.publications (
  id              text primary key default gen_random_uuid()::text,
  department_id   text references public.departments(id) on delete set null,
  research_project_id text references public.research_projects(id) on delete set null,
  title           text not null check (length(trim(title)) > 0),
  authors         text not null check (length(trim(authors)) > 0),
  venue           text,
  kind            text not null default 'journal' check (kind in ('journal', 'conference', 'book', 'chapter', 'thesis', 'other')),
  year            int not null check (year between 1950 and 2100),
  doi             text check (doi is null or doi ~ '^10\.\d{4,9}/\S+$'),
  url             text check (url is null or url ~ '^https://'),
  author_profile_ids text[] not null default '{}'
);
select public.add_workflow_columns('public.publications');
select public.secure_content_table('public.publications', 'publications', true);
create index if not exists publications_year_idx on public.publications (year desc) where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Partnerships
-- ---------------------------------------------------------------------------
create table if not exists public.partnership_categories (
  id          text primary key default gen_random_uuid()::text,
  slug        text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  name_en     text not null, name_ar text not null,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at  timestamptz not null default now(),
  attributes  jsonb not null default '{}'
);
alter table public.partnership_categories enable row level security;
select public.attach_audit('public.partnership_categories');
drop policy if exists partnership_categories_read on public.partnership_categories;
create policy partnership_categories_read on public.partnership_categories for select to anon, authenticated using (true);
drop policy if exists partnership_categories_write on public.partnership_categories;
create policy partnership_categories_write on public.partnership_categories for all to authenticated
  using (public.can_access('partnership_categories', 'edit')) with check (public.can_access('partnership_categories', 'edit'));

create table if not exists public.cms_partnerships (
  id              text primary key default gen_random_uuid()::text,
  slug            text not null unique check (slug ~ '^[a-z0-9-]{2,120}$'),
  category_id     text references public.partnership_categories(id) on delete set null,
  name_en         text not null check (length(trim(name_en)) > 0),
  name_ar         text not null check (length(trim(name_ar)) > 0),
  summary_en      text, summary_ar text,
  description_en  text, description_ar text,
  logo_url        text check (public.is_safe_link(logo_url)),
  website_url     text check (website_url is null or website_url ~ '^https://'),
  partner_status  text not null default 'active' check (partner_status in ('active', 'under_renewal', 'completed', 'proposed')),
  starts_on       date, ends_on date,
  benefits        jsonb not null default '[]' check (public.is_json_array(benefits)),
  media           jsonb not null default '[]' check (public.is_json_array(media)),
  is_illustrative boolean not null default false,
  sort_order      int not null default 0,
  constraint cms_partnerships_dates check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
select public.add_workflow_columns('public.cms_partnerships');
select public.secure_content_table('public.cms_partnerships', 'partnerships', false);

-- ---------------------------------------------------------------------------
-- Academic documents (regulations, study plans, quality documents) — PDF
-- files in the public-documents bucket, served only once published.
-- ---------------------------------------------------------------------------
create table if not exists public.academic_documents (
  id              text primary key default gen_random_uuid()::text,
  slug            text not null unique check (slug ~ '^[a-z0-9-]{2,120}$'),
  category        text not null check (category in ('regulations', 'study_plan', 'quality', 'programme', 'form', 'other')),
  department_id   text references public.departments(id) on delete set null,
  program_id      text references public.academic_programs(id) on delete set null,
  title_en        text not null check (length(trim(title_en)) > 0),
  title_ar        text not null check (length(trim(title_ar)) > 0),
  description_en  text, description_ar text,
  academic_year   text check (academic_year is null or academic_year ~ '^\d{4}/\d{4}$'),
  version         text check (version is null or version ~ '^[0-9]+(\.[0-9]+){0,2}$'),
  file_path       text check (file_path is null or file_path ~ '^[A-Za-z0-9/_.-]+\.pdf$' or file_path ~ '^https://'),
  file_name       text,
  file_size       bigint check (file_size is null or (file_size > 0 and file_size <= 26214400)),
  mime_type       text not null default 'application/pdf' check (mime_type = 'application/pdf'),
  sort_order      int not null default 0
);
select public.add_workflow_columns('public.academic_documents');
do $$ begin
  alter table public.academic_documents add constraint academic_documents_file_before_publish check (status <> 'published' or file_path is not null);
exception when duplicate_object then null; end $$;
select public.secure_content_table('public.academic_documents', 'academic_documents', true);
create index if not exists academic_documents_category_idx on public.academic_documents (category, academic_year desc) where deleted_at is null;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('public-documents', 'public-documents', false, 26214400, array['application/pdf'])
on conflict (id) do nothing;

-- Files of published documents are readable by everyone; editors of the
-- document's department may upload/replace.
drop policy if exists public_documents_read on storage.objects;
create policy public_documents_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'public-documents' and exists (
    select 1 from public.academic_documents d
    where d.file_path = storage.objects.name and public.is_publicly_visible(d.status, d.deleted_at, d.publish_at, d.expires_at)));
drop policy if exists public_documents_staff_read on storage.objects;
create policy public_documents_staff_read on storage.objects for select to authenticated
  using (bucket_id = 'public-documents' and public.has_permission('academic_documents', 'edit'));
drop policy if exists public_documents_write on storage.objects;
create policy public_documents_write on storage.objects for insert to authenticated
  with check (bucket_id = 'public-documents' and public.has_permission('academic_documents', 'edit') and name ~ '^[A-Za-z0-9/_.-]+\.pdf$');
drop policy if exists public_documents_update on storage.objects;
create policy public_documents_update on storage.objects for update to authenticated
  using (bucket_id = 'public-documents' and public.has_permission('academic_documents', 'edit'));

-- ---------------------------------------------------------------------------
-- Student activities (public website)
-- ---------------------------------------------------------------------------
create table if not exists public.student_activities (
  id              text primary key default gen_random_uuid()::text,
  slug            text not null unique check (slug ~ '^[a-z0-9-]{2,120}$'),
  category        text not null default 'other' check (category in ('clubs', 'competitions', 'hackathons', 'workshops', 'volunteering', 'sports', 'cultural', 'career', 'other')),
  department_id   text references public.departments(id) on delete set null,
  title_en        text not null check (length(trim(title_en)) > 0),
  title_ar        text not null check (length(trim(title_ar)) > 0),
  summary_en      text, summary_ar text,
  body_en         text, body_ar text,
  happened_on     date,
  location_en     text, location_ar text,
  image_url       text check (public.is_safe_link(image_url)),
  media           jsonb not null default '[]' check (public.is_json_array(media))
);
select public.add_workflow_columns('public.student_activities');
select public.secure_content_table('public.student_activities', 'student_activities', true);

-- ---------------------------------------------------------------------------
-- News / events: galleries (images & videos with captions, alt text, order),
-- related items; events: agenda & speakers.
-- ---------------------------------------------------------------------------
alter table public.cms_news add column if not exists media jsonb not null default '[]';
alter table public.cms_news add column if not exists related_event_id text references public.cms_events(id) on delete set null;
alter table public.cms_events add column if not exists media jsonb not null default '[]';
alter table public.cms_events add column if not exists agenda jsonb not null default '[]';
alter table public.cms_events add column if not exists speakers jsonb not null default '[]';
do $$ begin
  alter table public.cms_news add constraint cms_news_media_array check (public.is_json_array(media));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.cms_events add constraint cms_events_json_arrays check (public.is_json_array(media) and public.is_json_array(agenda) and public.is_json_array(speakers));
exception when duplicate_object then null; end $$;

-- Every media entry needs a type and a safe URL; images need alt text.
create or replace function public.media_is_valid(p jsonb) returns boolean
language sql immutable as $$
  select coalesce(bool_and(
           (m->>'type') in ('image', 'video', 'embed')
           and public.is_safe_link(m->>'url') and (m->>'url') is not null
           and ((m->>'type') <> 'image' or length(coalesce(m->'alt'->>'en', '')) > 0)
         ), true)
  from jsonb_array_elements(coalesce(p, '[]'::jsonb)) m
$$;
do $$ begin
  alter table public.cms_news add constraint cms_news_media_valid check (public.media_is_valid(media));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.cms_events add constraint cms_events_media_valid check (public.media_is_valid(media));
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Social links (utility bar above the navigation; editable in the CMS)
-- ---------------------------------------------------------------------------
create table if not exists public.cms_social_links (
  id          text primary key default gen_random_uuid()::text,
  platform    text not null check (platform in ('facebook', 'instagram', 'youtube', 'tiktok', 'linkedin', 'x', 'website')),
  label_en    text not null, label_ar text not null,
  url         text check (url is null or url ~ '^https://'),
  is_visible  boolean not null default false,
  sort_order  int not null default 0,
  verification text not null default 'pending_approval' check (verification in ('verified', 'pending_approval')),
  created_at  timestamptz not null default now(),
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at  timestamptz not null default now(),
  attributes  jsonb not null default '{}',
  constraint cms_social_links_visible_needs_url check (not is_visible or url is not null)
);
alter table public.cms_social_links enable row level security;
select public.attach_audit('public.cms_social_links');
drop policy if exists cms_social_links_public on public.cms_social_links;
create policy cms_social_links_public on public.cms_social_links for select to anon, authenticated using (is_visible);
drop policy if exists cms_social_links_staff on public.cms_social_links;
create policy cms_social_links_staff on public.cms_social_links for select to authenticated using (public.can_access('social_links', 'view'));
drop policy if exists cms_social_links_write on public.cms_social_links;
create policy cms_social_links_write on public.cms_social_links for all to authenticated
  using (public.can_access('social_links', 'edit')) with check (public.can_access('social_links', 'edit'));

insert into public.cms_social_links (id, platform, label_en, label_ar, url, is_visible, sort_order, verification)
select 'social-' || substr(s.key, 8), substr(s.key, 8), initcap(substr(s.key, 8)), initcap(substr(s.key, 8)),
       s.value_en, s.value_en is not null and s.value_en ~ '^https://', row_number() over (order by s.key), s.verification
from public.cms_site_settings s
where s.key like 'social.%' and substr(s.key, 8) in ('facebook', 'instagram', 'youtube', 'tiktok', 'linkedin', 'x')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Contact form: anonymous visitors submit through a validated RPC only;
-- messages are readable by authorised staff only.
-- ---------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  full_name   text not null check (length(trim(full_name)) between 2 and 120),
  email       text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  phone       text check (phone is null or phone ~ '^[0-9+() -]{6,25}$'),
  topic       text not null default 'general' check (topic in ('general', 'admissions', 'academic', 'partnerships', 'media', 'other')),
  subject     text not null check (length(trim(subject)) between 3 and 200),
  message     text not null check (length(trim(message)) between 10 and 5000),
  status      text not null default 'new' check (status in ('new', 'in_progress', 'closed')),
  handled_by  uuid references public.profiles(id) on delete set null,
  handled_at  timestamptz,
  internal_note text
);
alter table public.contact_messages enable row level security;
select public.attach_audit('public.contact_messages');
revoke insert on public.contact_messages from anon, authenticated;
drop policy if exists contact_messages_read on public.contact_messages;
create policy contact_messages_read on public.contact_messages for select to authenticated using (public.can_access('contact_messages', 'view'));
drop policy if exists contact_messages_update on public.contact_messages;
create policy contact_messages_update on public.contact_messages for update to authenticated
  using (public.can_access('contact_messages', 'edit')) with check (public.can_access('contact_messages', 'edit'));
create index if not exists contact_messages_status_idx on public.contact_messages (status, created_at desc);

create or replace function public.submit_contact_message(
  p_full_name text, p_email text, p_subject text, p_message text, p_topic text default 'general', p_phone text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  -- Simple abuse limit: 5 messages per e-mail address per hour.
  if (select count(*) from public.contact_messages where lower(email) = lower(trim(p_email)) and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many messages; please try again later' using errcode = 'P0001';
  end if;
  insert into public.contact_messages (full_name, email, phone, topic, subject, message)
  values (trim(p_full_name), lower(trim(p_email)), nullif(trim(coalesce(p_phone, '')), ''), coalesce(p_topic, 'general'), trim(p_subject), trim(p_message))
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.submit_contact_message(text, text, text, text, text, text) from public;
grant execute on function public.submit_contact_message(text, text, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Confidential accreditation evidence: visible to the people assigned to it
-- (responsible person, reviewer) and to approvers in scope only — NOT to
-- every holder of evidence:view (e.g. quality committee members).
-- ---------------------------------------------------------------------------
alter table public.quality_evidence add column if not exists is_confidential boolean not null default false;

create or replace function public.can_see_evidence(p_evidence_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.quality_evidence e
    where e.id = p_evidence_id
      and (e.responsible_id = auth.uid() or e.reviewer_id = auth.uid()
           or (not e.is_confidential and public.can_access('evidence', 'view', e.department_id, e.responsible_id))
           or (e.is_confidential and public.can_access('evidence', 'approve', e.department_id, e.responsible_id)))
  )
$$;

drop policy if exists quality_evidence_select on public.quality_evidence;
create policy quality_evidence_select on public.quality_evidence for select to authenticated
  using ((deleted_at is null or public.can_access('evidence', 'delete', department_id, responsible_id))
     and (responsible_id = (select auth.uid()) or reviewer_id = (select auth.uid())
          or (not is_confidential and public.can_access('evidence', 'view', department_id, responsible_id))
          or (is_confidential and public.can_access('evidence', 'approve', department_id, responsible_id))));

-- ---------------------------------------------------------------------------
-- Workflow guard v3.2: owner column + self-service columns (see comments).
-- Behaviour for every existing table is unchanged (no extra arguments).
-- ---------------------------------------------------------------------------
create or replace function public.content_workflow_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  m        text := tg_argv[0];
  -- Optional (V3.2): column identifying the record owner for "own" scope
  -- (default created_by) and the columns the owner may change on PUBLISHED
  -- records without re-approval (self-service, e.g. a faculty member's bio).
  owner_col text := coalesce(nullif(tg_argv[1], ''), 'created_by');
  self_cols text[] := case when tg_nargs > 2 and tg_argv[2] <> '' then string_to_array(tg_argv[2], ',') else array[]::text[] end;
  -- Column holding the department for department-scoped permissions
  -- (default department_id; the departments table itself uses id).
  dept_col text := case when tg_nargs > 3 then tg_argv[3] else 'department_id' end;
  uid      uuid := auth.uid();
  j_new    jsonb := to_jsonb(new);
  j_old    jsonb;
  dept     text;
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
  dept := j_new ->> dept_col;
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
  owner_id := nullif(j_old ->> owner_col, '')::uuid;
  dept     := coalesce(j_old ->> dept_col, dept);
  from_s   := j_old ->> 'status';

  if (j_new ->> dept_col) is distinct from (j_old ->> dept_col)
     and not public.can_access(m, 'edit', j_new ->> dept_col, owner_id) then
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

  -- Self-service edits by the owner of a published record (only the listed
  -- columns, no status change): allowed without the publish permission.
  if from_s = 'published' and to_s = 'published' and cardinality(self_cols) > 0
     and owner_id is not null and owner_id = uid
     and (j_new - wf_cols - self_cols) is not distinct from (j_old - wf_cols - self_cols)
     and public.can_access(m, 'edit', dept, owner_id) then
    foreach c in array stamp_cols loop
      base := base || jsonb_build_object(c, j_old -> c);
    end loop;
    new := jsonb_populate_record(new, base || jsonb_build_object('updated_by', uid, 'updated_at', now()));
    return new;
  end if;

  -- Pending revision (V3.2): an editor without the publish permission may
  -- PROPOSE changes to published content. They are stored in
  -- attributes.pending_revision; the public keeps seeing the published
  -- version until an approver applies them (a normal, publish-guarded edit).
  if from_s = 'published' and to_s = 'published'
     and (j_new - wf_cols - 'attributes') is not distinct from (j_old - wf_cols - 'attributes')
     and (coalesce(j_new -> 'attributes', '{}') - 'pending_revision') is not distinct from (coalesce(j_old -> 'attributes', '{}') - 'pending_revision')
     and (j_new -> 'attributes' -> 'pending_revision') is distinct from (j_old -> 'attributes' -> 'pending_revision')
     and public.can_access(m, 'edit', dept, owner_id) then
    foreach c in array stamp_cols loop
      base := base || jsonb_build_object(c, j_old -> c);
    end loop;
    new := jsonb_populate_record(new, base || jsonb_build_object('updated_by', uid, 'updated_at', now()));
    return new;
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


drop trigger if exists a_workflow on public.faculty_profiles;
create trigger a_workflow before insert or update on public.faculty_profiles
  for each row execute function public.content_workflow_guard('staff_members', 'profile_id',
    'bio_en,bio_ar,research_interests_en,research_interests_ar,qualifications,publications,courses,links,office_en,office_ar,photo_url,scholar_url,orcid,email');

drop trigger if exists a_workflow on public.departments;
create trigger a_workflow before insert or update on public.departments
  for each row execute function public.content_workflow_guard('departments', 'created_by', '', 'id');
