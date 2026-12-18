# Database design

PostgreSQL 15+ on Supabase. All objects are created by versioned migrations in
`supabase/migrations/` (applied in filename order by `supabase db push` / `supabase start`).
`supabase/legacy_v2_schema.sql` is the superseded V2 file, kept for reference only.

## Migrations

| File | Contents |
|------|----------|
| `20261210090000_foundation_audit.sql` | `content_status`, `evidence_status`, `permission_scope` enums; `set_updated_at()`; **append-only `audit_log`** with old/new values, changed fields and request context; `audit_row_change()` trigger; `log_event()` RPC; immutability triggers. |
| `20261210090100_identity_rbac.sql` | `permission_actions`, `modules`, `roles` (configurable), `role_permissions` (role × module × action × **scope**), `departments`, `profiles` (1:1 `auth.users`, no role on sign-up); helpers `has_permission()`, `can_access()`, `my_permissions()`; privilege-escalation and lock-out guards. |
| `20261210090200_cms.sql` | Publishing workflow (`content_workflow_guard()`), `secure_content_table()`; `academic_programs`, `faculty_profiles`, `cms_pages`, `cms_hero_slides`, `cms_categories`, `cms_news`, `cms_events`, `cms_announcements`, `cms_research_highlights`, `cms_gallery_items`, `cms_site_settings`, `cms_navigation_items`. |
| `20261210090300_quality.sql` | `academic_years`; `accreditation_frameworks → standards → criteria → indicators`; `quality_evidence` (+ `_files`, `_events` history) with `evidence_workflow_guard()`; `strategic_plans → objectives → initiatives`; `kpis`, `kpi_measurements`, view `kpi_progress`; `corrective_actions`; `quality_committees` (+ members); `quality_reports`; `internal_audits`. |
| `20261210090400_operations.sql` | `people_directory` view; `notifications` (+ triggers for evidence, tasks, tickets); `tasks`; `meetings` (+ attendees, decisions); `tickets` (complaints & requests); `documents` (+ versions, restricted visibility); `students`, `advising_sessions`, `academic_warnings`; `queue_deadline_reminders()`. |
| `20261210090500_module_records.sql` | Transitional `module_records(module, id, data jsonb, …)` for legacy V2 modules, with per-module RLS, approve/publish guard and audit. |
| `20261210090600_storage.sql` | Buckets `public-media` (public read) and `private-documents` (never public); path-based policies tied to record-level RLS. |
| `20261210130000_multi_role_accounts.sql` (V3.1) | `roles.is_privileged`; **`user_roles`** (several roles per person, optional department scope, primary flag, expiry, granted by/at; one primary per person); `active_assignments()`; `has_permission()` / `can_access()` / `current_profile_role()` / `is_super_admin()` rewritten over all active assignments; `my_role_permissions()`, `my_account()`, `set_primary_role()`, `admin_user_directory()` (roles + last sign-in); `profiles.role_key` derived by trigger and no longer writable; `user_roles_guard()` (no self-assignment, privileged roles need `security.manage_permissions`, System Administrator only by a System Administrator) with `permission_change` audit; RESTRICTIVE `active_account_only` policy on every RLS table and `storage.objects` (deactivated accounts lose all access immediately); `workspace_switch` loggable event; `portal_link()` for path-based notification links. |

## Conventions

* **Keys** – `text` primary keys (`gen_random_uuid()::text` by default) so existing string
  IDs from V2 remain valid; `profiles.id` is the `auth.users` UUID.
* **Bilingual columns** – `*_en` / `*_ar`.
* **Audit fields** – `created_at/by`, `updated_at/by` on every table; creation metadata is
  immutable (trigger); workflow stamps (`submitted_*`, `reviewed_*`, `approved_*`,
  `published_*`) are written by triggers only.
* **Soft delete** – `deleted_at`; hard deletion of content is limited to drafts/archived.
* **`attributes jsonb`** – forward-compatible storage for UI fields that have no column
  yet (the mapper never discards data).
* **Integrity** – foreign keys with explicit `on delete` behaviour, `unique` constraints
  (slugs, codes, `(framework, code)`, `(kpi, period)`), `check` constraints (formats,
  ranges, enumerations), and trigger-level consistency (criterion belongs to standard).
* **Indexes** – status/schedule partial indexes for content, FK and filter columns for
  quality, recipient/read for notifications, GIN on `module_records.data`.

## Seeds (`supabase/seeds/`, generated)

| File | Source | Behaviour |
|------|--------|-----------|
| `01_rbac.sql` | `src/lib/permissions/matrix.ts` | Upserts actions, modules, roles; inserts missing default grants (admin edits are kept). |
| `02_institution.sql` | `src/content/institution.ts` | Verified departments, programme, pages, Dean profile, settings, navigation, hero slide, categories, academic years. Inserted only when missing — **never overwrites CMS edits or production data**. |

Regenerate after editing either source: `npm run db:generate-seed` (a unit test fails
if the SQL is stale). No demonstration data is ever inserted into the database.

## Migration strategy from V2

V2 never persisted to a database (browser storage only), so there is no production data
to migrate. Going live means: apply migrations → seeds → create accounts → enter or
import institutional data through the portal. Legacy modules start in `module_records`
and can be normalised one at a time (create table → copy `data` → switch the
`COLLECTION_SPECS` entry → drop the module rows).

## Scheduled jobs

Enable `pg_cron` (Database → Extensions) and schedule deadline reminders:

```sql
select cron.schedule('fcit-reminders', '0 6 * * *', 'select public.queue_deadline_reminders()');
```
