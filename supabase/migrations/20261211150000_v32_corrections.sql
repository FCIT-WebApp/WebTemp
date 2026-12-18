-- ============================================================================
-- V3.2 corrections & functional completion
--  A. Publications: slug, bilingual title/venue, abstract, summary, Google
--     Scholar link, PDF (uploaded file in public-documents or external link).
--     Research projects: full description. Student activities: categories
--     used by the application.
--  B. Audience & eligibility (shared by forms and surveys):
--     audience_valid(), audience_matches(), current_academic_year().
--  C. Forms & requests: form_templates (audience, availability window,
--     status) and form_requests (server-set requester/status/history,
--     eligibility + required fields checked by a trigger), private bucket
--     request-attachments.
--  D. Surveys: surveys (structured bilingual questions, audience, open/close
--     dates), survey_responses (own answers only, single submission unless
--     allowed, answers validated), survey_results() / survey_monitoring()
--     for management without respondent identities.
-- Idempotent: the DB test runner applies every migration twice.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- A. Publications, research projects, student activities
-- ---------------------------------------------------------------------------
alter table public.publications
  add column if not exists slug        text,
  add column if not exists title_ar    text,
  add column if not exists venue_ar    text,
  add column if not exists abstract_en text,
  add column if not exists abstract_ar text,
  add column if not exists summary_en  text,
  add column if not exists summary_ar  text,
  add column if not exists scholar_url text,
  add column if not exists pdf_url     text,
  add column if not exists pdf_path    text,
  add column if not exists pdf_name    text,
  add column if not exists pdf_size    bigint;

update public.publications
   set slug = coalesce(nullif(trim(both '-' from left(regexp_replace(lower(title), '[^a-z0-9]+', '-', 'g'), 100)), ''), 'publication')
              || '-' || left(md5(id), 6)
 where slug is null;
alter table public.publications alter column slug set not null;
create unique index if not exists publications_slug_key on public.publications (slug);
do $$ begin
  alter table public.publications add constraint publications_slug_format check (slug ~ '^[a-z0-9-]{2,120}$');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.publications add constraint publications_links check (
        (scholar_url is null or scholar_url ~ '^https://scholar\.google\.[a-z.]+/')
    and (pdf_url is null or pdf_url ~ '^https://')
    and (pdf_path is null or pdf_path ~ '^publications/[A-Za-z0-9/_.-]+\.pdf$')
    and (pdf_size is null or pdf_size between 1 and 26214400));
exception when duplicate_object then null; end $$;

alter table public.research_projects
  add column if not exists description_en text,
  add column if not exists description_ar text;

alter table public.student_activities drop constraint if exists student_activities_category_check;
update public.student_activities set category = case category
  when 'clubs' then 'club' when 'competitions' then 'competition' when 'hackathons' then 'competition'
  when 'workshops' then 'workshop' when 'cultural' then 'other' else category end;
alter table public.student_activities add constraint student_activities_category_check
  check (category in ('club', 'competition', 'workshop', 'volunteering', 'sports', 'career', 'other'));

-- PDFs of published publications are readable by everyone (signed URLs are
-- created with the visitor's own rights); publication editors may upload.
drop policy if exists public_documents_publications_read on storage.objects;
create policy public_documents_publications_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'public-documents' and exists (
    select 1 from public.publications p
    where p.pdf_path = storage.objects.name and public.is_publicly_visible(p.status, p.deleted_at, p.publish_at, p.expires_at)));
drop policy if exists public_documents_publications_staff on storage.objects;
create policy public_documents_publications_staff on storage.objects for select to authenticated
  using (bucket_id = 'public-documents' and name like 'publications/%' and public.has_permission('publications', 'edit'));
drop policy if exists public_documents_publications_write on storage.objects;
create policy public_documents_publications_write on storage.objects for insert to authenticated
  with check (bucket_id = 'public-documents' and name ~ '^publications/[A-Za-z0-9/_.-]+\.pdf$'
              and (public.has_permission('publications', 'edit') or public.has_permission('publications', 'create')));

-- ---------------------------------------------------------------------------
-- B. Audience & eligibility
-- ---------------------------------------------------------------------------
create or replace function public.norm_dept(p text) returns text
language sql immutable as $$ select nullif(regexp_replace(coalesce(p, ''), '^dept-', ''), '') $$;

create or replace function public.current_academic_year() returns text
language sql stable as $$
  select case when extract(month from now()) >= 9
              then extract(year from now())::int || '/' || (extract(year from now())::int + 1)
              else (extract(year from now())::int - 1) || '/' || extract(year from now())::int end
$$;

create or replace function public.audience_valid(p jsonb) returns boolean
language plpgsql immutable as $$
declare k text;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return false; end if;
  foreach k in array array['roles', 'departments', 'programmes', 'studentIds', 'levels'] loop
    if p ? k and jsonb_typeof(p -> k) not in ('array', 'null') then return false; end if;
  end loop;
  if p ? 'levels' and jsonb_typeof(p -> 'levels') = 'array' and exists (
       select 1 from jsonb_array_elements(p -> 'levels') x
       where jsonb_typeof(x) <> 'number' or (x #>> '{}')::numeric not between 1 and 6) then return false; end if;
  if coalesce(p ->> 'academicYear', '') <> '' and p ->> 'academicYear' !~ '^\d{4}/\d{4}$' then return false; end if;
  return true;
end $$;

-- Does the audience include this profile? Uses the profile's active role
-- assignments and, for students, their student record (department,
-- programme, level). Only the caller themself, or managers of forms/surveys,
-- may ask about another profile.
create or replace function public.audience_matches(p_audience jsonb, p_profile uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  a     jsonb := coalesce(p_audience, '{}'::jsonb);
  roles jsonb := case when jsonb_typeof(a -> 'roles') = 'array' then a -> 'roles' else '[]'::jsonb end;
  depts jsonb := case when jsonb_typeof(a -> 'departments') = 'array' then a -> 'departments' else '[]'::jsonb end;
  progs jsonb := case when jsonb_typeof(a -> 'programmes') = 'array' then a -> 'programmes' else '[]'::jsonb end;
  lvls  jsonb := case when jsonb_typeof(a -> 'levels') = 'array' then a -> 'levels' else '[]'::jsonb end;
  sids  jsonb := case when jsonb_typeof(a -> 'studentIds') = 'array' then a -> 'studentIds' else '[]'::jsonb end;
  st_id text; st_prog text; st_dept text; st_level int;
  r record;
begin
  if p_profile is null then return false; end if;
  if auth.uid() is not null and p_profile is distinct from auth.uid()
     and not (public.has_permission('surveys', 'view') or public.has_permission('form_templates', 'view')) then
    return false;
  end if;
  if coalesce(a ->> 'academicYear', '') <> '' and a ->> 'academicYear' <> public.current_academic_year() then return false; end if;
  select s.id, s.program_id, s.department_id, s.level into st_id, st_prog, st_dept, st_level
    from public.students s where s.profile_id = p_profile and s.deleted_at is null limit 1;
  for r in
    select ur.role_key, coalesce(ur.department_id, p.department_id) as department_id
      from public.user_roles ur
      join public.profiles p on p.id = ur.profile_id and p.is_active and p.deleted_at is null
      join public.roles ro on ro.key = ur.role_key and ro.is_active
     where ur.profile_id = p_profile and (ur.expires_at is null or ur.expires_at > now())
  loop
    continue when jsonb_array_length(roles) > 0 and not roles ? r.role_key;
    continue when jsonb_array_length(depts) > 0 and not exists (
      select 1 from jsonb_array_elements_text(depts) d
       where public.norm_dept(d) = public.norm_dept(case when r.role_key = 'student' then coalesce(st_dept, r.department_id) else r.department_id end));
    if r.role_key = 'student' then
      continue when jsonb_array_length(sids) > 0 and (st_id is null or not sids ? st_id);
      continue when jsonb_array_length(progs) > 0 and (st_prog is null or not progs ? st_prog);
      continue when jsonb_array_length(lvls) > 0 and (st_level is null or not lvls @> to_jsonb(st_level));
    else
      -- An audience of named students only is not for staff roles.
      continue when jsonb_array_length(sids) > 0 and jsonb_array_length(roles) = 0;
    end if;
    return true;
  end loop;
  return false;
end $$;

-- ---------------------------------------------------------------------------
-- C. Forms & requests
-- ---------------------------------------------------------------------------
create table if not exists public.form_templates (
  id              text primary key default gen_random_uuid()::text,
  code            text not null unique check (code ~ '^[A-Z0-9-]{2,24}$'),
  category        text,
  title_en        text not null check (length(trim(title_en)) > 0),
  title_ar        text not null check (length(trim(title_ar)) > 0),
  description_en  text, description_ar text,
  fields          jsonb not null default '[]' check (public.is_json_array(fields)),
  status          text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  audience        jsonb not null default '{}' check (public.audience_valid(audience)),
  available_from  date,
  available_until date,
  versions        int not null default 1 check (versions >= 1),
  processing_days int check (processing_days is null or processing_days between 0 and 365),
  attributes      jsonb not null default '{}',
  created_at      timestamptz not null default now(),
  created_by      uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at      timestamptz not null default now(),
  updated_by      uuid references public.profiles(id) on delete set null,
  deleted_at      timestamptz,
  constraint form_templates_window check (available_until is null or available_from is null or available_until >= available_from),
  constraint form_templates_publishable check (status <> 'published' or jsonb_array_length(fields) > 0)
);
select public.secure_module_table('public.form_templates', 'form_templates', null, 'created_by');
-- Managers (form_templates:view) see every template; everyone else only the
-- published ones in their window whose audience includes them.
drop policy if exists form_templates_select on public.form_templates;
create policy form_templates_select on public.form_templates for select to authenticated
  using (public.can_access('form_templates', 'view')
         or (deleted_at is null and status = 'published'
             and (available_from is null or available_from <= current_date)
             and (available_until is null or available_until >= current_date)
             and public.audience_matches(audience, (select auth.uid()))));

create or replace function public.form_available(p_template_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.form_templates t
     where t.id = p_template_id and t.deleted_at is null and t.status = 'published'
       and (t.available_from is null or t.available_from <= current_date)
       and (t.available_until is null or t.available_until >= current_date)
       and public.audience_matches(t.audience, auth.uid()))
$$;

create sequence if not exists public.form_request_seq;
create table if not exists public.form_requests (
  id             text primary key default ('REQ-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.form_request_seq')::text, 5, '0')),
  template_id    text not null references public.form_templates(id) on delete restrict,
  requester_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  department_id  text references public.departments(id) on delete set null,
  title_en       text not null default '', title_ar text not null default '',
  requester_name_en text, requester_name_ar text,
  data           jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  attachments    jsonb not null default '[]' check (public.is_json_array(attachments)),
  step           int not null default 0 check (step between -1 and 4),
  status         text not null default 'pending'
                 check (status in ('pending', 'in_progress', 'under_review', 'approved', 'completed', 'rejected', 'cancelled')),
  history        jsonb not null default '[]' check (public.is_json_array(history)),
  submitted_at   timestamptz not null default now(),
  attributes     jsonb not null default '{}',
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles(id) on delete set null,
  deleted_at     timestamptz
);
create index if not exists form_requests_requester_idx on public.form_requests (requester_id, submitted_at desc);
create index if not exists form_requests_department_idx on public.form_requests (department_id, status);
select public.secure_module_table('public.form_requests', 'requests', 'department_id', 'requester_id');

drop policy if exists form_requests_select on public.form_requests;
create policy form_requests_select on public.form_requests for select to authenticated
  using (requester_id = (select auth.uid())
         or (public.can_access('requests', 'view', department_id, requester_id)
             and (deleted_at is null or public.can_access('requests', 'delete', department_id, requester_id))));
drop policy if exists form_requests_insert on public.form_requests;
create policy form_requests_insert on public.form_requests for insert to authenticated
  with check (requester_id = (select auth.uid()) and public.has_permission('requests', 'create') and public.form_available(template_id));
drop policy if exists form_requests_update on public.form_requests;
create policy form_requests_update on public.form_requests for update to authenticated
  using (public.can_access('requests', 'approve', department_id, null) or public.can_access('requests', 'edit', department_id, null))
  with check (public.can_access('requests', 'approve', department_id, null) or public.can_access('requests', 'edit', department_id, null));

-- Server-set fields, eligibility and required fields on submission; reviewers
-- may only move the request through its workflow.
create or replace function public.form_request_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  t public.form_templates;
  f jsonb;
  v jsonb;
  me public.profiles;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null then return new; end if; -- trusted context (seeding)
    select * into t from public.form_templates where id = new.template_id;
    if not found or not public.form_available(new.template_id) then
      raise exception 'form_not_available_for_you' using errcode = '42501';
    end if;
    select * into me from public.profiles where id = auth.uid();
    new.requester_id := auth.uid();
    new.status := 'pending';
    new.step := 0;
    new.submitted_at := now();
    new.title_en := t.title_en || ' — ' || coalesce(nullif(me.full_name_en, ''), me.email);
    new.title_ar := t.title_ar || ' — ' || coalesce(nullif(me.full_name_ar, ''), nullif(me.full_name_en, ''), me.email);
    new.requester_name_en := coalesce(nullif(me.full_name_en, ''), me.email);
    new.requester_name_ar := coalesce(nullif(me.full_name_ar, ''), nullif(me.full_name_en, ''), me.email);
    new.department_id := coalesce(
      (select d.id from public.departments d where d.id = new.department_id),
      (select s.department_id from public.students s where s.profile_id = auth.uid() and s.deleted_at is null limit 1),
      me.department_id);
    new.history := jsonb_build_array(jsonb_build_object(
      'step', 0, 'actor', jsonb_build_object('en', new.requester_name_en, 'ar', new.requester_name_ar),
      'at', to_char(now(), 'YYYY-MM-DD'), 'note', jsonb_build_object('en', 'Submitted through the portal', 'ar', 'قُدّم عبر البوابة')));
    -- Only known fields; every required field answered; attachments belong to the requester.
    if exists (select 1 from jsonb_object_keys(new.data) k
                where not exists (select 1 from jsonb_array_elements(t.fields) x where x ->> 'id' = k)) then
      raise exception 'unknown_field' using errcode = '23514';
    end if;
    for f in select * from jsonb_array_elements(t.fields) loop
      v := new.data -> (f ->> 'id');
      if coalesce((f ->> 'required')::boolean, false) and (v is null or v = 'null'::jsonb or v = '""'::jsonb) then
        raise exception 'required_field_missing:%', f ->> 'id' using errcode = '23514';
      end if;
      if f ->> 'type' = 'file' and v is not null and v <> 'null'::jsonb
         and (jsonb_typeof(v) <> 'object' or split_part(coalesce(v ->> 'path', ''), '/', 1) <> auth.uid()::text) then
        raise exception 'attachment_not_yours' using errcode = '42501';
      end if;
    end loop;
    return new;
  end if;
  -- UPDATE: what the requester submitted is immutable.
  if new.template_id is distinct from old.template_id or new.requester_id is distinct from old.requester_id
     or new.data is distinct from old.data or new.attachments is distinct from old.attachments
     or new.submitted_at is distinct from old.submitted_at or new.title_en is distinct from old.title_en then
    raise exception 'request_fields_locked' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists form_request_guard on public.form_requests;
create trigger form_request_guard before insert or update on public.form_requests
  for each row execute function public.form_request_guard();

-- Private attachments: <bucket>/<requester uid>/<uuid>.<ext>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('request-attachments', 'request-attachments', false, 10485760, array['application/pdf', 'image/png', 'image/jpeg'])
on conflict (id) do nothing;
drop policy if exists request_attachments_insert on storage.objects;
create policy request_attachments_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'request-attachments' and split_part(name, '/', 1) = (select auth.uid())::text
              and public.has_permission('requests', 'create'));
drop policy if exists request_attachments_select on storage.objects;
create policy request_attachments_select on storage.objects for select to authenticated
  using (bucket_id = 'request-attachments' and (
    split_part(name, '/', 1) = (select auth.uid())::text
    or exists (select 1 from public.form_requests r
                where r.attachments @> jsonb_build_array(jsonb_build_object('path', storage.objects.name))
                  and public.can_access('requests', 'view', r.department_id, r.requester_id))));

-- ---------------------------------------------------------------------------
-- D. Surveys
-- ---------------------------------------------------------------------------
create or replace function public.survey_questions_valid(p jsonb) returns boolean
language plpgsql immutable as $$
declare q jsonb; ids text[] := '{}';
begin
  if p is null or jsonb_typeof(p) <> 'array' then return false; end if;
  for q in select * from jsonb_array_elements(p) loop
    if jsonb_typeof(q) <> 'object' then return false; end if;
    if coalesce(q ->> 'id', '') !~ '^[A-Za-z0-9_-]{1,40}$' or (q ->> 'id') = any(ids) then return false; end if;
    ids := ids || (q ->> 'id');
    if coalesce(q ->> 'type', '') not in ('short_text', 'long_text', 'single_choice', 'multi_choice', 'dropdown',
                                         'rating', 'likert', 'yes_no', 'number', 'date') then return false; end if;
    if length(trim(coalesce(q #>> '{title,en}', ''))) = 0 then return false; end if;
    if q ->> 'type' in ('single_choice', 'multi_choice', 'dropdown') then
      if coalesce(jsonb_typeof(q -> 'options'), '') <> 'array' then return false; end if;
      if jsonb_array_length(q -> 'options') < 2 then return false; end if;
      if exists (select 1 from jsonb_array_elements(q -> 'options') o
                  where jsonb_typeof(o) <> 'object' or coalesce(o ->> 'id', '') = ''
                     or length(trim(coalesce(o #>> '{label,en}', ''))) = 0) then return false; end if;
    end if;
  end loop;
  return true;
end $$;

create or replace function public.survey_answers_valid(p_questions jsonb, p_answers jsonb, p_require boolean) returns boolean
language plpgsql immutable as $$
declare q jsonb; v jsonb; t text; lo numeric; hi numeric;
begin
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then return false; end if;
  if exists (select 1 from jsonb_object_keys(p_answers) k
              where not exists (select 1 from jsonb_array_elements(p_questions) x where x ->> 'id' = k)) then return false; end if;
  for q in select * from jsonb_array_elements(p_questions) loop
    v := p_answers -> (q ->> 'id');
    t := q ->> 'type';
    if v is null or v = 'null'::jsonb or v = '""'::jsonb or v = '[]'::jsonb then
      if p_require and coalesce((q ->> 'required')::boolean, false) then return false; end if;
      continue;
    end if;
    if t in ('single_choice', 'dropdown') then
      if jsonb_typeof(v) <> 'string' or not exists (select 1 from jsonb_array_elements(q -> 'options') o where o ->> 'id' = v #>> '{}') then return false; end if;
    elsif t = 'multi_choice' then
      if jsonb_typeof(v) <> 'array' or exists (select 1 from jsonb_array_elements(v) a
           where jsonb_typeof(a) <> 'string' or not exists (select 1 from jsonb_array_elements(q -> 'options') o where o ->> 'id' = a #>> '{}')) then return false; end if;
    elsif t in ('rating', 'likert') then
      lo := case when t = 'likert' then 1 else coalesce((q #>> '{scale,min}')::numeric, 1) end;
      hi := case when t = 'likert' then 5 else coalesce((q #>> '{scale,max}')::numeric, 5) end;
      if jsonb_typeof(v) <> 'number' or (v #>> '{}')::numeric not between lo and hi or (v #>> '{}')::numeric <> trunc((v #>> '{}')::numeric) then return false; end if;
    elsif t = 'number' then
      if jsonb_typeof(v) <> 'number'
         or (q #>> '{number,min}' is not null and (v #>> '{}')::numeric < (q #>> '{number,min}')::numeric)
         or (q #>> '{number,max}' is not null and (v #>> '{}')::numeric > (q #>> '{number,max}')::numeric) then return false; end if;
    elsif t = 'yes_no' then
      if jsonb_typeof(v) <> 'boolean' then return false; end if;
    elsif t = 'date' then
      if jsonb_typeof(v) <> 'string' or (v #>> '{}') !~ '^\d{4}-\d{2}-\d{2}$' then return false; end if;
    else
      if jsonb_typeof(v) <> 'string' or length(v #>> '{}') > 5000 then return false; end if;
    end if;
  end loop;
  return true;
end $$;

create table if not exists public.surveys (
  id                text primary key default gen_random_uuid()::text,
  code              text unique check (code is null or code ~ '^[A-Z0-9-]{2,24}$'),
  category          text,
  title_en          text not null check (length(trim(title_en)) > 0),
  title_ar          text not null default '',
  description_en    text, description_ar text,
  questions         jsonb not null default '[]' check (public.survey_questions_valid(questions)),
  status            text not null default 'draft' check (status in ('draft', 'published', 'closed', 'archived')),
  audience          jsonb not null default '{}' check (public.audience_valid(audience)),
  opens_at          timestamptz,
  closes_at         timestamptz,
  estimated_minutes int check (estimated_minutes is null or estimated_minutes between 1 and 240),
  anonymous         boolean not null default true,
  allow_multiple    boolean not null default false,
  illustrative      boolean not null default false,
  attributes        jsonb not null default '{}',
  created_at        timestamptz not null default now(),
  created_by        uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at        timestamptz not null default now(),
  updated_by        uuid references public.profiles(id) on delete set null,
  deleted_at        timestamptz,
  constraint surveys_window check (closes_at is null or opens_at is null or closes_at > opens_at),
  constraint surveys_publishable check (status = 'draft' or (jsonb_array_length(questions) > 0 and length(trim(title_ar)) > 0))
);
select public.secure_module_table('public.surveys', 'surveys', null, 'created_by');
drop policy if exists surveys_select on public.surveys;
create policy surveys_select on public.surveys for select to authenticated
  using (public.can_access('surveys', 'view')
         or (deleted_at is null and status in ('published', 'closed') and public.audience_matches(audience, (select auth.uid()))));

create table if not exists public.survey_responses (
  id            text primary key default gen_random_uuid()::text,
  survey_id     text not null references public.surveys(id) on delete cascade,
  respondent_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  status        text not null default 'in_progress' check (status in ('in_progress', 'submitted')),
  answers       jsonb not null default '{}' check (jsonb_typeof(answers) = 'object'),
  started_at    timestamptz not null default now(),
  submitted_at  timestamptz,
  updated_at    timestamptz not null default now(),
  constraint survey_responses_submitted check ((status = 'submitted') = (submitted_at is not null))
);
create index if not exists survey_responses_survey_idx on public.survey_responses (survey_id, status);
create unique index if not exists survey_responses_one_open on public.survey_responses (survey_id, respondent_id) where status = 'in_progress';
alter table public.survey_responses enable row level security;
-- Respondents read and change only their own answers; managers use
-- survey_results() (no identities). No audit trigger: the audit log would
-- otherwise link answers to people.
drop policy if exists survey_responses_select on public.survey_responses;
create policy survey_responses_select on public.survey_responses for select to authenticated
  using (respondent_id = (select auth.uid()));
drop policy if exists survey_responses_insert on public.survey_responses;
create policy survey_responses_insert on public.survey_responses for insert to authenticated
  with check (respondent_id = (select auth.uid()) and public.has_permission('survey_responses', 'create'));
drop policy if exists survey_responses_update on public.survey_responses;
create policy survey_responses_update on public.survey_responses for update to authenticated
  using (respondent_id = (select auth.uid()) and status = 'in_progress')
  with check (respondent_id = (select auth.uid()));

create or replace function public.survey_response_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare s public.surveys;
begin
  if auth.uid() is null then return new; end if; -- trusted context (seeding)
  select * into s from public.surveys where id = new.survey_id and deleted_at is null;
  if not found then raise exception 'survey_not_found' using errcode = '42501'; end if;
  if tg_op = 'INSERT' then
    new.respondent_id := auth.uid();
    new.started_at := now();
  else
    if old.respondent_id is distinct from auth.uid() then raise exception 'not_your_response' using errcode = '42501'; end if;
    if old.status = 'submitted' then raise exception 'response_already_submitted' using errcode = '42501'; end if;
    new.respondent_id := old.respondent_id;
    new.survey_id := old.survey_id;
    new.started_at := old.started_at;
  end if;
  if s.status <> 'published' or (s.opens_at is not null and s.opens_at > now()) or (s.closes_at is not null and s.closes_at < now()) then
    raise exception 'survey_not_open' using errcode = '42501';
  end if;
  if not public.audience_matches(s.audience, auth.uid()) then
    raise exception 'survey_not_assigned' using errcode = '42501';
  end if;
  if tg_op = 'INSERT' and not s.allow_multiple and exists (
       select 1 from public.survey_responses r where r.survey_id = new.survey_id and r.respondent_id = auth.uid()) then
    raise exception 'already_responded' using errcode = '23505';
  end if;
  if not public.survey_answers_valid(s.questions, new.answers, new.status = 'submitted') then
    raise exception 'answers_invalid' using errcode = '23514';
  end if;
  new.submitted_at := case when new.status = 'submitted' then now() else null end;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists survey_response_guard on public.survey_responses;
create trigger survey_response_guard before insert or update on public.survey_responses
  for each row execute function public.survey_response_guard();

-- Management: submitted answers without identities.
create or replace function public.survey_results(p_survey_id text)
returns table (answers jsonb, submitted_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can_access('surveys', 'view') then
    raise exception 'permission_denied:surveys:view' using errcode = '42501';
  end if;
  return query
    select r.answers, r.submitted_at from public.survey_responses r
     where r.survey_id = p_survey_id and r.status = 'submitted'
     order by r.submitted_at;
end $$;

create or replace function public.survey_monitoring(p_survey_id text)
returns table (assigned bigint, in_progress bigint, submitted bigint)
language plpgsql stable security definer set search_path = public as $$
declare a jsonb;
begin
  if not public.can_access('surveys', 'view') then
    raise exception 'permission_denied:surveys:view' using errcode = '42501';
  end if;
  select s.audience into a from public.surveys s where s.id = p_survey_id;
  return query select
    (select count(*) from public.profiles p where p.is_active and p.deleted_at is null and public.audience_matches(a, p.id)),
    (select count(*) from public.survey_responses r where r.survey_id = p_survey_id and r.status = 'in_progress'),
    (select count(*) from public.survey_responses r where r.survey_id = p_survey_id and r.status = 'submitted');
end $$;

revoke all on function public.survey_results(text) from anon;
revoke all on function public.survey_monitoring(text) from anon;
grant select, insert, update on public.survey_responses to authenticated;
grant select, insert, update, delete on public.form_templates, public.form_requests, public.surveys to authenticated;
grant usage on sequence public.form_request_seq to authenticated;
