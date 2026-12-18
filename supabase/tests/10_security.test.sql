-- ============================================================================
-- Security, RLS, workflow and audit assertions.
-- Each block runs in its own transaction and is rolled back.
-- A failing assertion raises an exception → psql stops with a non-zero code.
-- ============================================================================
\set QUIET on
set client_min_messages = notice;
\set VERBOSITY terse
\o /dev/null

-- ---------------------------------------------------------------------------
-- Test helpers & fixtures (committed once, as the superuser)
-- ---------------------------------------------------------------------------
create schema if not exists tests;
grant usage on schema tests to anon, authenticated;

create or replace function tests.ok(p_cond boolean, p_name text) returns void
language plpgsql as $$
begin
  if p_cond is distinct from true then
    raise exception 'FAILED: %', p_name;
  end if;
  raise notice 'ok - %', p_name;
end $$;

-- Runs p_sql and returns the SQLSTATE it raised (or 'none').
create or replace function tests.sqlstate_of(p_sql text) returns text
language plpgsql as $$
begin
  execute p_sql;
  return 'none';
exception when others then
  return sqlstate;
end $$;

create or replace function tests.rows_affected(p_sql text) returns int
language plpgsql as $$
declare n int;
begin
  execute p_sql;
  get diagnostics n = row_count;
  return n;
end $$;


create or replace function tests.uid_of(p_email text) returns text
language sql stable security definer as $$ select id::text from auth.users where email = p_email $$;
grant execute on function tests.uid_of(text) to anon, authenticated;

-- Act as a user (or anonymous when p_email is null) for the rest of the transaction.
create or replace function tests.act_as(p_email text) returns void
language plpgsql as $$
begin
  if p_email is null then
    perform set_config('request.jwt.claim.sub', '', true);
    perform set_config('role', 'anon', true);
  else
    perform set_config('request.jwt.claim.sub', tests.uid_of(p_email), true);
    perform set_config('role', 'authenticated', true);
  end if;
end $$;

grant execute on all functions in schema tests to anon, authenticated;

-- Users
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000001', 'admin@test'),
  ('00000000-0000-4000-8000-000000000002', 'dean@test'),
  ('00000000-0000-4000-8000-000000000003', 'qm@test'),
  ('00000000-0000-4000-8000-000000000004', 'qmember@test'),
  ('00000000-0000-4000-8000-000000000005', 'head.cs@test'),
  ('00000000-0000-4000-8000-000000000006', 'head.ai@test'),
  ('00000000-0000-4000-8000-000000000007', 'staff.cs@test'),
  ('00000000-0000-4000-8000-000000000008', 'editor@test'),
  ('00000000-0000-4000-8000-000000000009', 'student1@test'),
  ('00000000-0000-4000-8000-000000000010', 'student2@test'),
  ('00000000-0000-4000-8000-000000000011', 'norole@test'),
  ('00000000-0000-4000-8000-000000000012', 'fadmin@test'),
  ('00000000-0000-4000-8000-000000000013', 'multi@test')
on conflict do nothing;

update public.profiles p set department_id = v.dept, full_name_en = v.email
from (values
  ('admin@test', null), ('dean@test', null), ('qm@test', null), ('qmember@test', 'dept-cs'),
  ('head.cs@test', 'dept-cs'), ('head.ai@test', 'dept-ai'), ('staff.cs@test', 'dept-cs'), ('editor@test', null),
  ('student1@test', 'dept-cs'), ('student2@test', 'dept-cs'), ('fadmin@test', null), ('multi@test', 'dept-cs')
) as v(email, dept)
where p.email = v.email;

-- Roles are assignments (user_roles); profiles.role_key is derived.
insert into public.user_roles (profile_id, role_key, is_primary)
select p.id, v.role, true
from (values
  ('admin@test', 'super_admin'), ('dean@test', 'dean'), ('qm@test', 'quality_manager'), ('qmember@test', 'quality_member'),
  ('head.cs@test', 'dept_head'), ('head.ai@test', 'dept_head'), ('staff.cs@test', 'staff'), ('editor@test', 'editor'),
  ('student1@test', 'student'), ('student2@test', 'student'), ('fadmin@test', 'faculty_admin'), ('multi@test', 'staff')
) as v(email, role)
join public.profiles p on p.email = v.email
on conflict do nothing;

-- Accreditation fixtures
insert into public.accreditation_frameworks (id, code, scope, name_en, name_ar)
  values ('fw-test', 'TEST-FW', 'institutional', 'Test framework', 'إطار اختبار') on conflict do nothing;
insert into public.accreditation_standards (id, framework_id, code, title_en, title_ar)
  values ('std-1', 'fw-test', '1', 'Governance', 'الحوكمة'),
         ('std-2', 'fw-test', '2', 'Teaching', 'التعليم') on conflict do nothing;
insert into public.accreditation_criteria (id, standard_id, code, title_en, title_ar)
  values ('cr-1-1', 'std-1', '1.1', 'Mission', 'الرسالة'),
         ('cr-2-1', 'std-2', '2.1', 'Curriculum', 'المناهج') on conflict do nothing;

insert into public.quality_evidence (id, title_en, title_ar, standard_id, criterion_id, department_id, responsible_id, academic_year_id)
values
  ('ev-cs', 'CS evidence', 'دليل علوم الحاسب', 'std-1', 'cr-1-1', 'dept-cs', '00000000-0000-4000-8000-000000000007', '2026-2027'),
  ('ev-ai', 'AI evidence', 'دليل الذكاء الاصطناعي', 'std-2', 'cr-2-1', 'dept-ai', null, '2026-2027'),
  ('ev-qm', 'QM-owned evidence', 'دليل مسؤوليته مدير الجودة', 'std-1', null, null, '00000000-0000-4000-8000-000000000003', '2026-2027')
on conflict do nothing;

insert into public.students (id, student_code, full_name_en, full_name_ar, department_id, profile_id, advisor_id)
values
  ('stu-1', 'S-001', 'Student One', 'الطالب الأول', 'dept-cs', '00000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000007'),
  ('stu-2', 'S-002', 'Student Two', 'الطالب الثاني', 'dept-cs', '00000000-0000-4000-8000-000000000010', null),
  ('stu-3', 'S-003', 'Student Three', 'الطالب الثالث', 'dept-ai', null, null)
on conflict do nothing;

-- ===========================================================================
\echo '── Anonymous visitors'
begin;
insert into public.cms_news (id, slug, title_en, title_ar, status) values
  ('n-draft', 'draft-news', 'Draft', 'مسودة', 'draft'),
  ('n-live', 'live-news', 'Live', 'منشور', 'published');
insert into public.cms_news (id, slug, title_en, title_ar, status, publish_at) values
  ('n-future', 'future-news', 'Scheduled', 'مجدول', 'published', now() + interval '2 days');
insert into public.cms_announcements (id, title_en, title_ar, audience, status) values
  ('a-pub', 'Public', 'عام', 'public', 'published'),
  ('a-int', 'Staff only', 'للعاملين', 'staff', 'published');
select tests.act_as(null);
select tests.ok((select count(*) from public.cms_news) = 1, 'anon sees only the published, live news item');
select tests.ok(not exists (select 1 from public.cms_news where id = 'n-future'), 'scheduled (future) content is hidden from the public');
select tests.ok((select count(*) from public.cms_announcements) = 1, 'anon cannot read internal announcements');
select tests.ok((select count(*) from public.cms_pages) >= 10, 'anon reads published website pages');
select tests.ok((select count(*) from public.departments) = 4, 'anon reads the 4 published departments');
select tests.ok((select count(*) from public.quality_evidence) = 0, 'anon cannot read evidence');
select tests.ok((select count(*) from public.students) = 0, 'anon cannot read student records');
select tests.ok((select count(*) from public.profiles) = 0, 'anon cannot read profiles');
select tests.ok((select count(*) from public.audit_log) = 0, 'anon cannot read the audit log');
select tests.ok(tests.sqlstate_of($$insert into public.cms_news (slug, title_en, title_ar) values ('x-anon', 'x', 'x')$$) = '42501',
                'anon cannot create news');
select tests.ok(tests.sqlstate_of($$select * from public.people_directory$$) = '42501', 'anon cannot query the people directory');
rollback;

-- ===========================================================================
\echo '── CMS publishing workflow'
begin;
select tests.act_as('editor@test');
insert into public.cms_news (id, slug, title_en, title_ar, approved_by, published_by)
  values ('n-wf', 'workflow-news', 'Workflow', 'سير العمل',
          '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002');
select tests.ok((select status from public.cms_news where id = 'n-wf') = 'draft', 'editor creates a draft');
select tests.ok((select approved_by is null and published_by is null from public.cms_news where id = 'n-wf'),
                'workflow stamps cannot be forged on insert');
select tests.ok((select created_by from public.cms_news where id = 'n-wf') = '00000000-0000-4000-8000-000000000008', 'author recorded');
select tests.ok(tests.sqlstate_of($$insert into public.cms_news (slug, title_en, title_ar, status) values ('direct', 'x', 'x', 'published')$$) = '42501',
                'editor cannot publish directly');
update public.cms_news set status = 'under_review' where id = 'n-wf';
select tests.ok((select status = 'under_review' and submitted_by is not null from public.cms_news where id = 'n-wf'), 'editor submits for review');
select tests.ok(tests.sqlstate_of($$update public.cms_news set status = 'approved' where id = 'n-wf'$$) = '42501', 'editor cannot approve');

select tests.act_as('dean@test');
update public.cms_news set status = 'approved' where id = 'n-wf';
select tests.ok((select approved_by from public.cms_news where id = 'n-wf') = '00000000-0000-4000-8000-000000000002', 'dean approves (stamped)');

select tests.act_as('editor@test');
select tests.ok(tests.sqlstate_of($$update public.cms_news set status = 'published' where id = 'n-wf'$$) = '42501', 'editor cannot publish');
select tests.ok(tests.sqlstate_of($$update public.cms_news set title_en = 'changed' where id = 'n-wf'$$) = '42501', 'editor cannot edit approved content');

select tests.act_as('dean@test');
update public.cms_news set status = 'published' where id = 'n-wf';
select tests.ok((select published_by from public.cms_news where id = 'n-wf') = '00000000-0000-4000-8000-000000000002', 'dean publishes');
select tests.ok(exists (select 1 from public.audit_log where entity = 'cms_news' and record_id = 'n-wf' and action = 'publish'
                        and actor_id = '00000000-0000-4000-8000-000000000002'), 'publication is audited with the actor');
select tests.ok(tests.rows_affected($$delete from public.cms_news where id = 'n-wf'$$) = 0, 'published content cannot be hard-deleted');
select tests.ok(tests.sqlstate_of($$update public.cms_news set status = 'archived' where id = 'n-wf'$$) = '42501', 'published content must be unpublished before archiving');

select tests.act_as(null);
select tests.ok(exists (select 1 from public.cms_news where id = 'n-wf'), 'published item is now public');

select tests.act_as('dean@test');
insert into public.cms_news (id, slug, title_en, title_ar) values ('n-skip', 'skip', 'Skip', 'تخطي');
select tests.ok(tests.sqlstate_of($$update public.cms_news set status = 'published' where id = 'n-skip'$$) = '42501',
                'draft cannot jump straight to published (review is required)');
rollback;

-- ===========================================================================
\echo '── Audit log integrity'
begin;
select tests.act_as('admin@test');
select tests.ok(tests.sqlstate_of($$insert into public.audit_log (action, entity) values ('fake', 'x')$$) = '42501',
                'clients cannot write audit entries');
select public.log_event('login', 'session', null, 'test sign-in');
select tests.ok(exists (select 1 from public.audit_log where action = 'login' and actor_id = '00000000-0000-4000-8000-000000000001'),
                'log_event records the real caller');
select tests.ok(tests.sqlstate_of($$select public.log_event('delete', 'x')$$) = '22023', 'log_event rejects non-event actions');
reset role;
select tests.ok(tests.sqlstate_of($$update public.audit_log set summary = 'tampered'$$) = '42501', 'audit log is immutable even for the owner');
select tests.ok(tests.sqlstate_of($$delete from public.audit_log$$) = '42501', 'audit entries cannot be deleted');
rollback;

-- ===========================================================================
\echo '── Department scoping & evidence workflow'
begin;
select tests.act_as('head.cs@test');
select tests.ok(exists (select 1 from public.quality_evidence where id = 'ev-cs'), 'CS head sees CS evidence');
select tests.ok(not exists (select 1 from public.quality_evidence where id = 'ev-ai'), 'CS head cannot see AI evidence');
select tests.ok(tests.rows_affected($$update public.quality_evidence set title_en = 'x' where id = 'ev-ai'$$) = 0, 'CS head cannot edit AI evidence');

select tests.act_as('qmember@test');
select tests.ok(tests.rows_affected($$update public.quality_evidence set status = 'submitted' where id = 'ev-ai'$$) = 0,
                'committee member cannot submit evidence they are not responsible for');

select tests.act_as('staff.cs@test');
update public.quality_evidence set status = 'submitted' where id = 'ev-cs';
select tests.ok((select status from public.quality_evidence where id = 'ev-cs') = 'submitted', 'responsible person submits evidence');
select tests.ok(tests.sqlstate_of($$update public.quality_evidence set status = 'under_review' where id = 'ev-cs'$$) = '42501',
                'responsible person cannot start the review');

select tests.act_as('qm@test');
update public.quality_evidence set status = 'under_review' where id = 'ev-cs';
select tests.ok(tests.sqlstate_of($$update public.quality_evidence set status = 'revision_required' where id = 'ev-cs'$$) = '23514',
                'revision request requires a comment');
update public.quality_evidence set status = 'revision_required', review_note = 'Add signed minutes' where id = 'ev-cs';

select tests.act_as('staff.cs@test');
update public.quality_evidence set status = 'submitted', description_en = 'Signed minutes attached' where id = 'ev-cs';

select tests.act_as('qm@test');
update public.quality_evidence set status = 'under_review' where id = 'ev-cs';
update public.quality_evidence set status = 'approved' where id = 'ev-cs';
select tests.ok((select approved_by from public.quality_evidence where id = 'ev-cs') = '00000000-0000-4000-8000-000000000003', 'quality manager approves');
select tests.ok((select count(*) from public.quality_evidence_events where evidence_id = 'ev-cs' and kind = 'status_change') = 7,
                'every transition is kept in the evidence history');
select tests.ok(tests.sqlstate_of($$update public.quality_evidence set status = 'approved' where id = 'ev-qm'$$) = '42501',
                'invalid transition pending_submission -> approved is rejected');

select tests.act_as('staff.cs@test');
select tests.ok((select count(*) from public.notifications where entity = 'quality_evidence' and record_id = 'ev-cs') >= 3,
                'responsible person is notified of review decisions');
select tests.ok(not exists (select 1 from public.notifications where link like '%#%') and exists (select 1 from public.notifications where link like '/portal/quality/review?id=%'),
                'notification links use guarded /portal paths (no hash links)');
select tests.ok(tests.sqlstate_of($$update public.quality_evidence set title_en = 'edited after approval' where id = 'ev-cs'$$) = '42501',
                'approved evidence is locked for the responsible person');
rollback;

begin;
-- Separation of duties
select tests.act_as('qm@test');
update public.quality_evidence set status = 'submitted' where id = 'ev-qm';
update public.quality_evidence set status = 'under_review' where id = 'ev-qm';
select tests.ok(tests.sqlstate_of($$update public.quality_evidence set status = 'approved' where id = 'ev-qm'$$) = '42501',
                'nobody approves evidence they are responsible for');
-- Criterion must belong to the standard
select tests.ok(tests.sqlstate_of($$insert into public.quality_evidence (title_en, title_ar, standard_id, criterion_id) values ('x', 'x', 'std-1', 'cr-2-1')$$) = '23514',
                'criterion must belong to the selected standard');
rollback;

-- ===========================================================================
\echo '── Profiles & privilege escalation'
begin;
select tests.act_as('staff.cs@test');
update public.profiles set title_en = 'Lecturer' where id = '00000000-0000-4000-8000-000000000007';
select tests.ok((select title_en from public.profiles where id = '00000000-0000-4000-8000-000000000007') = 'Lecturer', 'user edits own title');
select tests.ok(tests.sqlstate_of($$update public.profiles set role_key = 'super_admin' where id = '00000000-0000-4000-8000-000000000007'$$) = '42501',
                'user cannot change own role');
select tests.ok((select count(*) from public.profiles) = 1, 'user sees only own profile');
select tests.ok((select count(*) from public.people_directory) >= 10, 'people directory lists colleagues for pickers');

select tests.act_as('admin@test');
select tests.ok(tests.sqlstate_of($$update public.profiles set role_key = 'student' where id = '00000000-0000-4000-8000-000000000001'$$) = '42501',
                'profiles.role_key cannot be written directly (roles are assignments)');
select tests.ok(tests.sqlstate_of($$delete from public.user_roles where profile_id = '00000000-0000-4000-8000-000000000001'$$) = '42501',
                'administrator cannot change own role assignments (self-lock guard)');
insert into public.user_roles (profile_id, role_key) values ('00000000-0000-4000-8000-000000000007', 'vice_dean');
select tests.ok(exists (select 1 from public.audit_log where entity = 'user_roles' and action = 'permission_change'), 'role grant is audited');
select tests.ok(tests.sqlstate_of($$delete from public.role_permissions where role_key = 'super_admin' and module_key = '*'$$) = '42501',
                'super_admin wildcard grant is protected');

select tests.act_as('dean@test');
select tests.ok(tests.sqlstate_of($$insert into public.role_permissions values ('dean', 'users', 'manage_permissions', 'all')$$) = '42501',
                'dean (no manage_permissions) cannot grant permissions');

select tests.act_as('norole@test');
select tests.ok(not public.has_permission('news', 'view'), 'a user without a role has no permissions');
select tests.ok((select count(*) from public.quality_evidence) = 0, 'a user without a role sees no internal data');
rollback;

-- ===========================================================================
\echo '── Student records'
begin;
select tests.act_as('student1@test');
select tests.ok((select array_agg(id) from public.students) = array['stu-1'], 'student sees only own record');
select tests.ok(tests.rows_affected($$update public.students set gpa = 4 where id = 'stu-1'$$) = 0, 'student cannot change own record');

select tests.act_as('staff.cs@test');
select tests.ok((select array_agg(id) from public.students) = array['stu-1'], 'advisor sees only advisees');
insert into public.advising_sessions (student_id, topic) values ('stu-1', 'Course load');
select tests.ok(tests.sqlstate_of($$insert into public.advising_sessions (student_id, topic) values ('stu-2', 'x')$$) = '42501',
                'advisor cannot log sessions for other students');

select tests.act_as('student1@test');
select tests.ok((select count(*) from public.advising_sessions) = 0, 'students cannot read advising notes');

select tests.act_as('head.ai@test');
select tests.ok((select array_agg(id) from public.students) = array['stu-3'], 'department head sees own department students only');
rollback;

-- ===========================================================================
\echo '── Tickets (complaints & requests)'
begin;
select tests.act_as('student1@test');
insert into public.tickets (id, kind, subject, description, department_id) values ('t-1', 'complaint', 'Lab access', 'Lab 3 closed during hours', 'dept-cs');
select tests.ok(tests.sqlstate_of($$update public.tickets set status = 'resolved', resolution = 'x' where id = 't-1'$$) = '42501',
                'submitter cannot resolve own ticket');
select tests.ok(tests.sqlstate_of($$insert into public.tickets (kind, subject, description, submitted_by) values ('request', 'abc', 'abcdef', '00000000-0000-4000-8000-000000000010')$$) = '42501',
                'cannot submit a ticket on behalf of someone else');

select tests.act_as('student2@test');
select tests.ok((select count(*) from public.tickets) = 0, 'other students cannot see the ticket');

select tests.act_as('head.cs@test');
update public.tickets set status = 'resolved', resolution = 'Opening hours extended' where id = 't-1';
select tests.ok((select resolved_at is not null from public.tickets where id = 't-1'), 'department head resolves the ticket');

select tests.act_as('student1@test');
update public.tickets set satisfaction = 5, feedback = 'Thanks' where id = 't-1';
select tests.ok((select satisfaction from public.tickets where id = 't-1') = 5, 'submitter rates the resolution');
select tests.ok(exists (select 1 from public.notifications where entity = 'tickets' and record_id = 't-1'), 'submitter notified of status change');
rollback;

-- ===========================================================================
\echo '── Storage'
begin;
select tests.act_as('staff.cs@test');
insert into storage.objects (bucket_id, name) values ('private-documents', 'evidence/ev-cs/minutes.pdf');
select tests.ok(tests.sqlstate_of($$insert into storage.objects (bucket_id, name) values ('private-documents', 'evidence/ev-ai/x.pdf')$$) = '42501',
                'cannot upload files to evidence you are not responsible for');
select tests.ok(tests.sqlstate_of($$insert into storage.objects (bucket_id, name) values ('public-media', 'news/2026/x.jpg')$$) = '42501',
                'faculty member cannot upload website media');

select tests.act_as(null);
select tests.ok((select count(*) from storage.objects where bucket_id = 'private-documents') = 0, 'private documents are not public');

select tests.act_as('head.ai@test');
select tests.ok((select count(*) from storage.objects where bucket_id = 'private-documents') = 0, 'other departments cannot read the evidence file');

select tests.act_as('qm@test');
select tests.ok((select count(*) from storage.objects where bucket_id = 'private-documents') = 1, 'quality manager can read the evidence file');

select tests.act_as('editor@test');
insert into storage.objects (bucket_id, name) values ('public-media', 'news/2026/cover.jpg');
select tests.ok(true, 'content editor uploads website media');
rollback;

-- ===========================================================================
\echo '── Legacy module records'
begin;
select tests.act_as('student1@test');
insert into public.module_records (module, id, data, owner_id) values ('requests', 'r-1', '{"title":"Transcript"}', '00000000-0000-4000-8000-000000000009');
select tests.ok((select count(*) from public.module_records where module = 'requests') = 1, 'student sees own request');
select tests.ok(tests.sqlstate_of($$insert into public.module_records (module, id, data, status, owner_id) values ('requests', 'r-2', '{}', 'approved', '00000000-0000-4000-8000-000000000009')$$) = '42501',
                'student cannot create pre-approved requests');

select tests.act_as('student2@test');
select tests.ok((select count(*) from public.module_records where module = 'requests') = 0, 'other students cannot see the request');

select tests.act_as('dean@test');
update public.module_records set status = 'approved' where module = 'requests' and id = 'r-1';
select tests.ok((select status from public.module_records where id = 'r-1') = 'approved', 'dean approves the request');
select tests.ok(exists (select 1 from public.audit_log where entity = 'module:requests' and action = 'approve'), 'approval audited');
rollback;

-- ===========================================================================
\echo '── KPIs'
begin;
select tests.act_as('qm@test');
insert into public.strategic_plans (id, code, title_en, title_ar, starts_on, ends_on) values ('sp', 'SP', 'Plan', 'خطة', '2025-01-01', '2030-12-31');
insert into public.strategic_objectives (id, plan_id, code, title_en, title_ar) values ('so', 'sp', 'O1', 'Objective', 'هدف');
insert into public.kpis (id, code, objective_id, name_en, name_ar, baseline_value, target_value) values ('k1', 'K1', 'so', 'Pass rate', 'نسبة النجاح', 60, 80);
insert into public.kpi_measurements (kpi_id, period_label, period_end, actual_value) values ('k1', '2025/26', '2026-06-30', 70);
select tests.ok((select progress_pct from public.kpi_progress where id = 'k1') = 50, 'KPI progress = (70-60)/(80-60) = 50%');

select tests.act_as('staff.cs@test');
select tests.ok((select count(*) from public.kpi_progress) = 0, 'KPI view respects RLS (faculty member has no KPI access)');
rollback;

-- ===========================================================================
\echo '── Multiple roles, scoped assignments and account administration'
begin;
-- Second role for the faculty member: quality committee member.
insert into public.user_roles (profile_id, role_key) values ('00000000-0000-4000-8000-000000000013', 'quality_member');
select tests.act_as('multi@test');
select tests.ok((select count(*) from public.active_assignments()) = 2, 'a user can hold several roles');
select tests.ok(public.has_permission('evidence', 'create') and public.has_permission('advising', 'view'),
                'permissions are the union of all assigned roles');
select tests.ok((select count(distinct role_key) from public.my_role_permissions()) = 2, 'my_role_permissions() reports each role separately');
rollback;

begin;
-- A department-scoped assignment can differ from the profile's department.
insert into public.user_roles (profile_id, role_key, department_id) values ('00000000-0000-4000-8000-000000000013', 'dept_head', 'dept-ai');
select tests.act_as('multi@test');
select tests.ok(exists (select 1 from public.quality_evidence where id = 'ev-ai'), 'scope follows the assignment department (AI)');
select tests.ok(not exists (select 1 from public.quality_evidence where id = 'ev-cs'),
                'an AI-scoped head assignment does not extend to the profile''s own department (CS)');
rollback;

begin;
-- Expired assignments are ignored.
insert into public.user_roles (profile_id, role_key, expires_at) values ('00000000-0000-4000-8000-000000000013', 'quality_manager', now() - interval '1 day');
select tests.act_as('multi@test');
select tests.ok(not public.has_permission('evidence', 'approve'), 'expired role assignments grant nothing');
rollback;

begin;
select tests.act_as('fadmin@test');
insert into public.user_roles (profile_id, role_key) values ('00000000-0000-4000-8000-000000000011', 'staff');
select tests.ok(exists (select 1 from public.user_roles where profile_id = '00000000-0000-4000-8000-000000000011'),
                'faculty administrator assigns a non-privileged role');
select tests.ok(tests.sqlstate_of($$insert into public.user_roles (profile_id, role_key) values ('00000000-0000-4000-8000-000000000011', 'dean')$$) = '42501',
                'faculty administrator cannot grant a privileged role');
select tests.ok(tests.sqlstate_of($$insert into public.user_roles (profile_id, role_key) values ('00000000-0000-4000-8000-000000000012', 'quality_manager')$$) = '42501',
                'nobody can grant themselves a role');
select tests.ok(tests.sqlstate_of($$update public.profiles set is_active = false where id = '00000000-0000-4000-8000-000000000002'$$) = '42501',
                'faculty administrator cannot deactivate a privileged role holder');

select tests.act_as('dean@test');
select tests.ok(tests.sqlstate_of($$insert into public.user_roles (profile_id, role_key) values ('00000000-0000-4000-8000-000000000011', 'staff')$$) = '42501',
                'the dean (no users.edit) cannot assign roles');

select tests.act_as('admin@test');
insert into public.user_roles (profile_id, role_key) values ('00000000-0000-4000-8000-000000000011', 'quality_manager');
select tests.ok(true, 'system administrator grants a privileged role');
select tests.ok((select count(*) from public.admin_user_directory()) >= 13, 'admin directory lists accounts');
select tests.ok((select roles from public.admin_user_directory() where email = 'norole@test') @> '[{"role":"quality_manager"}]',
                'admin directory shows role assignments');
select tests.ok(tests.sqlstate_of($$select public.admin_user_directory()$$) = 'none', 'directory available to administrators');

select tests.act_as('staff.cs@test');
select tests.ok(tests.sqlstate_of($$select * from public.admin_user_directory()$$) = '42501', 'directory refused to ordinary users');
select tests.ok(tests.sqlstate_of($$insert into public.user_roles (profile_id, role_key) values ('00000000-0000-4000-8000-000000000011', 'staff')$$) = '42501',
                'ordinary users cannot assign roles');
rollback;

begin;
-- Super admin role can only be granted by a super admin (even security admins cannot).
select tests.act_as('fadmin@test');
select tests.ok(tests.sqlstate_of($$insert into public.user_roles (profile_id, role_key) values ('00000000-0000-4000-8000-000000000011', 'super_admin')$$) = '42501',
                'only a system administrator can grant the system administrator role');
rollback;

\echo '── Primary role'
begin;
select tests.act_as('admin@test');
insert into public.user_roles (profile_id, role_key, department_id) values ('00000000-0000-4000-8000-000000000013', 'dept_head', 'dept-cs');
select public.set_primary_role((select id from public.user_roles where profile_id = '00000000-0000-4000-8000-000000000013' and role_key = 'dept_head'));
select tests.ok((select role_key from public.profiles where id = '00000000-0000-4000-8000-000000000013') = 'dept_head',
                'set_primary_role switches the primary role and profiles.role_key follows');
select tests.ok((select count(*) from public.user_roles where profile_id = '00000000-0000-4000-8000-000000000013' and is_primary) = 1,
                'exactly one primary assignment remains');
select tests.act_as('staff.cs@test');
select tests.ok(tests.sqlstate_of($$select public.set_primary_role((select id from public.user_roles limit 1))$$) in ('42501', 'P0002'),
                'ordinary users cannot change primary roles');
rollback;

\echo '── Deactivation and role changes take effect immediately'
begin;
select tests.act_as('staff.cs@test');
select tests.ok(public.has_permission('evidence', 'view'), 'active faculty member has evidence access');
select tests.act_as('admin@test');
update public.profiles set is_active = false where id = '00000000-0000-4000-8000-000000000007';
select tests.ok(exists (select 1 from public.audit_log where entity = 'profiles' and record_id = '00000000-0000-4000-8000-000000000007' and action = 'permission_change'),
                'deactivation is audited');
select tests.act_as('staff.cs@test');
select tests.ok(not public.has_permission('evidence', 'view'), 'a deactivated account loses every permission at once (same JWT)');
select tests.ok((select count(*) from public.quality_evidence) = 0, 'a deactivated account reads nothing, not even rows it owns');
select tests.ok((select count(*) from public.notifications) = 0 and (select count(*) from public.profiles) = 0,
                'a deactivated account cannot read its notifications or profile');
select tests.ok((select is_active from public.my_account()) = false, 'my_account() still reports the deactivated state');
rollback;

begin;
select tests.act_as('head.cs@test');
select tests.ok(exists (select 1 from public.quality_evidence where id = 'ev-cs'), 'department head sees department evidence');
select tests.act_as('admin@test');
delete from public.user_roles where profile_id = '00000000-0000-4000-8000-000000000005';
select tests.act_as('head.cs@test');
select tests.ok(not exists (select 1 from public.quality_evidence where id = 'ev-cs'), 'revoking a role removes access during an active session');
select tests.ok(public.current_profile_role() is null, 'no role → no workspace');
rollback;

\echo 'ALL ASSERTIONS PASSED'
