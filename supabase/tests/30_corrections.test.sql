-- ============================================================================
-- V3.2 corrections: forms & requests eligibility, private attachments,
-- surveys (assignment, single submission, validation, anonymous results),
-- publication links and activity categories — executed against the real RLS
-- policies, triggers and functions. Uses the fixtures of 10_security and
-- 20_unified_site.
-- ============================================================================
\set QUIET on
set client_min_messages = notice;
\set VERBOSITY terse
\o /dev/null

-- Fixtures (trusted context: no JWT → auth.uid() is null).
update public.students set level = 2 where id = 'stu-1';
update public.students set level = 4 where id = 'stu-2';

insert into public.form_templates (id, code, title_en, title_ar, status, audience, available_from, available_until, fields) values
  ('ft-t-all', 'T-ALL', 'All students', 'كل الطلاب', 'published', '{"roles":["student"]}', null, null,
   '[{"id":"a","type":"text","required":true,"label":{"en":"A","ar":"أ"}},{"id":"doc","type":"file","required":false,"label":{"en":"Doc","ar":"مستند"}}]'),
  ('ft-t-l4', 'T-L4', 'Level 4 only', 'المستوى الرابع', 'published', '{"roles":["student"],"levels":[4]}', null, null,
   '[{"id":"a","type":"text","required":false,"label":{"en":"A","ar":"أ"}}]'),
  ('ft-t-ai', 'T-AI', 'AI students', 'طلاب الذكاء الاصطناعي', 'published', '{"roles":["student"],"departments":["ai"]}', null, null,
   '[{"id":"a","type":"text","required":false,"label":{"en":"A","ar":"أ"}}]'),
  ('ft-t-old', 'T-OLD', 'Window ended', 'انتهت الفترة', 'published', '{"roles":["student"]}', current_date - 30, current_date - 1,
   '[{"id":"a","type":"text","required":false,"label":{"en":"A","ar":"أ"}}]'),
  ('ft-t-draft', 'T-DRAFT', 'Draft', 'مسودة', 'draft', '{"roles":["student"]}', null, null, '[]'),
  ('ft-t-staff', 'T-STAFF', 'Staff only', 'للأعضاء', 'published', '{"roles":["staff"]}', null, null,
   '[{"id":"a","type":"text","required":false,"label":{"en":"A","ar":"أ"}}]')
on conflict do nothing;

insert into public.surveys (id, code, title_en, title_ar, status, audience, opens_at, closes_at, allow_multiple, questions) values
  ('sv-t-1', 'SVT-1', 'Course survey', 'استبيان المقرر', 'published', '{"roles":["student"]}', now() - interval '1 day', now() + interval '10 days', false,
   '[{"id":"q1","type":"rating","required":true,"title":{"en":"Overall","ar":"عام"},"scale":{"min":1,"max":5}},
     {"id":"q2","type":"single_choice","required":false,"title":{"en":"Attend","ar":"الحضور"},"options":[{"id":"o1","label":{"en":"Always","ar":"دائماً"}},{"id":"o2","label":{"en":"Rarely","ar":"نادراً"}}]},
     {"id":"q3","type":"short_text","required":false,"title":{"en":"Comment","ar":"تعليق"}}]'),
  ('sv-t-ai', 'SVT-AI', 'AI survey', 'استبيان الذكاء', 'published', '{"roles":["student"],"departments":["dept-ai"]}', null, null, false,
   '[{"id":"q1","type":"yes_no","required":true,"title":{"en":"Yes?","ar":"نعم؟"}}]'),
  ('sv-t-draft', 'SVT-DRAFT', 'Draft survey', '', 'draft', '{"roles":["student"]}', null, null, false, '[]'),
  ('sv-t-closed', 'SVT-CLOSED', 'Ended survey', 'استبيان منتهٍ', 'published', '{"roles":["student"]}', now() - interval '20 days', now() - interval '1 day', false,
   '[{"id":"q1","type":"yes_no","required":true,"title":{"en":"Yes?","ar":"نعم؟"}}]')
on conflict do nothing;

-- ===========================================================================
\echo '── Forms: audience and eligibility (RLS)'
begin;
select tests.act_as('student1@test');
select tests.ok((select array_agg(id order by id) from public.form_templates where id like 'ft-t-%') = array['ft-t-all'],
                'a level-2 CS student sees only the forms published for them');
select tests.act_as('student2@test');
select tests.ok((select array_agg(id order by id) from public.form_templates where id like 'ft-t-%') = array['ft-t-all', 'ft-t-l4'],
                'a level-4 student also sees the level-4 form');
select tests.act_as('staff.cs@test');
select tests.ok((select array_agg(id order by id) from public.form_templates where id like 'ft-t-%') = array['ft-t-staff'],
                'a faculty member sees only the staff form (no student forms, no drafts)');
select tests.act_as('qm@test');
select tests.ok((select count(*) from public.form_templates where id like 'ft-t-%') = 6, 'the forms manager sees every template, drafts included');
select tests.act_as('student1@test');
select tests.ok(tests.sqlstate_of($$insert into public.form_templates (code, title_en, title_ar) values ('X-1', 'x', 'x')$$) = '42501',
                'a student cannot create form templates');
rollback;

\echo '── Requests: submission rules (eligibility, required fields, server-set fields)'
begin;
select tests.act_as('student1@test');
select tests.ok(tests.sqlstate_of($$insert into public.form_requests (template_id, data) values ('ft-t-l4', '{}')$$) = '42501', 'cannot submit a form restricted to another level');
select tests.ok(tests.sqlstate_of($$insert into public.form_requests (template_id, data) values ('ft-t-ai', '{}')$$) = '42501', 'cannot submit a form of another department');
select tests.ok(tests.sqlstate_of($$insert into public.form_requests (template_id, data) values ('ft-t-old', '{}')$$) = '42501', 'cannot submit after the availability window');
select tests.ok(tests.sqlstate_of($$insert into public.form_requests (template_id, data) values ('ft-t-draft', '{}')$$) = '42501', 'cannot submit a draft form');
select tests.ok(tests.sqlstate_of($$insert into public.form_requests (template_id, data) values ('ft-t-all', '{}')$$) = '23514', 'required fields are enforced');
select tests.ok(tests.sqlstate_of($$insert into public.form_requests (template_id, data) values ('ft-t-all', '{"a":"x","zz":"y"}')$$) = '23514', 'unknown fields are rejected');
select tests.ok(tests.sqlstate_of(format($$insert into public.form_requests (template_id, data) values ('ft-t-all', '{"a":"x","doc":{"kind":"attachment","path":"%s/f.pdf"}}')$$,
                tests.uid_of('student2@test'))) = '42501', 'an attachment from another user''s folder is rejected');
insert into public.form_requests (id, template_id, requester_id, status, step, data)
  values ('REQ-T-1', 'ft-t-all', '00000000-0000-4000-8000-000000000010', 'approved', 4, '{"a":"hello"}');
select tests.ok((select requester_id::text from public.form_requests where id = 'REQ-T-1') = tests.uid_of('student1@test'), 'the requester is the signed-in user (spoofing ignored)');
select tests.ok((select status = 'pending' and step = 0 from public.form_requests where id = 'REQ-T-1'), 'status and stage are set by the server');
select tests.ok((select department_id from public.form_requests where id = 'REQ-T-1') = 'dept-cs', 'the department defaults to the student''s department');
select tests.ok((select jsonb_array_length(history) from public.form_requests where id = 'REQ-T-1') = 1, 'history starts with the submission');
select tests.ok(tests.rows_affected($$update public.form_requests set status = 'approved' where id = 'REQ-T-1'$$) = 0, 'the requester cannot change the status');

select tests.act_as('student2@test');
select tests.ok((select count(*) from public.form_requests where id = 'REQ-T-1') = 0, 'another student cannot see the request');
select tests.act_as('staff.cs@test');
select tests.ok((select count(*) from public.form_requests where id = 'REQ-T-1') = 0, 'a faculty member without review rights cannot see it');
select tests.act_as('head.ai@test');
select tests.ok((select count(*) from public.form_requests where id = 'REQ-T-1') = 0, 'the head of another department cannot see it');
select tests.act_as('head.cs@test');
select tests.ok((select count(*) from public.form_requests where id = 'REQ-T-1') = 1, 'the head of the request''s department sees it');
select tests.ok(tests.rows_affected($$update public.form_requests set status = 'in_progress', step = 1 where id = 'REQ-T-1'$$) = 1, 'the department head advances the workflow');
select tests.ok(tests.sqlstate_of($$update public.form_requests set data = '{"a":"changed"}' where id = 'REQ-T-1'$$) = '42501', 'reviewers cannot rewrite submitted data');
select tests.act_as('qm@test');
select tests.ok((select count(*) from public.form_requests where id = 'REQ-T-1') = 1, 'a faculty-wide approver sees it');
reset role;
select tests.ok((select count(*) from public.audit_log where entity = 'form_requests' and record_id = 'REQ-T-1') >= 2, 'submission and review are audited');
rollback;

\echo '── Request attachments: private storage'
begin;
select tests.act_as('student1@test');
select tests.ok(tests.sqlstate_of(format($$insert into storage.objects (bucket_id, name) values ('request-attachments', '%s/a.pdf')$$, tests.uid_of('student1@test'))) = 'none',
                'a requester uploads into their own folder');
select tests.ok(tests.sqlstate_of(format($$insert into storage.objects (bucket_id, name) values ('request-attachments', '%s/b.pdf')$$, tests.uid_of('student2@test'))) = '42501',
                'nobody can upload into another user''s folder');
insert into public.form_requests (id, template_id, data, attachments)
  values ('REQ-T-2', 'ft-t-all', format('{"a":"x","doc":{"kind":"attachment","path":"%s/a.pdf"}}', tests.uid_of('student1@test'))::jsonb,
          format('[{"kind":"attachment","path":"%s/a.pdf"}]', tests.uid_of('student1@test'))::jsonb);
select tests.act_as('student2@test');
select tests.ok((select count(*) from storage.objects where bucket_id = 'request-attachments') = 0, 'another student cannot read the attachment');
select tests.act_as('head.cs@test');
select tests.ok((select count(*) from storage.objects where bucket_id = 'request-attachments') = 1, 'the reviewer in scope can read the attachment');
select tests.act_as('head.ai@test');
select tests.ok((select count(*) from storage.objects where bucket_id = 'request-attachments') = 0, 'a reviewer out of scope cannot');
rollback;

-- ===========================================================================
\echo '── Surveys: definitions are validated'
begin;
select tests.act_as('qm@test');
select tests.ok(tests.sqlstate_of($$insert into public.surveys (title_en, questions) values ('Bad', '[{"id":"q1","type":"single_choice","title":{"en":"Pick"},"options":[{"id":"o1","label":{"en":"Only"}}]}]')$$) = '23514',
                'a choice question needs at least two options');
select tests.ok(tests.sqlstate_of($$insert into public.surveys (title_en, questions) values ('Bad', '[{"id":"q1","type":"teleport","title":{"en":"?"}}]')$$) = '23514',
                'unknown question types are rejected');
select tests.ok(tests.sqlstate_of($$insert into public.surveys (title_en, questions) values ('Bad', '[{"id":"q1","type":"yes_no","title":{"en":"A"}},{"id":"q1","type":"yes_no","title":{"en":"B"}}]')$$) = '23514',
                'question ids are unique');
select tests.ok(tests.sqlstate_of($$insert into public.surveys (title_en, status, questions) values ('No Arabic', 'published', '[{"id":"q1","type":"yes_no","title":{"en":"A"}}]')$$) = '23514',
                'a survey cannot be published without its Arabic title');
select tests.ok(tests.sqlstate_of($$insert into public.surveys (title_en, audience) values ('Bad audience', '{"levels":[9]}')$$) = '23514',
                'audience levels are validated');
select tests.ok(tests.sqlstate_of($$insert into public.surveys (id, title_en, title_ar, questions) values ('sv-ok', 'Fine', 'جيد', '[{"id":"q1","type":"likert","required":true,"title":{"en":"A","ar":"أ"}}]')$$) = 'none',
                'the survey manager creates a valid draft');
select tests.act_as('student1@test');
select tests.ok(tests.sqlstate_of($$insert into public.surveys (title_en) values ('Mine')$$) = '42501', 'a student cannot create surveys');
rollback;

\echo '── Surveys: assignment (RLS)'
begin;
select tests.act_as('student1@test');
select tests.ok((select array_agg(id order by id) from public.surveys where id like 'sv-t-%') = array['sv-t-1', 'sv-t-closed'],
                'a CS student sees the surveys assigned to them (open and closed), not drafts or other departments');
select tests.ok(public.audience_matches('{}', '00000000-0000-4000-8000-000000000010') = false, 'a student cannot probe another person''s eligibility');
select tests.act_as('staff.cs@test');
select tests.ok((select count(*) from public.surveys where id like 'sv-t-%') = 0, 'a faculty member does not see student surveys');
select tests.act_as('qm@test');
select tests.ok((select count(*) from public.surveys where id like 'sv-t-%') = 4, 'the survey manager sees every survey');
rollback;

\echo '── Surveys: responses (own answers, validation, single submission)'
begin;
select tests.act_as('student1@test');
select tests.ok(tests.sqlstate_of($$insert into public.survey_responses (survey_id, answers) values ('sv-t-ai', '{"q1":true}')$$) = '42501', 'cannot answer a survey not assigned to them');
select tests.ok(tests.sqlstate_of($$insert into public.survey_responses (survey_id, answers) values ('sv-t-closed', '{"q1":true}')$$) = '42501', 'cannot answer a closed survey');
select tests.ok(tests.sqlstate_of($$insert into public.survey_responses (survey_id, answers) values ('sv-t-1', '{"q1":7}')$$) = '23514', 'out-of-range ratings are rejected');
select tests.ok(tests.sqlstate_of($$insert into public.survey_responses (survey_id, answers) values ('sv-t-1', '{"q2":"o9"}')$$) = '23514', 'unknown options are rejected');
insert into public.survey_responses (id, survey_id, respondent_id, answers)
  values ('svr-t-1', 'sv-t-1', '00000000-0000-4000-8000-000000000010', '{"q2":"o1"}');
select tests.ok((select respondent_id::text from public.survey_responses where id = 'svr-t-1') = tests.uid_of('student1@test'), 'the respondent is the signed-in user (spoofing ignored)');
select tests.ok((select status from public.survey_responses where id = 'svr-t-1') = 'in_progress', 'partial answers are saved as in progress');
select tests.ok(tests.sqlstate_of($$insert into public.survey_responses (survey_id, answers) values ('sv-t-1', '{}')$$) = '23505', 'only one response per person');
select tests.ok(tests.sqlstate_of($$update public.survey_responses set status = 'submitted' where id = 'svr-t-1'$$) = '23514', 'required questions must be answered to submit');
update public.survey_responses set answers = '{"q1":4,"q2":"o1","q3":"Good"}', status = 'submitted' where id = 'svr-t-1';
select tests.ok((select submitted_at is not null from public.survey_responses where id = 'svr-t-1'), 'submission is recorded with its time');
select tests.ok(tests.rows_affected($$update public.survey_responses set answers = '{"q1":1}' where id = 'svr-t-1'$$) = 0, 'a submitted response cannot be changed');
select tests.ok(tests.sqlstate_of($$insert into public.survey_responses (survey_id, answers, status) values ('sv-t-1', '{"q1":5}', 'submitted')$$) = '23505', 'a second submission is refused');
select tests.ok(tests.sqlstate_of($$select * from public.survey_results('sv-t-1')$$) = '42501', 'a student cannot read results');

select tests.act_as('student2@test');
select tests.ok((select count(*) from public.survey_responses) = 0, 'another student cannot see the response');
select tests.act_as('qm@test');
select tests.ok((select count(*) from public.survey_responses) = 0, 'managers cannot read individual responses directly');
select tests.ok((select count(*) from public.survey_results('sv-t-1')) = 1, 'managers read submitted answers through survey_results()');
select tests.ok((select (answers ->> 'q1')::int from public.survey_results('sv-t-1')) = 4, 'results carry the answers');
select tests.ok(not exists (select 1 from information_schema.routines r join information_schema.parameters p using (specific_name)
                             where r.routine_name = 'survey_results' and p.parameter_name ilike '%respondent%'), 'results carry no respondent identity');
select tests.ok((select assigned from public.survey_monitoring('sv-t-1')) = 2 and (select submitted from public.survey_monitoring('sv-t-1')) = 1,
                'monitoring counts the assigned students and the submissions');
select tests.act_as('staff.cs@test');
select tests.ok(tests.sqlstate_of($$select * from public.survey_monitoring('sv-t-1')$$) = '42501', 'monitoring is for survey managers only');
rollback;

-- ===========================================================================
\echo '── Publications and activities (constraints, checked as the trusted owner)'
begin;
reset role;
select tests.ok(tests.sqlstate_of($$insert into public.publications (slug, title, authors, year, scholar_url) values ('p-1', 'T', 'A', 2024, 'https://example.com/scholar')$$) = '23514',
                'the Google Scholar link must point to scholar.google');
select tests.ok(tests.sqlstate_of($$insert into public.publications (slug, title, authors, year, pdf_path) values ('p-2', 'T', 'A', 2024, '../etc/passwd')$$) = '23514',
                'uploaded PDFs must live under publications/');
select tests.ok(tests.sqlstate_of($$insert into public.publications (slug, title, authors, year, doi) values ('p-3', 'T', 'A', 2024, 'not-a-doi')$$) = '23514',
                'DOIs are validated');
select tests.ok(tests.sqlstate_of($$insert into public.publications (slug, title, authors, year, doi, scholar_url) values ('p-4', 'T', 'A', 2024, '10.1000/xyz123', 'https://scholar.google.com/scholar?q=T')$$) = 'none',
                'a publication with valid links is accepted');
select tests.ok(tests.sqlstate_of($$insert into public.publications (slug, title, authors, year) values ('p-4', 'T2', 'A', 2024)$$) = '23505',
                'publication slugs are unique');
select tests.ok(tests.sqlstate_of($$insert into public.student_activities (slug, title_en, title_ar, category) values ('a-1', 'A', 'أ', 'hackathons')$$) = '23514',
                'activity categories follow the application list');
rollback;

\o
\echo 'ALL V3.2 CORRECTIONS ASSERTIONS PASSED'
