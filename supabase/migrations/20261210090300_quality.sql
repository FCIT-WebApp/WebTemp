-- ============================================================================
-- 20261210090300 — Quality Assurance & Accreditation
-- ----------------------------------------------------------------------------
-- Configurable accreditation structure (nothing hard-coded):
--   accreditation_frameworks → standards → criteria → indicators
-- Evidence repository with review workflow and full history:
--   pending_submission → submitted → under_review → revision_required ↺ → approved
-- Strategic planning: plans → objectives → initiatives; KPIs + measurements
-- Corrective & preventive actions, committees, self-study / annual reports,
-- internal audits.
-- ============================================================================

-- Generic per-operation RLS for module tables (reused by later migrations).
create or replace function public.secure_module_table(
  p_table regclass, p_module text, p_dept_col text default null, p_owner_col text default 'created_by'
) returns void
language plpgsql as $$
declare
  t     text := replace(p_table::text, 'public.', '');
  dept  text := coalesce(p_dept_col, 'null::text');
  ownr  text := coalesce(p_owner_col, 'null::uuid');
begin
  execute format('drop trigger if exists a_updated on %s', p_table);
  execute format('create trigger a_updated before update on %s
                    for each row execute function public.set_updated_at()', p_table);
  perform public.attach_audit(p_table);
  execute format('alter table %s enable row level security', p_table);

  execute format('drop policy if exists %I on %s', t || '_select', p_table);
  execute format($p$create policy %1$I on %2$s for select to authenticated
                    using (public.can_access(%3$L, 'view', %4$s, %5$s)
                           and (deleted_at is null or public.can_access(%3$L, 'delete', %4$s, %5$s)))$p$,
                 t || '_select', p_table, p_module, dept, ownr);
  execute format('drop policy if exists %I on %s', t || '_insert', p_table);
  execute format($p$create policy %1$I on %2$s for insert to authenticated
                    with check (public.can_access(%3$L, 'create', %4$s, %5$s))$p$,
                 t || '_insert', p_table, p_module, dept, ownr);
  execute format('drop policy if exists %I on %s', t || '_update', p_table);
  execute format($p$create policy %1$I on %2$s for update to authenticated
                    using (public.can_access(%3$L, 'edit', %4$s, %5$s))
                    with check (public.can_access(%3$L, 'edit', %4$s, %5$s))$p$,
                 t || '_update', p_table, p_module, dept, ownr);
  execute format('drop policy if exists %I on %s', t || '_delete', p_table);
  execute format($p$create policy %1$I on %2$s for delete to authenticated
                    using (public.can_access(%3$L, 'delete', %4$s, %5$s))$p$,
                 t || '_delete', p_table, p_module, dept, ownr);
end $$;

-- ---------------------------------------------------------------------------
-- Academic years
-- ---------------------------------------------------------------------------
create table if not exists public.academic_years (
  id         text primary key check (id ~ '^\d{4}-\d{4}$'),
  starts_on  date not null,
  ends_on    date not null,
  is_current boolean not null default false,
  constraint academic_years_dates check (ends_on > starts_on)
);
create unique index if not exists academic_years_one_current on public.academic_years (is_current) where is_current;
alter table public.academic_years enable row level security;
drop policy if exists academic_years_select on public.academic_years;
create policy academic_years_select on public.academic_years for select to anon, authenticated using (true);
drop policy if exists academic_years_insert on public.academic_years;
create policy academic_years_insert on public.academic_years for insert to authenticated
  with check (public.has_permission('settings', 'edit'));
drop policy if exists academic_years_update on public.academic_years;
create policy academic_years_update on public.academic_years for update to authenticated
  using (public.has_permission('settings', 'edit')) with check (public.has_permission('settings', 'edit'));
select public.attach_audit('public.academic_years');

-- ---------------------------------------------------------------------------
-- Accreditation structure
-- ---------------------------------------------------------------------------
create table if not exists public.accreditation_frameworks (
  id             text primary key default gen_random_uuid()::text,
  code           text not null unique,
  scope          text not null check (scope in ('institutional', 'program')),
  program_id     text references public.academic_programs(id) on delete set null,
  name_en        text not null, name_ar text not null,
  issuing_body_en text, issuing_body_ar text,
  version        text,
  description_en text, description_ar text,
  is_active      boolean not null default true,
  sort_order     int not null default 0,
  attributes     jsonb not null default '{}',
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles(id) on delete set null,
  deleted_at     timestamptz
);
select public.secure_module_table('public.accreditation_frameworks', 'standards');

create table if not exists public.accreditation_standards (
  id             text primary key default gen_random_uuid()::text,
  framework_id   text not null references public.accreditation_frameworks(id) on delete cascade,
  code           text not null,
  title_en       text not null, title_ar text not null,
  description_en text, description_ar text,
  weight         numeric(5,2) check (weight is null or weight >= 0),
  sort_order     int not null default 0,
  attributes     jsonb not null default '{}',
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles(id) on delete set null,
  deleted_at     timestamptz,
  unique (framework_id, code)
);
select public.secure_module_table('public.accreditation_standards', 'standards');

create table if not exists public.accreditation_criteria (
  id             text primary key default gen_random_uuid()::text,
  standard_id    text not null references public.accreditation_standards(id) on delete cascade,
  code           text not null,
  title_en       text not null, title_ar text not null,
  description_en text, description_ar text,
  sort_order     int not null default 0,
  attributes     jsonb not null default '{}',
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles(id) on delete set null,
  deleted_at     timestamptz,
  unique (standard_id, code)
);
select public.secure_module_table('public.accreditation_criteria', 'standards');

create table if not exists public.accreditation_indicators (
  id             text primary key default gen_random_uuid()::text,
  criterion_id   text not null references public.accreditation_criteria(id) on delete cascade,
  code           text not null,
  title_en       text not null, title_ar text not null,
  description_en text, description_ar text,
  measurement    text not null default 'qualitative' check (measurement in ('qualitative', 'quantitative')),
  target_text    text,
  sort_order     int not null default 0,
  attributes     jsonb not null default '{}',
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles(id) on delete set null,
  deleted_at     timestamptz,
  unique (criterion_id, code)
);
select public.secure_module_table('public.accreditation_indicators', 'standards');

-- ---------------------------------------------------------------------------
-- Evidence repository
-- ---------------------------------------------------------------------------
create table if not exists public.quality_evidence (
  id               text primary key default gen_random_uuid()::text,
  title_en         text not null check (length(trim(title_en)) > 0),
  title_ar         text not null check (length(trim(title_ar)) > 0),
  description_en   text, description_ar text,
  standard_id      text not null references public.accreditation_standards(id) on delete restrict,
  criterion_id     text references public.accreditation_criteria(id) on delete set null,
  indicator_id     text references public.accreditation_indicators(id) on delete set null,
  department_id    text references public.departments(id) on delete set null,
  responsible_id   uuid references public.profiles(id) on delete set null,
  reviewer_id      uuid references public.profiles(id) on delete set null,
  academic_year_id text references public.academic_years(id) on delete set null,
  status           public.evidence_status not null default 'pending_submission',
  review_note      text,
  due_on           date,
  submitted_at     timestamptz,
  reviewed_at      timestamptz,
  approved_at      timestamptz,
  approved_by      uuid references public.profiles(id) on delete set null,
  current_file_id  text,
  attributes       jsonb not null default '{}',
  created_at       timestamptz not null default now(),
  created_by       uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at       timestamptz not null default now(),
  updated_by       uuid references public.profiles(id) on delete set null,
  deleted_at       timestamptz
);
create index if not exists quality_evidence_standard_idx on public.quality_evidence (standard_id, criterion_id);
create index if not exists quality_evidence_status_idx   on public.quality_evidence (status) where deleted_at is null;
create index if not exists quality_evidence_dept_idx     on public.quality_evidence (department_id);
create index if not exists quality_evidence_resp_idx     on public.quality_evidence (responsible_id);
create index if not exists quality_evidence_year_idx     on public.quality_evidence (academic_year_id);

create table if not exists public.quality_evidence_files (
  id           text primary key default gen_random_uuid()::text,
  evidence_id  text not null references public.quality_evidence(id) on delete cascade,
  version      int not null check (version > 0),
  storage_path text not null check (storage_path ~ '^evidence/'),
  file_name    text not null,
  mime_type    text,
  size_bytes   bigint check (size_bytes is null or size_bytes >= 0),
  note         text,
  uploaded_at  timestamptz not null default now(),
  uploaded_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  unique (evidence_id, version)
);

alter table public.quality_evidence
  drop constraint if exists quality_evidence_current_file_fk,
  add constraint quality_evidence_current_file_fk
    foreign key (current_file_id) references public.quality_evidence_files(id) on delete set null;

create table if not exists public.quality_evidence_events (
  id          bigint generated always as identity primary key,
  evidence_id text not null references public.quality_evidence(id) on delete cascade,
  kind        text not null check (kind in ('status_change', 'comment', 'file_upload')),
  from_status public.evidence_status,
  to_status   public.evidence_status,
  comment     text,
  actor_id    uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists quality_evidence_events_idx on public.quality_evidence_events (evidence_id, created_at);

-- Workflow guard + history
create or replace function public.evidence_workflow_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  uid       uuid := auth.uid();
  dept      text := coalesce(old.department_id, new.department_id);
  is_resp   boolean := coalesce(uid = coalesce(old.responsible_id, new.responsible_id), false);
  can_edit  boolean := public.can_access('evidence', 'edit', dept, coalesce(old.responsible_id, new.responsible_id));
  can_appr  boolean := public.can_access('evidence', 'approve', dept, coalesce(old.responsible_id, new.responsible_id));
  j_old jsonb; j_new jsonb;
  wf text[] := array['status', 'review_note', 'submitted_at', 'reviewed_at', 'approved_at', 'approved_by',
                     'reviewer_id', 'current_file_id', 'updated_at', 'updated_by', 'created_at', 'created_by', 'deleted_at'];
begin
  if uid is null then
    if current_user in ('anon', 'authenticated') then
      raise exception 'authentication required' using errcode = '42501';
    end if;
    return new;
  end if;

  -- The criterion / indicator must belong to the selected standard / criterion.
  if new.criterion_id is not null and not exists (
    select 1 from public.accreditation_criteria c where c.id = new.criterion_id and c.standard_id = new.standard_id) then
    raise exception 'Criterion % does not belong to standard %', new.criterion_id, new.standard_id using errcode = '23514';
  end if;
  if new.indicator_id is not null and not exists (
    select 1 from public.accreditation_indicators i where i.id = new.indicator_id and i.criterion_id = new.criterion_id) then
    raise exception 'Indicator % does not belong to criterion %', new.indicator_id, new.criterion_id using errcode = '23514';
  end if;

  if tg_op = 'INSERT' then
    if new.status not in ('pending_submission', 'submitted') then
      raise exception 'New evidence starts as pending submission or submitted' using errcode = '22023';
    end if;
    new.created_by := uid;
    new.approved_by := null; new.approved_at := null; new.reviewed_at := null;
    new.submitted_at := case when new.status = 'submitted' then now() end;
    return new;
  end if;

  if new.status is distinct from old.status then
    if not (
         (old.status in ('pending_submission', 'revision_required') and new.status = 'submitted' and (is_resp or can_edit))
      or (old.status = 'submitted'    and new.status = 'pending_submission' and (is_resp or can_edit))
      or (old.status = 'submitted'    and new.status = 'under_review'       and can_appr)
      or (old.status = 'under_review' and new.status in ('revision_required', 'approved') and can_appr)
      or (old.status = 'approved'     and new.status = 'under_review'       and can_appr)
    ) then
      raise exception 'Evidence transition % -> % is not allowed for your role', old.status, new.status
        using errcode = '42501';
    end if;
    if new.status = 'revision_required' and coalesce(trim(new.review_note), '') = '' then
      raise exception 'A review comment is required when requesting a revision' using errcode = '23514';
    end if;
    -- Separation of duties: nobody approves evidence they are responsible for.
    if new.status = 'approved' and is_resp then
      raise exception 'The responsible person cannot approve their own evidence' using errcode = '42501';
    end if;
    new.submitted_at := case when new.status = 'submitted' then now() else old.submitted_at end;
    if new.status in ('under_review', 'revision_required', 'approved') then
      new.reviewed_at := now();
      new.reviewer_id := uid;
    end if;
    if new.status = 'approved' then
      new.approved_at := now(); new.approved_by := uid;
    else
      new.approved_at := null; new.approved_by := null;
    end if;
  else
    new.approved_at := old.approved_at; new.approved_by := old.approved_by;
    new.submitted_at := old.submitted_at; new.reviewed_at := old.reviewed_at;
    if new.reviewer_id is distinct from old.reviewer_id and not can_appr then
      raise exception 'Only reviewers can assign the reviewer' using errcode = '42501';
    end if;
  end if;

  j_old := to_jsonb(old) - wf;
  j_new := to_jsonb(new) - wf;
  if j_new is distinct from j_old then
    if old.status = 'approved' and not can_appr then
      raise exception 'Approved evidence can only be changed by a reviewer' using errcode = '42501';
    elsif old.status in ('submitted', 'under_review') and not (can_edit or can_appr) then
      raise exception 'Evidence under review is locked' using errcode = '42501';
    elsif not (is_resp or can_edit or can_appr) then
      raise exception 'You do not have permission to edit this evidence' using errcode = '42501';
    end if;
  end if;

  new.created_by := old.created_by; new.created_at := old.created_at;
  new.updated_by := uid; new.updated_at := now();
  return new;
end $$;

drop trigger if exists a_workflow on public.quality_evidence;
create trigger a_workflow before insert or update on public.quality_evidence
  for each row execute function public.evidence_workflow_guard();

create or replace function public.evidence_history() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.quality_evidence_events (evidence_id, kind, from_status, to_status, comment, actor_id)
    values (new.id, 'status_change',
            case when tg_op = 'UPDATE' then old.status end, new.status,
            case when tg_op = 'UPDATE' then new.review_note end, auth.uid());
  end if;
  return new;
end $$;

drop trigger if exists b_history on public.quality_evidence;
create trigger b_history after insert or update on public.quality_evidence
  for each row execute function public.evidence_history();
select public.attach_audit('public.quality_evidence');
select public.attach_audit('public.quality_evidence_files');

create or replace function public.can_see_evidence(p_evidence_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.quality_evidence e
    where e.id = p_evidence_id
      and (e.responsible_id = auth.uid() or e.reviewer_id = auth.uid()
           or public.can_access('evidence', 'view', e.department_id, e.responsible_id))
  )
$$;

create or replace function public.can_contribute_evidence(p_evidence_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.quality_evidence e
    where e.id = p_evidence_id
      and e.status in ('pending_submission', 'revision_required', 'submitted')
      and (e.responsible_id = auth.uid()
           or public.can_access('evidence', 'edit', e.department_id, e.responsible_id))
  )
$$;

alter table public.quality_evidence        enable row level security;
alter table public.quality_evidence_files  enable row level security;
alter table public.quality_evidence_events enable row level security;

drop policy if exists quality_evidence_select on public.quality_evidence;
create policy quality_evidence_select on public.quality_evidence for select to authenticated
  using ((deleted_at is null or public.can_access('evidence', 'delete', department_id, responsible_id))
     and (responsible_id = (select auth.uid()) or reviewer_id = (select auth.uid())
          or public.can_access('evidence', 'view', department_id, responsible_id)));
drop policy if exists quality_evidence_insert on public.quality_evidence;
create policy quality_evidence_insert on public.quality_evidence for insert to authenticated
  with check (public.can_access('evidence', 'create', department_id, responsible_id));
drop policy if exists quality_evidence_update on public.quality_evidence;
create policy quality_evidence_update on public.quality_evidence for update to authenticated
  using (responsible_id = (select auth.uid())
      or public.can_access('evidence', 'edit', department_id, responsible_id)
      or public.can_access('evidence', 'approve', department_id, responsible_id))
  with check (responsible_id = (select auth.uid())
      or public.can_access('evidence', 'edit', department_id, responsible_id)
      or public.can_access('evidence', 'approve', department_id, responsible_id));
drop policy if exists quality_evidence_delete on public.quality_evidence;
create policy quality_evidence_delete on public.quality_evidence for delete to authenticated
  using (status = 'pending_submission' and public.can_access('evidence', 'delete', department_id, responsible_id));

drop policy if exists quality_evidence_files_select on public.quality_evidence_files;
create policy quality_evidence_files_select on public.quality_evidence_files for select to authenticated
  using (public.can_see_evidence(evidence_id));
drop policy if exists quality_evidence_files_insert on public.quality_evidence_files;
create policy quality_evidence_files_insert on public.quality_evidence_files for insert to authenticated
  with check (public.can_contribute_evidence(evidence_id)
              and storage_path like 'evidence/' || evidence_id || '/%');
-- Files are immutable versions: no UPDATE policy; delete only with evidence delete rights.
drop policy if exists quality_evidence_files_delete on public.quality_evidence_files;
create policy quality_evidence_files_delete on public.quality_evidence_files for delete to authenticated
  using (public.has_permission('evidence', 'delete'));

drop policy if exists quality_evidence_events_select on public.quality_evidence_events;
create policy quality_evidence_events_select on public.quality_evidence_events for select to authenticated
  using (public.can_see_evidence(evidence_id));
-- Users may add comments (never status changes — those come from the trigger).
drop policy if exists quality_evidence_events_insert on public.quality_evidence_events;
create policy quality_evidence_events_insert on public.quality_evidence_events for insert to authenticated
  with check (kind = 'comment' and from_status is null and to_status is null
              and actor_id = (select auth.uid()) and public.can_see_evidence(evidence_id));

-- ---------------------------------------------------------------------------
-- Strategic planning & KPIs
-- ---------------------------------------------------------------------------
create table if not exists public.strategic_plans (
  id          text primary key default gen_random_uuid()::text,
  code        text not null unique,
  title_en    text not null, title_ar text not null,
  starts_on   date not null,
  ends_on     date not null,
  status      text not null default 'draft' check (status in ('draft', 'active', 'closed')),
  attributes  jsonb not null default '{}',
  created_at  timestamptz not null default now(),
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references public.profiles(id) on delete set null,
  deleted_at  timestamptz,
  constraint strategic_plans_dates check (ends_on > starts_on)
);
select public.secure_module_table('public.strategic_plans', 'strategic_goals');

create table if not exists public.strategic_objectives (
  id             text primary key default gen_random_uuid()::text,
  plan_id        text not null references public.strategic_plans(id) on delete cascade,
  code           text not null,
  title_en       text not null, title_ar text not null,
  description_en text, description_ar text,
  department_id  text references public.departments(id) on delete set null,
  sort_order     int not null default 0,
  attributes     jsonb not null default '{}',
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles(id) on delete set null,
  deleted_at     timestamptz,
  unique (plan_id, code)
);
select public.secure_module_table('public.strategic_objectives', 'strategic_goals', 'department_id');

create table if not exists public.strategic_initiatives (
  id             text primary key default gen_random_uuid()::text,
  objective_id   text not null references public.strategic_objectives(id) on delete cascade,
  code           text not null,
  title_en       text not null, title_ar text not null,
  description_en text, description_ar text,
  department_id  text references public.departments(id) on delete set null,
  responsible_id uuid references public.profiles(id) on delete set null,
  starts_on      date,
  ends_on        date,
  progress_pct   numeric(5,2) not null default 0 check (progress_pct between 0 and 100),
  status         text not null default 'not_started'
                 check (status in ('not_started', 'on_track', 'at_risk', 'delayed', 'completed', 'cancelled')),
  attributes     jsonb not null default '{}',
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles(id) on delete set null,
  deleted_at     timestamptz,
  unique (objective_id, code),
  constraint strategic_initiatives_dates check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
select public.secure_module_table('public.strategic_initiatives', 'strategic_goals', 'department_id', 'responsible_id');

create table if not exists public.kpis (
  id             text primary key default gen_random_uuid()::text,
  code           text not null unique,
  objective_id   text references public.strategic_objectives(id) on delete set null,
  initiative_id  text references public.strategic_initiatives(id) on delete set null,
  name_en        text not null, name_ar text not null,
  unit           text not null default '%',
  direction      text not null default 'increase' check (direction in ('increase', 'decrease')),
  baseline_value numeric,
  target_value   numeric not null,
  frequency      text not null default 'annual' check (frequency in ('monthly', 'quarterly', 'semester', 'annual')),
  department_id  text references public.departments(id) on delete set null,
  responsible_id uuid references public.profiles(id) on delete set null,
  data_source_en text, data_source_ar text,
  attributes     jsonb not null default '{}',
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles(id) on delete set null,
  deleted_at     timestamptz
);
select public.secure_module_table('public.kpis', 'kpis', 'department_id', 'responsible_id');

create table if not exists public.kpi_measurements (
  id           text primary key default gen_random_uuid()::text,
  kpi_id       text not null references public.kpis(id) on delete cascade,
  period_label text not null,
  period_end   date not null,
  actual_value numeric not null,
  note         text,
  evidence_id  text references public.quality_evidence(id) on delete set null,
  department_id text references public.departments(id) on delete set null,
  attributes   jsonb not null default '{}',
  created_at   timestamptz not null default now(),
  created_by   uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at   timestamptz not null default now(),
  updated_by   uuid references public.profiles(id) on delete set null,
  deleted_at   timestamptz,
  unique (kpi_id, period_label)
);
create index if not exists kpi_measurements_kpi_idx on public.kpi_measurements (kpi_id, period_end desc);
select public.secure_module_table('public.kpi_measurements', 'kpis', 'department_id');

-- Measurement inherits the KPI's department (used by department-scoped RLS).
create or replace function public.kpi_measurement_department() returns trigger
language plpgsql as $$
begin
  new.department_id := (select department_id from public.kpis where id = new.kpi_id);
  return new;
end $$;
drop trigger if exists a0_department on public.kpi_measurements;
create trigger a0_department before insert or update of kpi_id on public.kpi_measurements
  for each row execute function public.kpi_measurement_department();

-- Latest value and progress for each KPI (RLS of the caller applies).
create or replace view public.kpi_progress with (security_invoker = true) as
select
  k.id, k.code, k.name_en, k.name_ar, k.unit, k.direction, k.frequency,
  k.baseline_value, k.target_value, k.department_id, k.responsible_id, k.objective_id,
  m.actual_value  as latest_value,
  m.period_label  as latest_period,
  m.period_end    as latest_period_end,
  case
    when m.actual_value is null or k.baseline_value is null or k.target_value = k.baseline_value then null
    else greatest(0, least(100, round(100 * (m.actual_value - k.baseline_value) / (k.target_value - k.baseline_value), 1)))
  end as progress_pct
from public.kpis k
left join lateral (
  select actual_value, period_label, period_end
  from public.kpi_measurements km
  where km.kpi_id = k.id and km.deleted_at is null
  order by period_end desc
  limit 1
) m on true
where k.deleted_at is null;

-- ---------------------------------------------------------------------------
-- Corrective & preventive actions (CAPA)
-- ---------------------------------------------------------------------------
create table if not exists public.corrective_actions (
  id             text primary key default gen_random_uuid()::text,
  kind           text not null default 'corrective' check (kind in ('corrective', 'preventive')),
  source         text not null default 'review' check (source in ('internal_audit', 'external_review', 'survey', 'complaint', 'kpi', 'review', 'other')),
  title_en       text not null, title_ar text not null,
  description_en text, description_ar text,
  root_cause     text,
  action_plan    text,
  standard_id    text references public.accreditation_standards(id) on delete set null,
  evidence_id    text references public.quality_evidence(id) on delete set null,
  department_id  text references public.departments(id) on delete set null,
  responsible_id uuid references public.profiles(id) on delete set null,
  due_on         date,
  completed_on   date,
  status         text not null default 'open' check (status in ('open', 'in_progress', 'completed', 'verified', 'cancelled')),
  verified_by    uuid references public.profiles(id) on delete set null,
  attributes     jsonb not null default '{}',
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles(id) on delete set null,
  deleted_at     timestamptz
);
create index if not exists corrective_actions_status_idx on public.corrective_actions (status, due_on);
select public.secure_module_table('public.corrective_actions', 'improvement', 'department_id', 'responsible_id');

-- Only approvers can mark an action as verified.
create or replace function public.capa_verify_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and new.status = 'verified' and old.status is distinct from 'verified' then
    if not public.can_access('improvement', 'approve', new.department_id, new.responsible_id) then
      raise exception 'Verifying a corrective action requires the approve permission' using errcode = '42501';
    end if;
    new.verified_by := auth.uid();
  end if;
  return new;
end $$;
drop trigger if exists a0_verify on public.corrective_actions;
create trigger a0_verify before update on public.corrective_actions
  for each row execute function public.capa_verify_guard();

-- ---------------------------------------------------------------------------
-- Committees
-- ---------------------------------------------------------------------------
create table if not exists public.quality_committees (
  id          text primary key default gen_random_uuid()::text,
  name_en     text not null, name_ar text not null,
  mandate_en  text, mandate_ar text,
  department_id text references public.departments(id) on delete set null,
  starts_on   date,
  ends_on     date,
  attributes  jsonb not null default '{}',
  created_at  timestamptz not null default now(),
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references public.profiles(id) on delete set null,
  deleted_at  timestamptz
);
select public.secure_module_table('public.quality_committees', 'committees', 'department_id');

create table if not exists public.quality_committee_members (
  committee_id text not null references public.quality_committees(id) on delete cascade,
  profile_id   uuid not null references public.profiles(id) on delete cascade,
  position     text not null default 'member' check (position in ('chair', 'coordinator', 'secretary', 'member')),
  joined_on    date,
  primary key (committee_id, profile_id)
);
create unique index if not exists committee_one_chair on public.quality_committee_members (committee_id) where position = 'chair';
alter table public.quality_committee_members enable row level security;
select public.attach_audit('public.quality_committee_members');
drop policy if exists committee_members_select on public.quality_committee_members;
create policy committee_members_select on public.quality_committee_members for select to authenticated
  using (profile_id = (select auth.uid()) or public.has_permission('committees', 'view'));
drop policy if exists committee_members_insert on public.quality_committee_members;
create policy committee_members_insert on public.quality_committee_members for insert to authenticated
  with check (public.has_permission('committees', 'edit'));
drop policy if exists committee_members_update on public.quality_committee_members;
create policy committee_members_update on public.quality_committee_members for update to authenticated
  using (public.has_permission('committees', 'edit')) with check (public.has_permission('committees', 'edit'));
drop policy if exists committee_members_delete on public.quality_committee_members;
create policy committee_members_delete on public.quality_committee_members for delete to authenticated
  using (public.has_permission('committees', 'edit'));

-- ---------------------------------------------------------------------------
-- Self-study & annual quality reports (content workflow), internal audits
-- ---------------------------------------------------------------------------
create table if not exists public.quality_reports (
  id               text primary key default gen_random_uuid()::text,
  report_type      text not null check (report_type in ('self_study', 'annual_quality', 'program_review', 'other')),
  framework_id     text references public.accreditation_frameworks(id) on delete set null,
  program_id       text references public.academic_programs(id) on delete set null,
  academic_year_id text references public.academic_years(id) on delete set null,
  title_en         text not null, title_ar text not null,
  summary_en       text, summary_ar text,
  storage_path     text check (storage_path is null or storage_path ~ '^quality_reports/'),
  department_id    text references public.departments(id) on delete set null
);
select public.add_workflow_columns('public.quality_reports');
select public.secure_content_table('public.quality_reports', 'quality_reports', true);
-- Quality reports are internal documents: remove the anonymous visibility.
drop policy if exists quality_reports_public_select on public.quality_reports;

create table if not exists public.internal_audits (
  id              text primary key default gen_random_uuid()::text,
  title_en        text not null, title_ar text not null,
  scope_en        text, scope_ar text,
  department_id   text references public.departments(id) on delete set null,
  lead_auditor_id uuid references public.profiles(id) on delete set null,
  planned_on      date,
  conducted_on    date,
  findings        text,
  status          text not null default 'planned' check (status in ('planned', 'in_progress', 'reported', 'closed')),
  attributes      jsonb not null default '{}',
  created_at      timestamptz not null default now(),
  created_by      uuid default auth.uid() references public.profiles(id) on delete set null,
  updated_at      timestamptz not null default now(),
  updated_by      uuid references public.profiles(id) on delete set null,
  deleted_at      timestamptz
);
select public.secure_module_table('public.internal_audits', 'internal_audits', 'department_id', 'lead_auditor_id');
