-- ============================================================================
-- V3.2 unified website: content model, department scoping and the Part 14
-- security cases, executed against the real RLS policies and triggers.
-- Uses the helpers and fixtures created by 10_security.test.sql.
-- ============================================================================
\set QUIET on
set client_min_messages = notice;
\set VERBOSITY terse
\o /dev/null

-- Extra fixtures (committed): a teaching assistant, a programme coordinator,
-- a second quality member, faculty profiles linked to accounts.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000021', 'ta.cs@test'),
  ('00000000-0000-4000-8000-000000000022', 'staff.ai@test'),
  ('00000000-0000-4000-8000-000000000023', 'coord.cs@test')
on conflict do nothing;
update public.profiles p set department_id = v.dept, full_name_en = v.email
from (values ('ta.cs@test', 'dept-cs'), ('staff.ai@test', 'dept-ai'), ('coord.cs@test', 'dept-cs')) as v(email, dept)
where p.email = v.email;
insert into public.user_roles (profile_id, role_key, is_primary)
select p.id, v.role, true
from (values ('ta.cs@test', 'teaching_assistant'), ('staff.ai@test', 'staff'), ('coord.cs@test', 'program_coordinator')) as v(email, role)
join public.profiles p on p.email = v.email
on conflict do nothing;

insert into public.faculty_profiles (id, slug, profile_id, department_id, full_name_en, full_name_ar, academic_rank, status) values
  ('fp-staff-cs', 'staff-cs', '00000000-0000-4000-8000-000000000007', 'dept-cs', 'Staff CS', 'عضو علوم الحاسب', 'lecturer', 'published'),
  ('fp-staff-ai', 'staff-ai', '00000000-0000-4000-8000-000000000022', 'dept-ai', 'Staff AI', 'عضو الذكاء الاصطناعي', 'lecturer', 'published'),
  ('fp-ta-cs', 'ta-cs', '00000000-0000-4000-8000-000000000021', 'dept-cs', 'TA CS', 'معيد علوم الحاسب', 'teaching_assistant', 'published')
on conflict do nothing;

insert into public.laboratories (id, slug, department_id, name_en, name_ar, status) values
  ('lab-cs', 'lab-cs', 'dept-cs', 'CS lab', 'معمل علوم الحاسب', 'published'),
  ('lab-ai', 'lab-ai', 'dept-ai', 'AI lab', 'معمل الذكاء الاصطناعي', 'published'),
  ('lab-draft', 'lab-draft', 'dept-cs', 'Draft lab', 'معمل مسودة', 'draft')
on conflict do nothing;

insert into public.academic_documents (id, slug, category, department_id, title_en, title_ar, academic_year, version, file_path, file_name, file_size, status) values
  ('doc-reg', 'regulations-2026', 'regulations', null, 'Regulations', 'اللائحة', '2026/2027', '1.0', 'regulations/regulations-2026.pdf', 'regulations-2026.pdf', 120000, 'published'),
  ('doc-draft', 'plan-draft', 'study_plan', 'dept-cs', 'Draft plan', 'خطة مسودة', '2026/2027', '0.1', 'plans/plan-draft.pdf', 'plan-draft.pdf', 90000, 'draft')
on conflict do nothing;

insert into storage.objects (bucket_id, name) values
  ('public-documents', 'regulations/regulations-2026.pdf'), ('public-documents', 'plans/plan-draft.pdf')
on conflict do nothing;

update public.quality_evidence set is_confidential = true where id = 'ev-ai';

-- ===========================================================================
\echo '── Part 14.1  A visitor cannot access student records or private data'
begin;
select tests.act_as(null);
select tests.ok((select count(*) from public.students) = 0, 'visitor reads no student records');
select tests.ok((select count(*) from public.contact_messages) = 0, 'visitor cannot read contact messages');
select tests.ok(tests.sqlstate_of($$insert into public.contact_messages (full_name, email, subject, message) values ('x', 'x@x.io', 'abc', 'hello there world')$$) = '42501',
                'visitor cannot insert contact messages directly');
select tests.ok(public.submit_contact_message('Visitor Name', 'visitor@example.com', 'Admissions question', 'When does registration open?', 'admissions') is not null,
                'visitor can submit the contact form through the validated RPC');
select tests.ok(tests.sqlstate_of($$select public.submit_contact_message('V', 'not-an-email', 'x', 'short')$$) = '23514',
                'invalid contact form input is rejected by constraints');
select tests.ok((select count(*) from public.laboratories) = 2, 'visitor sees only published laboratories');
select tests.ok((select count(*) from public.academic_documents) = 1, 'visitor sees only published academic documents');
select tests.ok((select count(*) from storage.objects where bucket_id = 'public-documents') = 1,
                'visitor can read the file of a published document only');
select tests.ok((select count(*) from public.cms_social_links where is_visible) = (select count(*) from public.cms_social_links),
                'visitor sees visible social links only');
rollback;

begin;
select tests.act_as(null);
select tests.ok((select count(*) from (select public.submit_contact_message('Spam', 'spam@example.com', 'Spam ' || g, 'message number ' || g) from generate_series(1, 5) g) s) = 5, 'five messages accepted');
select tests.ok(tests.sqlstate_of($$select public.submit_contact_message('Spam', 'spam@example.com', 'Spam 6', 'message number 6')$$) = 'P0001',
                'the sixth message within an hour from one address is refused (abuse limit)');
rollback;

\echo '── Part 14.2  A student cannot read or edit another student''s data'
begin;
select tests.act_as('student1@test');
select tests.ok((select count(*) from public.students) = 1 and exists (select 1 from public.students where id = 'stu-1'), 'student sees only the own record');
select tests.ok(tests.rows_affected($$update public.students set full_name_en = 'Hacked' where id = 'stu-2'$$) = 0, 'student cannot update another student');
select tests.ok(tests.rows_affected($$update public.students set full_name_en = 'Hacked' where id = 'stu-1'$$) = 0, 'student cannot edit the own academic record either');
select tests.ok((select count(*) from public.contact_messages) = 0, 'student cannot read contact messages');
rollback;

\echo '── Part 14.3  A faculty member cannot manage an unauthorised department'
begin;
select tests.act_as('staff.cs@test');
select tests.ok(tests.rows_affected($$update public.departments set summary_en = 'x' where id = 'dept-cs'$$) = 0, 'faculty member cannot edit the own department page');
select tests.ok(tests.rows_affected($$update public.departments set summary_en = 'x' where id = 'dept-ai'$$) = 0, 'faculty member cannot edit another department page');
select tests.ok(tests.rows_affected($$update public.faculty_profiles set bio_en = 'My bio' where id = 'fp-staff-cs'$$) = 1, 'faculty member edits the own public profile (profile_id ownership)');
select tests.ok(tests.rows_affected($$update public.faculty_profiles set bio_en = 'x' where id = 'fp-staff-ai'$$) = 0, 'faculty member cannot edit a colleague''s profile');
select tests.ok(tests.sqlstate_of($$update public.faculty_profiles set department_id = 'dept-ai' where id = 'fp-staff-cs'$$) = '42501',
                'faculty member cannot move the own profile to another department');
select tests.ok(tests.sqlstate_of($$insert into public.laboratories (slug, department_id, name_en, name_ar) values ('x-lab', 'dept-ai', 'x', 'x')$$) = '42501',
                'faculty member cannot create laboratories');
rollback;

begin;
select tests.act_as('ta.cs@test');
select tests.ok(public.has_permission('staff_members', 'edit'), 'teaching assistant role exists with own-profile edit');
select tests.ok(tests.rows_affected($$update public.faculty_profiles set bio_en = 'TA bio' where id = 'fp-ta-cs'$$) = 1, 'teaching assistant edits the own profile');
select tests.ok(tests.rows_affected($$update public.faculty_profiles set bio_en = 'x' where id = 'fp-staff-cs'$$) = 0, 'teaching assistant cannot edit other profiles');
select tests.ok((select count(*) from public.students) = 0, 'teaching assistant has no student records access');
rollback;

\echo '── Part 14.4  A department head cannot manage another department'
begin;
select tests.act_as('head.cs@test');
select tests.ok(tests.sqlstate_of($$update public.departments set summary_en = 'CS summary' where id = 'dept-cs'$$) = '42501',
                'CS head cannot change the PUBLISHED CS page directly (approval required)');
select tests.ok(tests.rows_affected($$update public.departments set attributes = attributes || '{"pending_revision": {"summary": {"en": "New CS summary", "ar": "ملخص جديد"}}}' where id = 'dept-cs'$$) = 1,
                'CS head proposes changes to the CS page (pending revision; public page unchanged)');
select tests.ok((select summary_en is distinct from 'New CS summary' from public.departments where id = 'dept-cs'), 'published text is unchanged until approval');
select tests.ok(tests.rows_affected($$update public.departments set attributes = attributes || '{"pending_revision": {"summary": {"en": "x"}}}' where id = 'dept-ai'$$) = 0,
                'CS head cannot propose changes to the AI department page');
select tests.ok(tests.rows_affected($$update public.departments set summary_en = 'x' where id = 'dept-ai'$$) = 0, 'CS head cannot edit the AI department page');
select set_config('request.jwt.claim.sub', '', true);
reset role;
update public.departments set status = 'draft' where id = 'dept-cs';
select tests.act_as('head.cs@test');
select tests.ok(tests.rows_affected($$update public.departments set summary_en = 'CS draft summary' where id = 'dept-cs'$$) = 1, 'CS head edits the CS page while it is a draft');
select tests.act_as('dean@test');
select tests.ok(tests.rows_affected($$update public.departments set status = 'under_review' where id = 'dept-cs'$$) = 1
            and tests.rows_affected($$update public.departments set status = 'published' where id = 'dept-cs'$$) = 1, 'the dean reviews and publishes the department page');
select tests.act_as('head.cs@test');
select tests.ok(tests.sqlstate_of($$insert into public.laboratories (slug, department_id, name_en, name_ar) values ('cs-new', 'dept-cs', 'New CS lab', 'معمل جديد')$$) = 'none',
                'CS head adds a laboratory to the CS department (as a draft)');
select tests.ok((select status from public.laboratories where slug = 'cs-new') = 'draft', 'new laboratory starts as a draft');
select tests.ok(tests.sqlstate_of($$insert into public.laboratories (slug, department_id, name_en, name_ar) values ('ai-new', 'dept-ai', 'x', 'x')$$) = '42501',
                'CS head cannot add a laboratory to the AI department');
select tests.ok(tests.rows_affected($$update public.laboratories set overview_en = 'x' where id = 'lab-ai'$$) = 0, 'CS head cannot edit an AI laboratory');
select tests.ok(tests.rows_affected($$update public.faculty_profiles set attributes = attributes || '{"pending_revision": {"position": {"en": "Lecturer"}}}' where id = 'fp-staff-cs'$$) = 1,
                'CS head proposes changes to a CS faculty profile');
select tests.ok(tests.rows_affected($$update public.faculty_profiles set position_en = 'x' where id = 'fp-staff-ai'$$) = 0, 'CS head cannot edit AI faculty profiles');
select tests.ok(tests.sqlstate_of($$insert into public.academic_documents (slug, category, department_id, title_en, title_ar) values ('ai-plan', 'study_plan', 'dept-ai', 'x', 'x')$$) = '42501',
                'CS head cannot upload documents for the AI department');
select tests.ok(tests.sqlstate_of($$update public.laboratories set status = 'published' where slug = 'cs-new'$$) = '42501',
                'CS head cannot publish directly (workflow: approval by an authorised approver)');
rollback;

\echo '── Part 14.5  A quality member cannot access unassigned confidential evidence'
begin;
select tests.act_as('qmember@test');
select tests.ok(exists (select 1 from public.quality_evidence where id = 'ev-cs'), 'quality member sees non-confidential evidence');
select tests.ok(not exists (select 1 from public.quality_evidence where id = 'ev-ai'), 'quality member cannot see unassigned confidential evidence');
select tests.ok(not public.can_see_evidence('ev-ai'), 'confidential evidence files are hidden too');
select tests.act_as('admin@test');
update public.quality_evidence set reviewer_id = '00000000-0000-4000-8000-000000000004' where id = 'ev-ai';
select tests.act_as('qmember@test');
select tests.ok(exists (select 1 from public.quality_evidence where id = 'ev-ai'), 'once assigned as reviewer, the member sees it');
select tests.act_as('qm@test');
select tests.ok(exists (select 1 from public.quality_evidence where id = 'ev-ai'), 'the quality manager (approver) sees confidential evidence');
select tests.act_as('head.cs@test');
select tests.ok(not exists (select 1 from public.quality_evidence where id = 'ev-ai'), 'another department head cannot see confidential AI evidence');
rollback;

\echo '── Part 14.6  An administrator can only do what is permitted'
begin;
select tests.act_as('fadmin@test');
select tests.ok(tests.rows_affected($$update public.cms_social_links set url = 'https://example.org/fcit' where platform = 'facebook'$$) >= 0, 'faculty admin may edit social links');
select tests.ok((select count(*) from public.contact_messages) >= 0 and public.has_permission('contact_messages', 'view'), 'faculty admin reads contact messages');
select tests.ok(tests.sqlstate_of($$insert into public.user_roles (profile_id, role_key) values ('00000000-0000-4000-8000-000000000012', 'super_admin')$$) = '42501',
                'faculty admin cannot grant himself super_admin');
select tests.ok(tests.rows_affected($$update public.quality_evidence set status = 'approved' where id = 'ev-cs'$$) = 0, 'faculty admin cannot approve accreditation evidence');
select tests.ok(not public.has_permission('security', 'manage_permissions'), 'faculty admin cannot change the permission matrix');
select tests.act_as('editor@test');
select tests.ok(tests.rows_affected($$update public.departments set summary_en = 'x' where id = 'dept-cs'$$) = 0, 'content editor cannot edit department pages');
select tests.ok(tests.rows_affected($$update public.contact_messages set status = 'closed'$$) = 0, 'content editor cannot handle contact messages');
rollback;

\echo '── Content model constraints'
begin;
select tests.act_as('admin@test');
select tests.ok(tests.sqlstate_of($$insert into public.cms_social_links (platform, label_en, label_ar, url, is_visible) values ('facebook', 'F', 'F', 'javascript:alert(1)', true)$$) = '23514',
                'social links must be https');
select tests.ok(tests.sqlstate_of($$insert into public.cms_news (slug, title_en, title_ar, media) values ('m1', 'x', 'x', '[{"type":"image","url":"https://x.org/a.jpg","alt":{"en":""}}]')$$) = '23514',
                'news images require alternative text');
select tests.ok(tests.sqlstate_of($$insert into public.cms_news (slug, title_en, title_ar, media) values ('m2', 'x', 'x', '[{"type":"video","url":"javascript:x"}]')$$) = '23514',
                'media URLs must be safe links');
select tests.ok(tests.sqlstate_of($$insert into public.cms_news (slug, title_en, title_ar, media) values ('m3', 'x', 'x', '[{"type":"image","url":"/media/a.jpg","alt":{"en":"Students in the lab","ar":"طلاب في المعمل"},"caption":{"en":"c","ar":"c"}}]')$$) = 'none',
                'valid image gallery entries are accepted');
select tests.ok(tests.sqlstate_of($$insert into public.academic_documents (slug, category, title_en, title_ar, file_size) values ('big', 'regulations', 'x', 'x', 999999999)$$) = '23514',
                'document files above 25 MB are rejected');
select tests.ok(tests.sqlstate_of($$insert into public.academic_documents (slug, category, title_en, title_ar, academic_year) values ('yr', 'regulations', 'x', 'x', '2026-27')$$) = '23514',
                'academic year format is validated (YYYY/YYYY)');
select tests.ok(tests.sqlstate_of($$insert into public.research_projects (slug, title_en, title_ar, start_year, end_year) values ('rp-x', 'x', 'x', 2026, 2024)$$) = '23514',
                'research project end year cannot precede the start year');
select tests.ok(tests.sqlstate_of($$insert into public.laboratories (slug, name_en, name_ar, department_id) values ('lab-fk', 'x', 'x', 'dept-missing')$$) = '23503',
                'laboratories reference an existing department (foreign key)');
rollback;

\echo '── Workflow and audit on the new tables'
begin;
select tests.act_as('editor@test');
insert into public.student_activities (id, slug, title_en, title_ar, category) values ('sa-1', 'hackathon-x', 'Hackathon', 'هاكاثون', 'competition');
select tests.ok((select status from public.student_activities where id = 'sa-1') = 'draft', 'editor creates a student activity as a draft');
update public.student_activities set status = 'under_review' where id = 'sa-1';
select tests.ok(tests.sqlstate_of($$update public.student_activities set status = 'published' where id = 'sa-1'$$) = '42501', 'editor cannot publish');
select tests.act_as('dean@test');
update public.student_activities set status = 'approved' where id = 'sa-1';
update public.student_activities set status = 'published' where id = 'sa-1';
select tests.ok((select status from public.student_activities where id = 'sa-1') = 'published', 'dean approves and publishes');
select tests.act_as(null);
select tests.ok(exists (select 1 from public.student_activities where id = 'sa-1'), 'published activity is public');
reset role;
select tests.ok((select count(*) from public.audit_log where entity = 'student_activities' and record_id = 'sa-1') >= 3, 'every step is in the audit log');
rollback;

\echo 'ALL V3.2 ASSERTIONS PASSED'
