-- ============================================================================
-- 20261210090400 — Institutional operations
-- ----------------------------------------------------------------------------
-- notifications (in-app, per user), people_directory (safe colleague lookup),
-- tasks, meetings (+ attendees, decisions), tickets (complaints & requests),
-- documents (+ versions, approval workflow), students, advising sessions,
-- academic warnings.
-- Sensitive student data is never readable anonymously and is scoped to the
-- student, their advisor and department-scoped staff.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- People directory: minimal, non-sensitive colleague data for pickers
-- ("responsible person", "assignee"). Signed-in users only.
-- ---------------------------------------------------------------------------
create or replace view public.people_directory as
select p.id, p.full_name_en, p.full_name_ar, p.title_en, p.title_ar,
       p.department_id, p.role_key, p.avatar_url
from public.profiles p
where p.is_active and p.deleted_at is null and auth.uid() is not null;

revoke all on public.people_directory from anon;
grant select on public.people_directory to authenticated;

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id           bigint generated always as identity primary key,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  kind         text not null check (kind in ('approval', 'assignment', 'deadline', 'status', 'announcement', 'system')),
  title_en     text not null, title_ar text not null,
  body_en      text, body_ar text,
  link         text check (link is null or link ~ '^/'),
  entity       text,
  record_id    text,
  read_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index if not exists notifications_recipient_idx on public.notifications (recipient_id, read_at, created_at desc);

alter table public.notifications enable row level security;
drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications for select to authenticated
  using (recipient_id = (select auth.uid()));
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update to authenticated
  using (recipient_id = (select auth.uid())) with check (recipient_id = (select auth.uid()));
drop policy if exists notifications_delete on public.notifications;
create policy notifications_delete on public.notifications for delete to authenticated
  using (recipient_id = (select auth.uid()));
-- No INSERT policy: notifications are created by trusted functions only.

-- Recipients may only toggle read_at.
create or replace function public.notifications_read_only_guard() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null and (to_jsonb(new) - 'read_at') is distinct from (to_jsonb(old) - 'read_at') then
    raise exception 'Only the read state of a notification can change' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists a_guard on public.notifications;
create trigger a_guard before update on public.notifications
  for each row execute function public.notifications_read_only_guard();

create or replace function public._notify(
  p_recipient uuid, p_kind text, p_title_en text, p_title_ar text,
  p_body_en text default null, p_body_ar text default null,
  p_link text default null, p_entity text default null, p_record_id text default null
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_recipient is null then return; end if;
  insert into public.notifications (recipient_id, kind, title_en, title_ar, body_en, body_ar, link, entity, record_id)
  values (p_recipient, p_kind, p_title_en, p_title_ar, p_body_en, p_body_ar, p_link, p_entity, p_record_id);
end $$;
revoke all on function public._notify(uuid, text, text, text, text, text, text, text, text) from public, anon, authenticated;

-- Broadcast for authorised announcers (e.g. Dean's office).
create or replace function public.send_notification(
  p_recipients uuid[], p_title_en text, p_title_ar text,
  p_body_en text default null, p_body_ar text default null, p_link text default null
) returns int
language plpgsql security definer set search_path = public as $$
declare
  r uuid; n int := 0;
begin
  if not public.has_permission('notifications', 'create') then
    raise exception 'You are not allowed to send notifications' using errcode = '42501';
  end if;
  foreach r in array p_recipients loop
    perform public._notify(r, 'announcement', p_title_en, p_title_ar, p_body_en, p_body_ar, p_link, null, null);
    n := n + 1;
  end loop;
  perform public.write_audit('notify', 'notifications', null, null,
    jsonb_build_object('recipients', n, 'title_en', p_title_en), null);
  return n;
end $$;

-- Evidence workflow notifications
create or replace function public.notify_evidence_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    if new.responsible_id is not null and new.responsible_id is distinct from auth.uid() then
      perform public._notify(new.responsible_id, 'approval',
        'Evidence status: ' || replace(new.status::text, '_', ' '),
        'حالة الدليل: ' || case new.status
          when 'submitted' then 'مُقدَّم' when 'under_review' then 'قيد المراجعة'
          when 'revision_required' then 'يتطلب تعديلاً' when 'approved' then 'معتمد'
          else 'بانتظار التقديم' end,
        new.title_en, new.title_ar, '/portal#/quality/evidence?id=' || new.id, 'quality_evidence', new.id);
    end if;
    if new.status = 'submitted' and new.reviewer_id is not null and new.reviewer_id is distinct from auth.uid() then
      perform public._notify(new.reviewer_id, 'approval', 'Evidence awaiting your review', 'دليل بانتظار مراجعتك',
        new.title_en, new.title_ar, '/portal#/quality/evidence?id=' || new.id, 'quality_evidence', new.id);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists c_notify on public.quality_evidence;
create trigger c_notify after update on public.quality_evidence
  for each row execute function public.notify_evidence_change();

-- ---------------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------------
create table if not exists public.tasks (
  id             text primary key default gen_random_uuid()::text,
  title_en       text not null, title_ar text not null default '',
  description    text,
  assignee_id    uuid references public.profiles(id) on delete set null,
  department_id  text references public.departments(id) on delete set null,
  priority       text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  due_on         date,
  status         text not null default 'todo' check (status in ('todo', 'in_progress', 'blocked', 'done', 'cancelled')),
  progress_pct   int not null default 0 check (progress_pct between 0 and 100),
  source_type    text not null default 'manual' check (source_type in ('manual', 'meeting', 'evidence', 'capa', 'strategic')),
  source_id      text,
  completed_at   timestamptz,
  attributes     jsonb not null default '{}',
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles(id) on delete set null,
  deleted_at     timestamptz
);
create index if not exists tasks_assignee_idx on public.tasks (assignee_id, status, due_on);
select public.secure_module_table('public.tasks', 'tasks', 'department_id', 'assignee_id');
-- Assignees and creators always see their tasks.
drop policy if exists tasks_select_mine on public.tasks;
create policy tasks_select_mine on public.tasks for select to authenticated
  using (deleted_at is null and (assignee_id = (select auth.uid()) or created_by = (select auth.uid())));
drop policy if exists tasks_update_assignee on public.tasks;
create policy tasks_update_assignee on public.tasks for update to authenticated
  using (assignee_id = (select auth.uid())) with check (assignee_id = (select auth.uid()));

create or replace function public.task_assignee_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if old.assignee_id = auth.uid()
     and not public.can_access('tasks', 'edit', old.department_id, old.assignee_id)
     and (to_jsonb(new) - array['status', 'progress_pct', 'completed_at', 'updated_at', 'updated_by'])
         is distinct from (to_jsonb(old) - array['status', 'progress_pct', 'completed_at', 'updated_at', 'updated_by']) then
    raise exception 'Assignees can only update status and progress' using errcode = '42501';
  end if;
  if new.status = 'done' and old.status is distinct from 'done' then
    new.completed_at := now(); new.progress_pct := 100;
  end if;
  return new;
end $$;
drop trigger if exists a0_assignee on public.tasks;
create trigger a0_assignee before update on public.tasks
  for each row execute function public.task_assignee_guard();

create or replace function public.notify_task_assignment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.assignee_id is not null and new.assignee_id is distinct from auth.uid()
     and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id) then
    perform public._notify(new.assignee_id, 'assignment', 'New task assigned to you', 'مهمة جديدة مسندة إليك',
      new.title_en, nullif(new.title_ar, ''), '/portal#/operations/tasks?id=' || new.id, 'tasks', new.id);
  end if;
  return new;
end $$;
drop trigger if exists c_notify on public.tasks;
create trigger c_notify after insert or update of assignee_id on public.tasks
  for each row execute function public.notify_task_assignment();

-- ---------------------------------------------------------------------------
-- Meetings
-- ---------------------------------------------------------------------------
create table if not exists public.meetings (
  id            text primary key default gen_random_uuid()::text,
  title_en      text not null, title_ar text not null default '',
  committee_id  text references public.quality_committees(id) on delete set null,
  department_id text references public.departments(id) on delete set null,
  scheduled_at  timestamptz not null,
  location      text,
  agenda        text,
  status        text not null default 'scheduled' check (status in ('scheduled', 'held', 'cancelled')),
  minutes       text,
  minutes_approved_at timestamptz,
  minutes_approved_by uuid references public.profiles(id) on delete set null,
  attributes    jsonb not null default '{}',
  created_at    timestamptz not null default now(),
  created_by    uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at    timestamptz not null default now(),
  updated_by    uuid references public.profiles(id) on delete set null,
  deleted_at    timestamptz
);
select public.secure_module_table('public.meetings', 'meetings', 'department_id');

create table if not exists public.meeting_attendees (
  meeting_id text not null references public.meetings(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  attendance text not null default 'invited' check (attendance in ('invited', 'present', 'absent', 'excused')),
  primary key (meeting_id, profile_id)
);
alter table public.meeting_attendees enable row level security;
select public.attach_audit('public.meeting_attendees');

create or replace function public.is_meeting_attendee(p_meeting text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.meeting_attendees where meeting_id = p_meeting and profile_id = auth.uid())
$$;

drop policy if exists meetings_select_attendee on public.meetings;
create policy meetings_select_attendee on public.meetings for select to authenticated
  using (deleted_at is null and public.is_meeting_attendee(id));

drop policy if exists meeting_attendees_select on public.meeting_attendees;
create policy meeting_attendees_select on public.meeting_attendees for select to authenticated
  using (profile_id = (select auth.uid()) or public.is_meeting_attendee(meeting_id) or public.has_permission('meetings', 'view'));
drop policy if exists meeting_attendees_insert on public.meeting_attendees;
create policy meeting_attendees_insert on public.meeting_attendees for insert to authenticated
  with check (public.has_permission('meetings', 'edit'));
drop policy if exists meeting_attendees_update on public.meeting_attendees;
create policy meeting_attendees_update on public.meeting_attendees for update to authenticated
  using (public.has_permission('meetings', 'edit')) with check (public.has_permission('meetings', 'edit'));
drop policy if exists meeting_attendees_delete on public.meeting_attendees;
create policy meeting_attendees_delete on public.meeting_attendees for delete to authenticated
  using (public.has_permission('meetings', 'edit'));

create table if not exists public.meeting_decisions (
  id          text primary key default gen_random_uuid()::text,
  meeting_id  text not null references public.meetings(id) on delete cascade,
  decision_en text not null, decision_ar text not null default '',
  owner_id    uuid references public.profiles(id) on delete set null,
  due_on      date,
  task_id     text references public.tasks(id) on delete set null,
  status      text not null default 'open' check (status in ('open', 'in_progress', 'done', 'cancelled')),
  department_id text references public.departments(id) on delete set null,
  attributes  jsonb not null default '{}',
  created_at  timestamptz not null default now(),
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references public.profiles(id) on delete set null,
  deleted_at  timestamptz
);
select public.secure_module_table('public.meeting_decisions', 'meetings', 'department_id', 'owner_id');
drop policy if exists meeting_decisions_select_attendee on public.meeting_decisions;
create policy meeting_decisions_select_attendee on public.meeting_decisions for select to authenticated
  using (deleted_at is null and public.is_meeting_attendee(meeting_id));

-- ---------------------------------------------------------------------------
-- Complaints, requests & suggestions
-- ---------------------------------------------------------------------------
create table if not exists public.tickets (
  id            text primary key default gen_random_uuid()::text,
  reference     text not null unique default ('T-' || to_char(now(), 'YYMMDD') || '-' || substr(md5(random()::text), 1, 5)),
  kind          text not null check (kind in ('complaint', 'request', 'suggestion')),
  category      text not null default 'general',
  subject       text not null check (length(trim(subject)) between 3 and 200),
  description   text not null check (length(trim(description)) >= 5),
  submitted_by  uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  department_id text references public.departments(id) on delete set null,
  assigned_to   uuid references public.profiles(id) on delete set null,
  priority      text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status        text not null default 'submitted' check (status in ('submitted', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected')),
  resolution    text,
  resolved_at   timestamptz,
  satisfaction  int check (satisfaction is null or satisfaction between 1 and 5),
  feedback      text,
  attributes    jsonb not null default '{}',
  created_at    timestamptz not null default now(),
  created_by    uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at    timestamptz not null default now(),
  updated_by    uuid references public.profiles(id) on delete set null,
  deleted_at    timestamptz
);
create index if not exists tickets_status_idx on public.tickets (status, department_id);
select public.secure_module_table('public.tickets', 'tickets', 'department_id', 'assigned_to');
-- Any signed-in member of the faculty may submit (as themselves) and follow
-- their own tickets.
drop policy if exists tickets_insert on public.tickets;
create policy tickets_insert on public.tickets for insert to authenticated
  with check (submitted_by = (select auth.uid()) and status = 'submitted' and assigned_to is null);
drop policy if exists tickets_select_own on public.tickets;
create policy tickets_select_own on public.tickets for select to authenticated
  using (deleted_at is null and (submitted_by = (select auth.uid()) or assigned_to = (select auth.uid())));
drop policy if exists tickets_update_own on public.tickets;
create policy tickets_update_own on public.tickets for update to authenticated
  using (submitted_by = (select auth.uid()) or assigned_to = (select auth.uid()))
  with check (submitted_by = (select auth.uid()) or assigned_to = (select auth.uid()));

create or replace function public.ticket_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  staff boolean;
begin
  if uid is null then return new; end if;
  staff := public.can_access('tickets', 'edit', old.department_id, old.assigned_to)
           or coalesce(old.assigned_to = uid, false);
  if not staff then
    -- Submitters may only rate a resolved ticket.
    if (to_jsonb(new) - array['satisfaction', 'feedback', 'updated_at', 'updated_by'])
       is distinct from (to_jsonb(old) - array['satisfaction', 'feedback', 'updated_at', 'updated_by'])
       or old.status not in ('resolved', 'closed') then
      raise exception 'Submitters can only rate a resolved ticket' using errcode = '42501';
    end if;
  end if;
  if new.status = 'resolved' and old.status is distinct from 'resolved' then
    new.resolved_at := now();
    if coalesce(trim(new.resolution), '') = '' then
      raise exception 'A resolution note is required' using errcode = '23514';
    end if;
  end if;
  new.submitted_by := old.submitted_by;
  return new;
end $$;
drop trigger if exists a0_guard on public.tickets;
create trigger a0_guard before update on public.tickets
  for each row execute function public.ticket_guard();

create or replace function public.notify_ticket_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.assigned_to is not null and new.assigned_to is distinct from old.assigned_to then
    perform public._notify(new.assigned_to, 'assignment', 'Ticket assigned to you', 'تم إسناد طلب إليك',
      new.subject, new.subject, '/portal#/students/requests?id=' || new.id, 'tickets', new.id);
  end if;
  if new.status is distinct from old.status and new.submitted_by is distinct from auth.uid() then
    perform public._notify(new.submitted_by, 'status', 'Your ticket ' || new.reference || ' is now ' || new.status,
      'تم تحديث حالة طلبك ' || new.reference, new.subject, new.subject,
      '/portal#/students/requests?id=' || new.id, 'tickets', new.id);
  end if;
  return new;
end $$;
drop trigger if exists c_notify on public.tickets;
create trigger c_notify after update on public.tickets
  for each row execute function public.notify_ticket_change();

-- ---------------------------------------------------------------------------
-- Document management
-- ---------------------------------------------------------------------------
create table if not exists public.documents (
  id             text primary key default gen_random_uuid()::text,
  title_en       text not null, title_ar text not null,
  description_en text, description_ar text,
  category       text not null default 'general',
  department_id  text references public.departments(id) on delete set null,
  visibility     text not null default 'internal' check (visibility in ('public', 'internal', 'restricted')),
  current_version int not null default 0
);
select public.add_workflow_columns('public.documents');
select public.secure_content_table('public.documents', 'documents', true);
drop policy if exists documents_public_select on public.documents;
create policy documents_public_select on public.documents for select to anon, authenticated
  using (visibility = 'public' and public.is_publicly_visible(status, deleted_at, publish_at, expires_at));
-- Restricted documents: only their author and approvers, whatever else applies.
drop policy if exists documents_restricted on public.documents;
create policy documents_restricted on public.documents as restrictive for select to anon, authenticated
  using (visibility <> 'restricted' or created_by = (select auth.uid())
         or public.can_access('documents', 'approve', department_id, created_by));

create table if not exists public.document_versions (
  id           text primary key default gen_random_uuid()::text,
  document_id  text not null references public.documents(id) on delete cascade,
  version      int not null check (version > 0),
  storage_path text not null check (storage_path ~ '^documents/'),
  file_name    text not null,
  mime_type    text,
  size_bytes   bigint,
  note         text,
  uploaded_at  timestamptz not null default now(),
  uploaded_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  unique (document_id, version)
);
alter table public.document_versions enable row level security;
select public.attach_audit('public.document_versions');
drop policy if exists document_versions_select on public.document_versions;
create policy document_versions_select on public.document_versions for select to anon, authenticated
  using (exists (select 1 from public.documents d where d.id = document_id));  -- inherits documents RLS
drop policy if exists document_versions_insert on public.document_versions;
create policy document_versions_insert on public.document_versions for insert to authenticated
  with check (storage_path like 'documents/' || document_id || '/%'
              and exists (select 1 from public.documents d where d.id = document_id
                          and d.status in ('draft', 'under_review')
                          and public.can_access('documents', 'edit', d.department_id, d.created_by)));

create or replace function public.document_version_bump() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.documents set current_version = greatest(current_version, new.version) where id = new.document_id;
  return new;
end $$;
drop trigger if exists c_bump on public.document_versions;
create trigger c_bump after insert on public.document_versions
  for each row execute function public.document_version_bump();

-- ---------------------------------------------------------------------------
-- Students, advising, academic warnings (sensitive)
-- ---------------------------------------------------------------------------
create table if not exists public.students (
  id               text primary key default gen_random_uuid()::text,
  profile_id       uuid unique references public.profiles(id) on delete set null,
  student_code     text not null unique,
  full_name_en     text not null, full_name_ar text not null,
  program_id       text references public.academic_programs(id) on delete set null,
  department_id    text references public.departments(id) on delete set null,
  level            int check (level between 1 and 6),
  enrollment_year  int check (enrollment_year between 2000 and 2100),
  gpa              numeric(3,2) check (gpa is null or gpa between 0 and 4),
  credits_completed int not null default 0 check (credits_completed >= 0),
  academic_status  text not null default 'good_standing'
                   check (academic_status in ('good_standing', 'warning', 'probation', 'graduated', 'withdrawn', 'suspended')),
  advisor_id       uuid references public.profiles(id) on delete set null,
  attributes       jsonb not null default '{}',
  created_at       timestamptz not null default now(),
  created_by       uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at       timestamptz not null default now(),
  updated_by       uuid references public.profiles(id) on delete set null,
  deleted_at       timestamptz
);
create index if not exists students_advisor_idx on public.students (advisor_id);
create index if not exists students_department_idx on public.students (department_id, academic_status);
select public.secure_module_table('public.students', 'students', 'department_id', 'advisor_id');
drop policy if exists students_select_self on public.students;
create policy students_select_self on public.students for select to authenticated
  using (deleted_at is null and (profile_id = (select auth.uid()) or advisor_id = (select auth.uid())));

create table if not exists public.advising_sessions (
  id            text primary key default gen_random_uuid()::text,
  student_id    text not null references public.students(id) on delete cascade,
  advisor_id    uuid not null default auth.uid() references public.profiles(id) on delete set null,
  department_id text references public.departments(id) on delete set null,
  held_on       date not null default current_date,
  mode          text not null default 'in_person' check (mode in ('in_person', 'online', 'phone')),
  topic         text not null,
  notes         text,
  follow_up_on  date,
  risk_level    text not null default 'none' check (risk_level in ('none', 'low', 'medium', 'high')),
  attributes    jsonb not null default '{}',
  created_at    timestamptz not null default now(),
  created_by    uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at    timestamptz not null default now(),
  updated_by    uuid references public.profiles(id) on delete set null,
  deleted_at    timestamptz
);
create index if not exists advising_sessions_student_idx on public.advising_sessions (student_id, held_on desc);
select public.secure_module_table('public.advising_sessions', 'advising', 'department_id', 'advisor_id');

create or replace function public.inherit_student_department() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.department_id := (select department_id from public.students where id = new.student_id);
  return new;
end $$;
drop trigger if exists a0_department on public.advising_sessions;
create trigger a0_department before insert or update of student_id on public.advising_sessions
  for each row execute function public.inherit_student_department();

-- The assigned advisor can always record sessions for their own advisees.
create or replace function public.is_advisor_of(p_student text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.students s where s.id = p_student and s.advisor_id = auth.uid())
$$;
drop policy if exists advising_sessions_advisor_insert on public.advising_sessions;
create policy advising_sessions_advisor_insert on public.advising_sessions for insert to authenticated
  with check (advisor_id = (select auth.uid()) and public.is_advisor_of(student_id));
drop policy if exists advising_sessions_advisor_select on public.advising_sessions;
create policy advising_sessions_advisor_select on public.advising_sessions for select to authenticated
  using (deleted_at is null and advisor_id = (select auth.uid()));
drop policy if exists advising_sessions_advisor_update on public.advising_sessions;
create policy advising_sessions_advisor_update on public.advising_sessions for update to authenticated
  using (advisor_id = (select auth.uid())) with check (advisor_id = (select auth.uid()));

create table if not exists public.academic_warnings (
  id            text primary key default gen_random_uuid()::text,
  student_id    text not null references public.students(id) on delete cascade,
  department_id text references public.departments(id) on delete set null,
  term_label    text not null,
  level         text not null check (level in ('first', 'second', 'final')),
  reason        text not null,
  issued_on     date not null default current_date,
  attributes    jsonb not null default '{}',
  created_at    timestamptz not null default now(),
  created_by    uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at    timestamptz not null default now(),
  updated_by    uuid references public.profiles(id) on delete set null,
  deleted_at    timestamptz,
  unique (student_id, term_label, level)
);
drop trigger if exists a0_department on public.academic_warnings;
create trigger a0_department before insert or update of student_id on public.academic_warnings
  for each row execute function public.inherit_student_department();
select public.secure_module_table('public.academic_warnings', 'students', 'department_id');
drop policy if exists academic_warnings_select_self on public.academic_warnings;
create policy academic_warnings_select_self on public.academic_warnings for select to authenticated
  using (deleted_at is null and exists (
    select 1 from public.students s
    where s.id = student_id and (s.profile_id = (select auth.uid()) or s.advisor_id = (select auth.uid()))));

-- ---------------------------------------------------------------------------
-- Deadline reminders — call from pg_cron (see docs/DEPLOYMENT.md):
--   select cron.schedule('fcit-reminders', '0 6 * * *', 'select public.queue_deadline_reminders()');
-- ---------------------------------------------------------------------------
create or replace function public.queue_deadline_reminders() returns int
language plpgsql security definer set search_path = public as $$
declare n int := 0; c int;
begin
  insert into public.notifications (recipient_id, kind, title_en, title_ar, body_en, body_ar, link, entity, record_id)
  select t.assignee_id, 'deadline', 'Task due soon', 'مهمة يقترب موعدها', t.title_en, nullif(t.title_ar, ''),
         '/portal#/operations/tasks?id=' || t.id, 'tasks', t.id
  from public.tasks t
  where t.deleted_at is null and t.assignee_id is not null
    and t.status in ('todo', 'in_progress', 'blocked')
    and t.due_on between current_date and current_date + 2
    and not exists (select 1 from public.notifications n2
                    where n2.entity = 'tasks' and n2.record_id = t.id and n2.kind = 'deadline'
                      and n2.created_at > now() - interval '20 hours');
  get diagnostics c = row_count; n := n + c;

  insert into public.notifications (recipient_id, kind, title_en, title_ar, body_en, body_ar, link, entity, record_id)
  select e.responsible_id, 'deadline', 'Evidence due soon', 'دليل يقترب موعد تسليمه', e.title_en, e.title_ar,
         '/portal#/quality/evidence?id=' || e.id, 'quality_evidence', e.id
  from public.quality_evidence e
  where e.deleted_at is null and e.responsible_id is not null
    and e.status in ('pending_submission', 'revision_required')
    and e.due_on between current_date and current_date + 7
    and not exists (select 1 from public.notifications n2
                    where n2.entity = 'quality_evidence' and n2.record_id = e.id and n2.kind = 'deadline'
                      and n2.created_at > now() - interval '20 hours');
  get diagnostics c = row_count; n := n + c;
  return n;
end $$;
revoke all on function public.queue_deadline_reminders() from public, anon, authenticated;
