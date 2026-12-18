-- SUPERSEDED (V2). Kept for reference only — do NOT apply. Use supabase/migrations/.

-- ============================================================================
-- IU FCIT Digital Platform — Production database schema (PostgreSQL / Supabase)
-- ============================================================================
-- This schema productionizes the prototype's client-side data layer
-- (src/lib/collections.ts). Every managed entity in the platform has a
-- matching table here, with:
--   * Bilingual columns            -> *_en / *_ar
--   * Soft delete                  -> archived boolean (matches UI "Archive")
--   * Role-based access control    -> RLS policies driven by role_entity_perms
--                                     (mirrors the ROLE_ENTITIES matrix in
--                                      src/lib/rbac.ts)
--   * Audit trail                  -> automatic trigger into audit_logs
--
-- HOW TO APPLY
--   Supabase dashboard  -> SQL Editor -> New query -> paste this file -> Run
--   or: supabase db push  (place this file in supabase/migrations/)
--
-- NOTE ON AUTH
--   For production, use Supabase Auth: create the 10 accounts in
--   Authentication -> Users with the same e-mails, then set
--   user_profiles.id = auth.users.id. The password_hash column exists only
--   for standalone (non-Supabase-Auth) deployments and can be dropped.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type app_role as enum (
    'super_admin','dean','vice_dean','quality_manager','dept_head',
    'quality_member','staff','admin_staff','student','editor'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- Profiles & permission matrix (mirror of src/lib/rbac.ts)
-- ----------------------------------------------------------------------------
create table if not exists user_profiles (
  id            uuid primary key default gen_random_uuid(),
  email         text unique not null,
  password_hash text,                       -- only for standalone auth; drop when using Supabase Auth
  full_name_en  text not null,
  full_name_ar  text not null,
  role          app_role not null,
  title_en      text,
  title_ar      text,
  department    text,
  avatar_url    text,
  archived      boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists role_entity_perms (
  role    app_role not null,
  entity  text not null,
  actions text[] not null,          -- subset of: view,create,edit,delete,approve,publish
  primary key (role, entity)
);

-- Helper: current user's role
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select role::text from user_profiles where id = auth.uid() $$;

-- Helper: can current user perform an action on an entity?
-- super_admin has "*" wildcard, exactly like the app.
create or replace function public.can_act(p_action text, p_entity text)
returns boolean language sql stable security definer set search_path = public as
$$
  select exists (
    select 1 from user_profiles u
    where u.id = auth.uid()
      and (
        u.role = 'super_admin'
        or exists (
          select 1 from role_entity_perms p
          where p.role = u.role
            and p.entity in (p_entity, '*')
            and p.actions @> array[p_action]
        )
      )
  )
$$;

-- ----------------------------------------------------------------------------
-- Domain tables (one per collection key in src/lib/collections.ts)
-- All tables share: id, archived (soft delete), created_at, updated_at.
-- ----------------------------------------------------------------------------
create table if not exists departments (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name_en text not null, name_ar text not null,
  description_en text, description_ar text,
  head_en text, head_ar text,
  established int,
  image_url text,
  featured boolean default false,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists programs (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name_en text not null, name_ar text not null,
  degree text,
  department text,
  duration_years int,
  credits int,
  language text,
  total_seats int,
  description_en text, description_ar text,
  highlights jsonb default '[]',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists staff_members (
  id uuid primary key default gen_random_uuid(),
  full_name_en text not null, full_name_ar text not null,
  title_en text, title_ar text,
  email text,
  phone text,
  department text,
  specialization_en text, specialization_ar text,
  office_hours text,
  bio_en text, bio_ar text,
  image_url text,
  publication_count int default 0,
  status text default 'active',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name_en text not null, name_ar text not null,
  credits int,
  level int,
  semester text,
  department text,
  description_en text, description_ar text,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists news (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  excerpt_en text, excerpt_ar text,
  body_en text, body_ar text,
  category text,
  image_url text,
  published_at timestamptz,
  pinned boolean default false,
  status text default 'published',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  description_en text, description_ar text,
  location_en text, location_ar text,
  starts_at timestamptz,
  ends_at timestamptz,
  category text,
  image_url text,
  status text default 'upcoming',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  body_en text, body_ar text,
  audience text default 'all',        -- all | students | staff | faculty
  publish_at timestamptz default now(),
  expires_at timestamptz,
  pinned boolean default false,
  status text default 'active',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists gallery (
  id uuid primary key default gen_random_uuid(),
  caption_en text, caption_ar text,
  image_url text not null,
  category text,
  taken_at date,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists videos (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  description_en text, description_ar text,
  url text not null,
  duration text,
  published_at timestamptz,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  name_en text not null, name_ar text not null,
  quote_en text, quote_ar text,
  role_en text, role_ar text,
  image_url text,
  rating int,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists student_life (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  description_en text, description_ar text,
  category text,
  image_url text,
  sort_order int default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists org_charts (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  description_en text, description_ar text,
  chart jsonb not null default '{}',
  version text,
  status text default 'active',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists partnerships (
  id uuid primary key default gen_random_uuid(),
  name_en text not null, name_ar text not null,
  type text,                          -- mou | industry | academic
  description_en text, description_ar text,
  website text,
  logo_url text,
  since int,
  status text default 'active',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Quality assurance -----------------------------------------------------------
create table if not exists standards (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  title_en text not null, title_ar text not null,
  description_en text, description_ar text,
  subs jsonb default '[]',            -- sub-standards with indicators
  completion int default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists evidence (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  standard text,                       -- standard code e.g. '1.1'
  category_en text, category_ar text,
  version text,
  file_url text,                       -- Supabase Storage object path
  size_text text,
  committee_en text, committee_ar text,
  kind text,                           -- PDF | DOCX | XLSX | PPTX | ZIP
  status text default 'under_review',  -- draft | under_review | approved | archived
  updated_at timestamptz default now(),
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists strategic_goals (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  description_en text, description_ar text,
  objectives jsonb default '[]',
  kpis jsonb default '[]',
  initiatives jsonb default '[]',
  completion int default 0,
  color text,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists committees (
  id uuid primary key default gen_random_uuid(),
  name_en text not null, name_ar text not null,
  mandate_en text, mandate_ar text,
  members jsonb default '[]',
  tasks jsonb default '[]',
  meetings jsonb default '[]',
  progress int default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists improvement_actions (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  source text,                        -- survey | kpi | audit
  description_en text, description_ar text,
  action_plan_en text, action_plan_ar text,
  owner_en text, owner_ar text,
  due_date date,
  priority text default 'medium',
  progress int default 0,
  status text default 'planned',      -- planned | in_progress | done | closed
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Forms & requests -------------------------------------------------------------
create table if not exists form_categories (
  id uuid primary key default gen_random_uuid(),
  label_en text not null, label_ar text not null,
  description_en text, description_ar text,
  sort_order int default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists form_templates (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title_en text not null, title_ar text not null,
  category text,
  description_en text, description_ar text,
  fields jsonb default '[]',           -- dynamic form builder field definitions
  versions int default 1,
  status text default 'active',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists form_requests (
  id uuid primary key default gen_random_uuid(),
  ref text,
  template_id uuid references form_templates(id) on delete set null,
  title_en text not null, title_ar text not null,
  requester_en text, requester_ar text,
  requester_id uuid references user_profiles(id),
  department_en text, department_ar text,
  submitted_at timestamptz default now(),
  step int default 0,                  -- approval workflow step (0..4, -1 rejected)
  status text default 'pending',
  history jsonb default '[]',
  data jsonb default '{}',              -- submitted field values
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Surveys ------------------------------------------------------------------------
create table if not exists survey_templates (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  category_en text, category_ar text,
  questions_count int default 0,
  responses_count int default 0,
  invited_count int default 0,
  period_en text, period_ar text,
  status text default 'draft',         -- draft | active | closed
  updated_at timestamptz default now(),
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists survey_questions (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid references survey_templates(id) on delete cascade,
  text_en text not null, text_ar text not null,
  type text default 'likert',          -- likert | choice | text
  options jsonb default '[]',
  required boolean default true,
  sort_order int default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists survey_responses (
  id uuid primary key default gen_random_uuid(),
  survey_id uuid references survey_templates(id) on delete cascade,
  respondent_id uuid references user_profiles(id),
  answers jsonb not null default '{}',
  anonymous boolean default true,
  submitted_at timestamptz not null default now()
);

-- Academic regulations --------------------------------------------------------
create table if not exists regulations (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  category text,
  title_en text not null, title_ar text not null,
  body_en text, body_ar text,
  file_url text,
  status text default 'active',
  updated_at timestamptz default now(),
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists regulation_editions (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  academic_year text,
  published_at date,
  file_url text,
  status text default 'active',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Journal ------------------------------------------------------------------------
create table if not exists journal_issues (
  id uuid primary key default gen_random_uuid(),
  label text not null,                 -- e.g. "Volume 8 — Issue 2"
  volume int,
  number int,
  published_at date,
  submission_deadline date,
  articles_count int default 0,
  status text default 'in_progress',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists journal_articles (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid references journal_issues(id) on delete set null,
  title text not null,
  authors text,
  abstract text,
  keywords text,
  doi text,
  file_url text,
  pages text,
  submitted_at timestamptz default now(),
  status text default 'under_review',  -- under_review | accepted | published | rejected
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists editorial_board (
  id uuid primary key default gen_random_uuid(),
  member_en text not null, member_ar text not null,
  role_en text, role_ar text,          -- editor_in_chief | associate_editor | reviewer
  affiliation_en text, affiliation_ar text,
  image_url text,
  sort_order int default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Research & innovation --------------------------------------------------------
create table if not exists research_projects (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  pi_en text, pi_ar text,
  team_en text, team_ar text,
  department text,
  funding_en text, funding_ar text,
  budget numeric,
  starts_at date,
  ends_at date,
  output_en text, output_ar text,
  status text default 'active',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists publications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  authors text,
  year int,
  venue text,
  type text,                            -- journal | conference | book
  doi text,
  url text,
  department text,
  staff_id uuid references staff_members(id) on delete set null,
  status text default 'published',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Student services --------------------------------------------------------------
create table if not exists service_requests (
  id uuid primary key default gen_random_uuid(),
  ticket text unique,
  student_en text, student_ar text,
  student_id uuid references user_profiles(id),
  type_en text, type_ar text,
  subject_en text, subject_ar text,
  body_en text, body_ar text,
  priority text default 'normal',
  assigned_to_en text, assigned_to_ar text,
  created_at timestamptz default now(),
  resolved_at timestamptz,
  status text default 'new',             -- new | processing | resolved | closed
  archived boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists internships (
  id uuid primary key default gen_random_uuid(),
  company_en text not null, company_ar text not null,
  role_en text, role_ar text,
  field_en text, field_ar text,
  seats int,
  deadline date,
  description_en text, description_ar text,
  status text default 'open',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists student_activities (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  description_en text, description_ar text,
  category text,
  starts_at timestamptz,
  seats int,
  image_url text,
  status text default 'open',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists advising_sessions (
  id uuid primary key default gen_random_uuid(),
  student_en text, student_ar text,
  student_id uuid references user_profiles(id),
  advisor_en text, advisor_ar text,
  session_date date,
  topic_en text, topic_ar text,
  notes_en text, notes_ar text,
  status text default 'scheduled',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Labs & facilities ---------------------------------------------------------------
create table if not exists labs (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name_en text not null, name_ar text not null,
  lab_type text,                        -- teaching | research
  department text,
  capacity int,
  location_en text, location_ar text,
  supervisor_en text, supervisor_ar text,
  description_en text, description_ar text,
  image_url text,
  status text default 'operational',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists equipment (
  id uuid primary key default gen_random_uuid(),
  name_en text not null, name_ar text not null,
  lab_id uuid references labs(id) on delete set null,
  serial text,
  purchased_at date,
  value numeric,
  condition_en text, condition_ar text,
  status text default 'operational',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists maintenance_requests (
  id uuid primary key default gen_random_uuid(),
  equipment text,
  equipment_id uuid references equipment(id) on delete set null,
  issue_en text, issue_ar text,
  reported_by_en text, reported_by_ar text,
  reported_at timestamptz default now(),
  priority text default 'normal',
  technician_en text, technician_ar text,
  status text default 'open',           -- open | in_progress | resolved
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- System ----------------------------------------------------------------------------
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor text not null,
  action text not null,                  -- create | edit | archive | restore | delete | approve | ...
  entity text not null,
  target text,
  summary_en text, summary_ar text,
  created_at timestamptz not null default now()
);

create table if not exists app_settings (
  key text primary key,
  value jsonb not null default '{}',
  label_en text, label_ar text,
  group_name text,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- V3 additions — managed sections, blog system, partnerships, SWOT,
-- regulation documents, study plans, cohorts, committee staff links.
-- (Keys mirror the runtime collections layer in src/lib/collections.ts.)
-- ============================================================================

-- Blog categories (managed) + posts migration columns
create table if not exists blog_categories (
  id text primary key default gen_random_uuid()::text,
  name_en text not null, name_ar text not null,
  description_en text, description_ar text,
  sort_order int default 0,
  status text default 'active',          -- active | draft
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table news add column if not exists category_id text references blog_categories(id) on delete set null;
alter table news add column if not exists author text;
alter table news add column if not exists tags text[] default '{}';
alter table news add column if not exists excerpt_en text;
alter table news add column if not exists excerpt_ar text;

-- About & Identity sections (fully managed public page)
create table if not exists about_sections (
  id text primary key default gen_random_uuid()::text,
  section_type text not null,            -- intro | vision | mission | values | objectives | history | identity
  title_en text not null, title_ar text not null,
  body_en text not null, body_ar text not null,
  image_url text,
  video_url text,
  sort_order int default 0,
  status text default 'active',          -- active (published) | draft (unpublished)
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Dean's Message (single managed record)
create table if not exists dean_message (
  id text primary key default 'dean-message',
  name_en text not null, name_ar text not null,
  title_en text, title_ar text,
  photo_url text,
  greeting_en text, greeting_ar text,
  body_en text not null, body_ar text not null,
  closing_en text, closing_ar text,
  office text, email text, since text,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Partnership categories + partnership detail columns
create table if not exists partnership_categories (
  id text primary key default gen_random_uuid()::text,
  name_en text not null, name_ar text not null,
  description_en text, description_ar text,
  sort_order int default 0,
  status text default 'active',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table partnerships add column if not exists category_id text references partnership_categories(id) on delete set null;
alter table partnerships add column if not exists description_en text;
alter table partnerships add column if not exists description_ar text;
alter table partnerships add column if not exists objectives_en text;
alter table partnerships add column if not exists objectives_ar text;
alter table partnerships add column if not exists collaboration_en text;
alter table partnerships add column if not exists collaboration_ar text;
alter table partnerships add column if not exists apply_info_en text;
alter table partnerships add column if not exists apply_info_ar text;

-- Student life extra columns (external links, hours, display order)
alter table student_life add column if not exists link text;
alter table student_life add column if not exists hours_en text;
alter table student_life add column if not exists hours_ar text;
alter table student_life add column if not exists sort_order int default 0;

-- SWOT items (fully editable 4-category analysis)
create table if not exists swot_items (
  id uuid primary key default gen_random_uuid(),
  category text not null,                -- strengths | weaknesses | opportunities | threats
  title_en text not null, title_ar text not null,
  notes_en text, notes_ar text,
  cycle text,                            -- academic year / planning cycle
  objective_id uuid references strategic_goals(id) on delete set null,
  action_en text, action_ar text,        -- proposed improvement action
  owner_en text, owner_ar text,          -- responsible person / committee
  status text default 'pending',         -- pending | in_progress | completed | overdue
  progress int default 0,
  completed_at date,
  sort_order int default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Form / Survey sections (managed categories with delete protection in the app layer)
create table if not exists form_sections (
  id text primary key default gen_random_uuid()::text,
  name_en text not null, name_ar text not null,
  description_en text, description_ar text,
  sort_order int default 0,
  status text default 'active',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists survey_sections (
  id text primary key default gen_random_uuid()::text,
  name_en text not null, name_ar text not null,
  description_en text, description_ar text,
  sort_order int default 0,
  status text default 'active',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Regulation documents (official PDFs, editions, publish status)
create table if not exists regulation_docs (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_ar text not null,
  category text not null,                -- bylaw | executive | grading | transfer | graduation
  edition_id text not null,              -- '2020' | '2023' | '2026'
  description_en text, description_ar text,
  file_url text,                         -- Supabase Storage object path (official PDF)
  effective_date date,
  approved_date date,
  published_by_en text, published_by_ar text,
  status text default 'active',          -- active | draft | archived
  sort_order int default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Study plan rows (program × edition × level × semester × course)
create table if not exists study_plans (
  id uuid primary key default gen_random_uuid(),
  program_id uuid references programs(id) on delete cascade,
  edition_id text not null,              -- '2020' | '2023' | '2026'
  level int not null,                    -- year 1..4
  semester int not null,                  -- 1..8
  course_code text not null,
  course_title_en text not null, course_title_ar text not null,
  credits int not null default 3,
  course_type text not null,             -- core | elective | university
  prereqs text[] default '{}',
  sort_order int default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Cohorts (regulation versions × student cohorts) and student assignment
create table if not exists cohorts (
  id uuid primary key default gen_random_uuid(),
  label_en text not null, label_ar text not null,
  edition_id text not null,
  academic_year text,
  effective_from date,
  effective_to date,
  student_count int default 0,
  status text default 'active',          -- active | closed
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists cohort_students (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references user_profiles(id) on delete cascade,
  cohort_id uuid references cohorts(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (student_id, cohort_id)
);

-- Evidence ↔ standard/criterion structured linking (institutional vs programmatic)
alter table standards add column if not exists track text default 'institutional';  -- institutional | program
alter table evidence add column if not exists standard_id uuid references standards(id) on delete set null;
alter table evidence add column if not exists criterion text;            -- sub-standard code e.g. '1.1', 'P1.2'
alter table evidence add column if not exists track text default 'institutional';
alter table evidence add column if not exists description_en text;
alter table evidence add column if not exists description_ar text;

-- Committees: staff-directory member links + terms of office
alter table committees add column if not exists start_date date;
alter table committees add column if not exists end_date date;
create table if not exists committee_members (
  id uuid primary key default gen_random_uuid(),
  committee_id uuid references committees(id) on delete cascade,
  staff_id uuid references staff_members(id) on delete cascade,
  position text not null default 'member',  -- chair | coordinator | member
  note_en text, note_ar text,
  unique (committee_id, staff_id)
);
-- prevent accidental deletion of a committee with assigned members / open tasks
create or replace function protect_committee_deletion() returns trigger
language plpgsql as $$
begin
  if exists (select 1 from committee_members where committee_id = old.id) then
    raise exception 'Committee still has members — remove them first.';
  end if;
  return old;
end $$;
drop trigger if exists committee_delete_guard on committees;
create trigger committee_delete_guard before delete on committees
  for each row execute function protect_committee_deletion();

-- ----------------------------------------------------------------------------
-- Automatic audit trigger (applied to every domain table)
-- ----------------------------------------------------------------------------
create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_actor text;
  v_action text;
begin
  begin
    v_actor := coalesce(
      (select full_name_en from user_profiles where id = auth.uid()),
      current_setting('request.jwt.claims', true)::jsonb->>'email',
      'system'
    );
  exception when others then v_actor := 'system'; end;

  v_action := case tg_op
    when 'INSERT' then 'create'
    when 'UPDATE' then 'edit'
    when 'DELETE' then 'delete' end;

  insert into audit_logs (actor, action, entity, target, summary_en)
  values (
    v_actor, v_action, tg_table_name,
    coalesce(to_jsonb(new)->>'id', to_jsonb(old)->>'id'),
    v_action || ' ' || tg_table_name
  );
  return coalesce(new, old);
end $$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'user_profiles','departments','programs','staff_members','courses',
    'news','events','announcements','gallery','videos','testimonials',
    'student_life','org_charts','partnerships','standards','evidence',
    'strategic_goals','committees','improvement_actions',
    'form_categories','form_templates','form_requests',
    'survey_templates','survey_questions','survey_responses',
    'regulations','regulation_editions',
    'journal_issues','journal_articles','editorial_board',
    'research_projects','publications',
    'service_requests','internships','student_activities','advising_sessions',
    'labs','equipment','maintenance_requests','app_settings',
    'blog_categories','about_sections','dean_message','partnership_categories',
    'swot_items','form_sections','survey_sections','regulation_docs',
    'study_plans','cohorts','cohort_students','committee_members'
  ]
  loop
    execute format('drop trigger if exists audit_on_%s on %I', t, t);
    execute format('create trigger audit_on_%s after insert or update or delete on %I
                    for each row execute function public.audit_row()', t, t);
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- Row Level Security
--   * Public website content  -> readable by everyone (anon)
--   * Everything else         -> readable by any signed-in user
--   * Writes                  -> only roles granted the entity in role_entity_perms
-- ----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'user_profiles','role_entity_perms','departments','programs','staff_members',
    'courses','news','events','announcements','gallery','videos','testimonials',
    'student_life','org_charts','partnerships','standards','evidence',
    'strategic_goals','committees','improvement_actions',
    'form_categories','form_templates','form_requests',
    'survey_templates','survey_questions','survey_responses',
    'regulations','regulation_editions',
    'journal_issues','journal_articles','editorial_board',
    'research_projects','publications',
    'service_requests','internships','student_activities','advising_sessions',
    'labs','equipment','maintenance_requests','app_settings',
    'blog_categories','about_sections','dean_message','partnership_categories',
    'swot_items','form_sections','survey_sections','regulation_docs',
    'study_plans','cohorts','cohort_students','committee_members'
  ]
  loop
    execute format('alter table %I enable row level security', t);

    execute format('drop policy if exists read_%s on %I', t, t);
    execute format('create policy read_%s on %I for select
                    using (auth.uid() is not null)', t, t);

    execute format('drop policy if exists write_%s on %I', t, t);
    execute format('create policy write_%s on %I for all
                    using (public.can_act(''edit'', %L))
                    with check (public.can_act(''edit'', %L))', t, t, t, t);
  end loop;
end $$;

-- Public (anon) read access for the public college website content
do $$
declare
  t text;
begin
  foreach t in array array[
    'departments','programs','staff_members','courses','news','events',
    'announcements','gallery','videos','testimonials','student_life',
    'org_charts','partnerships','regulations','journal_issues','journal_articles',
    'about_sections','dean_message','blog_categories','partnership_categories',
    'regulation_docs','study_plans','cohorts'
  ]
  loop
    execute format('drop policy if exists anon_read_%s on %I', t, t);
    execute format('create policy anon_read_%s on %I for select
                    using (true)', t, t);
  end loop;
end $$;

-- audit_logs: append-only, readable by admins only
alter table audit_logs enable row level security;
drop policy if exists read_audit_logs on audit_logs;
create policy read_audit_logs on audit_logs for select
  using (public.can_act('view', 'users'));
drop policy if exists insert_audit_logs on audit_logs;
create policy insert_audit_logs on audit_logs for insert
  with check (auth.uid() is not null);

-- ----------------------------------------------------------------------------
-- File storage bucket (evidence, regulations, forms, media)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('fcit-files', 'fcit-files', true)
on conflict (id) do nothing;

drop policy if exists "fcit files read" on storage.objects;
create policy "fcit files read" on storage.objects for select
  using (bucket_id = 'fcit-files');

drop policy if exists "fcit files write" on storage.objects;
create policy "fcit files write" on storage.objects for insert
  with check (bucket_id = 'fcit-files' and auth.uid() is not null);

-- ----------------------------------------------------------------------------
-- Seed: the 10 demo accounts (production: pair with Supabase Auth users)
-- ----------------------------------------------------------------------------
insert into user_profiles (email, full_name_en, full_name_ar, role, title_en, title_ar, department) values
  ('dean.fcit@iu.edu.eg',   'Prof. Dr. Lamiaa El-Refaai', 'أ.د. لمياء الرفاعي',      'dean',            'Dean of the Faculty',                  'عميد الكلية',                      'Office of the Dean'),
  ('admin@iu.edu.eg',       'Eng. Amira Hassan',          'م. أميرة حسن',             'super_admin',      'System Director',                      'مديرة النظام',                     'IT Center'),
  ('vice.fcit@iu.edu.eg',   'Assoc. Prof. Karim El-Sayed', 'أ.د. كريم السيد',          'vice_dean',        'Vice Dean for Education & Students',    'وكيل الكلية للتعليم والطلاب',      'Office of the Dean'),
  ('quality.fcit@iu.edu.eg','Dr. Nourhan Adel',            'د. نورهان عادل',           'quality_manager',  'Quality Assurance Manager',            'مديرة ضمان الجودة',                'Quality Unit'),
  ('head.cs@iu.edu.eg',     'Prof. Hoda Mansour',          'أ.د. هدى منصور',           'dept_head',        'Head of Computer Science',             'رئيس قسم علوم الحاسب',              'Computer Science'),
  ('qa.member@iu.edu.eg',   'Dr. Youssef Tarek',           'د. يوسف طارق',             'quality_member',   'Quality Committee Member',             'عضو لجنة الجودة',                  'Quality Unit'),
  ('m.fawzi@iu.edu.eg',     'Dr. Mariam Fawzi',             'د. مريم فوزي',             'staff',            'Assistant Professor',                  'أستاذ مساعد',                      'Information Systems'),
  ('s.ragab@iu.edu.eg',     'Mr. Sameh Ragab',             'أ. سمح رجب',               'admin_staff',      'Student Affairs Officer',              'مسؤول شؤون الطلاب',                'Student Affairs'),
  ('s2023001@iu.edu.eg',    'Ahmed El-Sayed',              'أحمد السيد',               'student',          'Student — Level 3',                   'طالب — المستوى الثالث',            'Computer Science'),
  ('content@iu.edu.eg',     'Ms. Dina Maged',              'أ. دينا مجدي',             'editor',           'Portal Content Editor',                'محررة محتوى البوابة',              'Media Office')
on conflict (email) do nothing;

-- ----------------------------------------------------------------------------
-- Seed: permission matrix (mirror of ROLE_ENTITIES in src/lib/rbac.ts)
-- actions: view | create | edit | delete | approve | publish
-- ----------------------------------------------------------------------------
insert into role_entity_perms (role, entity, actions) values
  -- super_admin is handled by a wildcard inside can_act(); no rows needed.
  ('dean', '*', array['view','edit','approve','publish']),

  ('vice_dean', 'staff_members',     array['view','create','edit']),
  ('vice_dean', 'standards',         array['view','create','edit']),
  ('vice_dean', 'evidence',          array['view','create','edit']),
  ('vice_dean', 'strategic_goals',   array['view','create','edit']),
  ('vice_dean', 'committees',        array['view','create','edit']),
  ('vice_dean', 'improvement',       array['view','create','edit']),
  ('vice_dean', 'requests',          array['view','edit','approve','publish']),
  ('vice_dean', 'surveys',           array['view','create','edit']),
  ('vice_dean', 'service_requests',  array['view','edit','approve','publish']),
  ('vice_dean', 'activities',        array['view','create','edit','delete']),
  ('vice_dean', 'advising',          array['view','create','edit','delete']),
  ('vice_dean', 'internships',       array['view','edit','approve','publish']),
  ('vice_dean', 'courses',           array['view','create','edit']),
  ('vice_dean', 'rules',             array['view','create','edit']),

  ('quality_manager', 'standards',        array['view','create','edit','delete','approve','publish']),
  ('quality_manager', 'evidence',         array['view','create','edit','delete','approve','publish']),
  ('quality_manager', 'strategic_goals',  array['view','create','edit','delete','approve','publish']),
  ('quality_manager', 'committees',       array['view','create','edit','delete','approve','publish']),
  ('quality_manager', 'improvement',      array['view','create','edit','delete','approve','publish']),
  ('quality_manager', 'surveys',          array['view','create','edit','delete','approve','publish']),
  ('quality_manager', 'form_templates',   array['view','create','edit','delete','approve','publish']),
  ('quality_manager', 'requests',         array['view','edit','approve','publish']),
  ('quality_manager', 'announcements',    array['view','create','edit']),

  ('dept_head', 'staff_members',     array['view','create','edit']),
  ('dept_head', 'courses',           array['view','create','edit']),
  ('dept_head', 'rules',             array['view','create','edit']),
  ('dept_head', 'research_projects', array['view','create','edit','delete','approve','publish']),
  ('dept_head', 'internships',       array['view','edit','approve','publish']),
  ('dept_head', 'advising',          array['view','create','edit']),
  ('dept_head', 'form_templates',    array['view','create','edit']),

  ('quality_member', 'evidence',    array['view','create','edit']),
  ('quality_member', 'improvement', array['view','create','edit']),
  ('quality_member', 'committees',  array['view','create','edit']),

  ('staff', 'requests',          array['view','create']),
  ('staff', 'articles',          array['view','create']),
  ('staff', 'research_projects', array['view','create']),

  ('admin_staff', 'news',             array['view','create','edit','delete']),
  ('admin_staff', 'events',           array['view','create','edit','delete']),
  ('admin_staff', 'announcements',    array['view','create','edit','delete']),
  ('admin_staff', 'gallery',          array['view','create','edit','delete']),
  ('admin_staff', 'videos',           array['view','create','edit','delete']),
  ('admin_staff', 'testimonials',     array['view','create','edit','delete']),
  ('admin_staff', 'service_requests', array['view','edit','approve','publish']),
  ('admin_staff', 'activities',       array['view','create','edit','delete']),
  ('admin_staff', 'internships',      array['view','create','edit']),
  ('admin_staff', 'maintenance',      array['view','create','edit','delete']),
  ('admin_staff', 'labs',             array['view','create','edit']),

  ('student', 'requests',         array['view','create']),
  ('student', 'service_requests', array['view','create']),

  ('editor', 'news',         array['view','create','edit','delete']),
  ('editor', 'events',       array['view','create','edit','delete']),
  ('editor', 'announcements', array['view','create','edit','delete']),
  ('editor', 'gallery',      array['view','create','edit','delete']),
  ('editor', 'videos',       array['view','create','edit','delete']),
  ('editor', 'partnerships', array['view','create','edit','delete']),
  ('editor', 'student_life', array['view','create','edit','delete']),
  ('editor', 'testimonials', array['view','create','edit','delete']),
  ('editor', 'org_charts',   array['view','create','edit','delete'])
on conflict (role, entity) do nothing;

-- ============================================================================
-- Done: 40+ tables, RLS on everything, automatic audit trail, storage bucket.
-- Next step: see supabase/README.md to connect the app.
-- ============================================================================
