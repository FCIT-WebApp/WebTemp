# IU FCIT Digital Platform — V3 Implementation Plan

Status: written at the start of the V3 work (December 2026) after a full audit of the V2
code base. Progress against this plan is tracked in `docs/IMPLEMENTATION_STATUS.md`.

---

## 1. Existing architecture (V2, as audited)

| Area | What exists |
|------|-------------|
| Framework | Next.js 16.5 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui (Radix) |
| Routing | **One route** (`src/app/page.tsx`) rendering a client-side `AppShell`. All 13 "portals" are switched by a URL hash (`#/quality/evidence`) inside a single client bundle. |
| Rendering | Every file is a Client Component (`"use client"`); no Server Components, no server actions, no API routes. |
| Data | `src/lib/collections.ts` — a zustand store persisted to **localStorage** (`iu-fcit-collections-v2`), seeded from `src/lib/data/*.ts` (≈45 collections). |
| Auth | `src/lib/rbac.ts` — demo accounts **with plaintext passwords compiled into the client bundle** (`DEMO_PASSWORDS`), session stored in localStorage. |
| RBAC | `ROLE_ENTITIES` matrix + `canAct()` checked inside the client store. The editable permission matrix is itself stored in localStorage, so any browser user can grant themselves rights. |
| Database | `supabase/schema.sql` (1 100 lines, single file, not versioned). Never connected to the app. |
| i18n | Inline bilingual pairs `L("en", "ar")` + `useLang()`; RTL handled on the client by setting `<html dir>` after hydration. |
| UI | 13 portal components (largest: `college-portal.tsx` 2 128 lines, `quality-portal.tsx` 1 892 lines, `entity-schemas.tsx` 1 451 lines), a generic `CrudManager`, horizontal navbar. Purple-dominant palette. |
| Tooling | `typescript.ignoreBuildErrors: true`; almost every ESLint rule disabled; no tests. |

### Current functionality worth preserving

- 13 portals with list / search / filter / sort / paginate / create / edit / archive / delete for ~45 entities via one `CrudManager`.
- Bilingual content model (`LText = { en, ar }`) used consistently across seed data and UI.
- Managed public-site sections (about, dean message, news/blog, partnerships, student life, videos, gallery, social links).
- Quality portal: institutional + program standards, criteria, evidence linked to criteria, strategic goals, committees (with Staff-Directory members), corrective actions, SWOT.
- Forms builder, surveys builder, regulations rules engine, journal, research, labs, student services, executive reports, admin (users, permission matrix, audit log).
- Command palette, skeletons, empty states, confirm dialogs, toasts.

## 2. Identified problems

### Security (critical)
1. **Plaintext demo passwords shipped to every browser** (`DEMO_PASSWORDS` in `src/lib/rbac.ts`) and in `demo_credentials.txt`.
2. Authentication is simulated; the session is a localStorage value anyone can edit.
3. Authorization is enforced only in client JavaScript — the permission matrix is user-editable localStorage.
4. `schema.sql` RLS issues: a single `for all` write policy per table that checks `can_act('edit')` for INSERT/UPDATE/DELETE alike; every signed-in user can **read every table** (including student and staff records); anonymous users can read news/announcements **regardless of draft status**; the storage bucket is **public** (evidence and internal documents world-readable); `audit_logs` accepts INSERTs from any signed-in user (forgeable); the audit trigger stores no old/new values.
5. `ignoreBuildErrors: true` hides type errors in production builds.

### Data & architecture
6. Institutional data lives in each browser; changes are not shared and vanish when storage is cleared.
7. No separation of UI / business logic / data access; 2 000-line portal components.
8. Schema IDs are UUIDs while app records use string IDs (`s1`, `ev-01`) — the documented "swap five primitives" migration path cannot work as described.
9. Roles are a Postgres enum (not configurable); no department scoping anywhere.

### Content accuracy (institutional risk)
10. The seed data presents **unverified institutional facts as real**: department chairs and head-counts, a Cybersecurity department and eight degree programmes (including MSc/PhD), a 2008 establishment year, phone `+20 2 2710 4400` / hotline `16648`, `fcit@iu.edu.eg`, and a Dean's message written in the Dean's voice. The official site (iu.edu.eg) lists **one** programme (BSc in Computers & Information Technology, 145 credit hours, English-taught), the departments **Computer Science, Artificial Intelligence, Information Systems, Digital Information**, hotline **16856**, and the Dean **Prof. Lamiaa A. Elrefaei**.
11. Dashboards show hard-coded statistics without saying they are demonstration figures.

### UX
12. Public website is a hash-routed client SPA: no SSR, no per-page URLs for search engines, RTL applied only after hydration (layout flash).
13. Fonts come from Google at build time (fails offline / in restricted CI).
14. No CMS publishing workflow (draft/review/approve/publish), no preview, no scheduling.
15. No evidence review workflow history; KPIs lack baseline/target/actual/frequency.

## 3. Required improvements → V3 decisions

| Requirement | Decision |
|-------------|----------|
| Real persistence | Supabase Postgres becomes the system of record. The app talks to it through **server actions** using the signed-in user's session (RLS applies), never the service-role key in the browser. |
| Keep existing portals working | Keep the `useCollection()` contract. Behind it, a **repository** chooses the adapter: `SupabaseAdapter` (live mode) or `DemoAdapter` (browser store, explicitly labelled demonstration). |
| Relational schema | Proper tables + FKs for the V3 core domains (identity/RBAC, departments, CMS, quality, operations, audit). Remaining legacy modules (journal, labs, forms/surveys builders, regulations engine…) persist through a typed transitional table `module_records` with per-module RLS, scheduled for normalisation (documented debt, see §5 Phase 6). |
| Auth | Supabase Auth (`@supabase/ssr`): login, logout, password reset, session refresh in `src/proxy.ts`, protected `/portal`. No passwords in source. |
| Demo mode | Only when Supabase is not configured **and** `ENABLE_DEMO_MODE=true` (default true in development only). Demo sign-in is a **role preview** with no password, clearly labelled everywhere. |
| RBAC | Roles and permissions become data (`roles`, `role_permissions`, `profiles.department_id`); `has_permission(module, action)` in SQL; per-operation RLS (SELECT/INSERT/UPDATE/DELETE) + department scoping; workflow transitions enforced by triggers. |
| Audit | Append-only `audit_log` populated by triggers with old/new values and request context; no UPDATE/DELETE possible; searchable report. |
| Public website | Real App Router routes rendered on the server (SEO, correct `dir` on first paint), cookie-persisted language, verified content only, editable placeholders marked "Requires administrative approval". |
| Design | New design tokens: academic navy as the structural colour, IU purple as the brand accent, warm orange used sparingly; Inter + IBM Plex Sans Arabic + Source Serif 4, self-hosted. |

## 4. Database migration strategy

- Location: `supabase/migrations/<timestamp>_<name>.sql` (Supabase CLI compatible, applied in order).
- `supabase/schema.sql` (V2) is kept for reference only and marked superseded.
- Every table: text primary key (compatible with existing string IDs), `created_at/by`, `updated_at/by`, `deleted_at` (soft delete), `attributes jsonb` for forward-compatible UI fields.
- Seeds: `supabase/seed.sql` contains **reference data only** (roles, permissions, verified departments/programme/site settings). Demonstration content is never inserted automatically.
- Tests: `supabase/tests/run.sh` applies all migrations to a throw-away PostgreSQL 16 cluster with Supabase `auth`/`storage` stubs and runs RLS/workflow assertions.

## 5. Implementation phases

1. **Foundation** — build health (no ignored errors), fonts, design tokens, strict config for new code.
2. **Database** — migrations, RLS, triggers, storage policies, SQL tests.
3. **Auth & data layer** — Supabase clients, proxy, auth pages, server actions, repository adapters, demo-mode gating, removal of passwords.
4. **Public website** — server-rendered pages, header/footer/navigation, homepage, all required pages, language switcher.
5. **Portals** — new application shell (sidebar, breadcrumbs), CMS workflow + preview + scheduling, QA evidence workflow + KPI tracking, Dean dashboard with data-source labelling, audit report.
6. **Follow-up (documented if not completed)** — normalise remaining legacy modules out of `module_records`, full UI for meetings/tasks/documents/advising on top of the new tables, file uploads to Storage from every form.

## 6. Testing & acceptance criteria

| Check | Tool | Must pass |
|-------|------|-----------|
| Type safety | `npm run typecheck` (whole project) + `tsconfig.strict.json` (new code, `noImplicitAny`) | 0 errors |
| Lint | `npm run lint` | 0 errors |
| Build | `npm run build` | succeeds without `ignoreBuildErrors` |
| Unit | `npm test` (Vitest): permissions, workflows, mappers, i18n formatting | all green |
| Database | `npm run test:db`: migrations apply cleanly; anon sees only published content; department scoping; workflow transitions; audit immutability; storage policies | all green |
| E2E | `npm run test:e2e` (Playwright): public pages EN/AR + `dir`, navigation, language persistence, portal role preview, CMS workflow, permission denial | all green |

A feature is "done" only when it works end-to-end in the mode it claims (demo or live) and is
listed in `docs/IMPLEMENTATION_STATUS.md` with how it was verified.
