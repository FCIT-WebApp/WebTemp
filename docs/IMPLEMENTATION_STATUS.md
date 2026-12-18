# Implementation status — V3.1 (10 December 2026)

Legend: **Done** = implemented and verified as stated · **Partial** = implemented with a
documented gap · **Not started** = documented for the next phase.
"Verified" names the check that was actually executed (see `docs/TESTING.md`).

## Verification summary

| Check | Result |
|-------|--------|
| Type check (whole project) / strict (new code) | 0 errors / 0 errors |
| ESLint | 0 errors (86 warnings in legacy V2 code) |
| Unit tests | 91 passed (incl. the real route guard and user-administration server actions) |
| Database tests (PostgreSQL 16) | 112 assertions passed |
| Production builds | demo mode and unconfigured production mode both succeed |
| End-to-end (Playwright, demo build) | 40 passed; 10 live-Supabase tests skipped (opt-in) |
| **Live Supabase integration** | **Not executed** — no project credentials, and the local Supabase stack could not be started because downloading its GoTrue/PostgREST binaries was refused by the build environment's network policy. Code implemented; SQL verified on PostgreSQL; opt-in live suite `tests/e2e/auth-live.spec.ts` and acceptance script in `docs/DEPLOYMENT.md` §4. |

## V3.1 — IU brand identity & role-based experience

| # | Requirement | Status | Notes / how verified |
|---|-------------|--------|----------------------|
| 1 | Official IU colours verified, not assumed | Done | Read from iu.edu.eg's live theme variables and the logo pixels: purple #654b99 (primary, matches logo), orange #f14d20, navy #031f42; fonts Gordita/Butler/Tajawal; Arabic name جامعة الإبتكار. Sources in `docs/BRAND.md`. The previous navy/gold identity was removed. |
| 1 | Centralised tokens; IU purple dominant | Done | `src/app/globals.css` (official, derived, semantic, status, chart tokens). Contrast-checked: filled orange CTAs use a darker shade because white on #f14d20 is 3.6:1. |
| 1 | Applied everywhere | Done | Login, public site (utility bar, buttons, footer), portal sidebar / active states, dashboards and charts, print header for reports, branded loader and navigation progress bar, favicon from the official emblem, bilingual Supabase e-mail templates (`supabase/templates/`). Screenshots reviewed EN/AR/mobile. |
| 1 | Official logo, never altered | Done | Only the official files, height-based sizing preserving 1040×329; white variant on purple. Fonts: open substitutes for the licensed Gordita/Butler (documented). |
| 2 | Dedicated `/login` page | Done | Official logo, IU campus building photo, FCIT identity, title, e-mail, password with show/hide, remember me, forgot password, loading state, client + server validation, generic auth errors, responsive, AR/RTL. E2E (incl. Arabic and mobile overflow). |
| 2 | Supabase Auth, sessions, refresh, logout, reset, protected routes, unauthorised handling | Done (code) / **not executed live** | Server actions + `@supabase/ssr` HTTP-only cookies, proxy refresh, expired-session detection, remember-me as session cookies, other sessions signed out after a password change. Live suite written (opt-in). |
| 2 | No plaintext passwords / no hardcoded demo credentials | Done | Nothing stored in cookies, localStorage or code (E2E asserts it); demo mode is a password-less, labelled preview that is off in production builds and absent when Supabase is configured. |
| 3 | Redirect by authenticated role | Done | Dean → executive, Vice Dean → academic (+ executive), Faculty Admin → administration, QM → quality, Quality member → quality workspace, Dept Head → department, Program Coordinator → programme, Faculty member → faculty workspace, Staff → staff dashboard, Student → student portal; Editor → CMS, System Admin → users. Unit + server-guard + E2E. |
| 3 | No role choice at login; server validation; RLS | Done | Roles read per request from `user_roles` via RPC; route guard on every `/portal` URL; RLS over all assignments. |
| 3 | Multiple roles, workspace selector and switcher | Done | `user_roles` table, `/portal/workspaces`, user-menu switcher; workspace narrows UI and server checks, never widens (forged cookie tested). |
| 3 | No role → access denied; safe deep links; direct-URL blocking | Done | `/access-denied`, `safeNextPath` + authorisation before honouring `next`, HTTP 403 page. Unit + E2E. |
| 4 | Role-specific dashboards | Done | Executive (+ pending approvals & alerts), academic, administration, quality management, quality workspace, department (with department picker for faculty-wide roles), programme, faculty, staff, student — computed from RLS-scoped records; SIS-owned data (grades, course loads, student performance) shown as not integrated rather than estimated. |
| 4 | Navigation built from permissions | Done | Sidebar, search palette, dashboard links and notifications use the same rules as the server guard; other roles' personal dashboards are not listed. |
| 5 | User management | Done | Search/filter, invite (Supabase e-mail), activate/deactivate (Auth ban after the DB accepts), home department, multiple roles with department scope and expiry, primary role, revoke, password-recovery e-mail, last sign-in; privileged roles restricted; all changes audited by the database. DB + server-action unit tests + E2E (demo). |
| 6 | Auth & authorisation tests | Done / Partial | Server-side and database mechanisms tested (112 SQL assertions incl. deactivation lockout and role revocation mid-session; real guard and actions in unit tests; E2E). Live Supabase sign-in / reset / expiry tests are written but **skipped** until a project is provided. |
| 7 | Acceptance | Partial | Everything is functional in the built application; the only open item is executing the live Supabase suite. |

### Corrections made during V3.1

* Found and fixed a security hole through the new tests: a **deactivated user could still
  read and update rows they own** (ownership shortcuts in RLS policies did not check the
  account state). Fixed with a RESTRICTIVE `active_account_only` policy on every table.
* Public pages answered **HTTP 200 for unknown records** because of a streaming loading
  boundary added earlier in V3.1; removed, 404s restored (E2E).
* The Arabic university name now uses the official spelling جامعة الإبتكار, and sample
  announcements implying accreditation were removed from the demo data.

---

# Implementation status — V3 (previous delivery, unchanged unless noted)

## By requirement

| # | Requirement | Status | Notes / how verified |
|---|-------------|--------|----------------------|
| 2 | Audit + `V3_IMPLEMENTATION_PLAN.md` | Done | `docs/V3_IMPLEMENTATION_PLAN.md` |
| 3 | Design system & tokens | Done (superseded in V3.1) | Now the verified IU identity — see V3.1 above and `docs/BRAND.md`. |
| 3 | Application shell | Done | Public: utility bar, header with accessible dropdown nav, mobile drawer, footer. Portal: collapsible sidebar, topbar, breadcrumbs, search, notifications, user menu. |
| 3 | Interaction states | Partial | Loading skeletons (dashboard), empty states, confirm dialogs, toasts, pagination, search/filters exist. Legacy V2 screens keep their own patterns. |
| 4 | Bilingual AR/EN, RTL/LTR | Done | Cookie-persisted language, server-rendered `dir`, Intl dates/numbers, bilingual validation/auth messages. E2E: Arabic RTL + persistence, mobile overflow in both languages. **Fixed a V2 bug** that overwrote one language of long-text fields on save. Arabic translations of official text should be reviewed by the faculty. |
| 5 | Public website (all required pages) | Done | 20 routes, server-rendered; homepage with the 16 requested sections (labs/activities/research as cards; announcements/quick links/contact). Content limited to verified iu.edu.eg facts; missing items show "awaiting administrative approval". E2E: all routes 200, no console errors. |
| 5 | Authentic photography | Partial | Uses the campus photographs already in the project. No verified portrait of the Dean is published, so an initial is shown instead of a stock photo. |
| 6 | CMS for all content types | Done | Content Management hub: hero, pages, news, events, announcements, research highlights, departments, programmes, faculty profiles, gallery, contact/footer settings, navigation menus. |
| 6 | Workflow Draft → Under review → Approved → Published, preview, scheduling | Done | UI (`src/lib/workflow.ts`) + DB triggers; publish/unpublish dates; preview (live: `?preview=1` page with RLS; demo: in-app preview). DB tests + E2E (editor submits, dean approves & publishes). |
| 6 | Image/document uploads | Partial | Evidence files → private storage (live) with versions. CMS images: URL, bundled photo picker, or inline upload (demo). **Direct upload of CMS images to the `public-media` bucket is not wired yet** (bucket and policies exist and are tested). |
| 7 | Dean's executive dashboard | Done | All figures computed (live: RLS-scoped server action; demo: from sample data) with an explicit data-source label; academic, quality, strategy, research, operations; charts link to records. Removed V2's hard-coded statistics (incl. an "accredited programmes" claim). |
| 8 | QA: configurable frameworks → standards → criteria → indicators | Done (DB) / Partial (UI) | Tables + RLS done. The V2 Standards page is kept (in live mode it reads `accreditation_standards` with nested criteria/indicators). A dedicated framework/criterion/indicator editor UI is **not built yet**; frameworks must currently be created in SQL or the Supabase dashboard. |
| 8 | Evidence repository, workflow, history, filters | Done | New Evidence Review workspace: statuses as specified, comments, history timeline, file versions, filters by standard/criterion/department/responsible/status/year, separation of duties. DB + E2E verified. |
| 8 | Strategic KPIs (baseline, target, actual, frequency, progress) | Done | KPI workspace with measurements and trend chart; `kpi_progress` view. The `strategic_plans/objectives/initiatives` tables exist; the V2 Strategic Plan page still uses transitional storage and is not yet connected to them. |
| 8 | CAPA, committees, self-study/annual reports, internal audits, surveys, minutes | Partial | Tables, RLS and triggers done for all. UI: V2 Continuous Improvement, Committees and Surveys pages (module records in live mode). **No UI yet** for quality reports and internal audits. |
| 9 | Data architecture & layering | Done | UI / rules / server actions / data access / DB separated (`docs/ARCHITECTURE.md`). |
| 9 | Normalised schema, constraints, indexes, migrations | Done | 7 versioned migrations, documented in `docs/DATABASE_DESIGN.md`; idempotent re-apply tested. |
| 9 | Remove localStorage as database | Done (live) | Live mode stores nothing institutional in the browser; localStorage only in labelled demo mode. Legacy modules persist through `module_records` (JSONB with RLS) — **normalisation of those modules is pending** (journal, labs, forms/surveys builders, regulations engine, research, internships, partnerships, student life…). |
| 10 | Supabase Auth: login, logout, reset, sessions, protected routes | Done (code) | Extended in V3.1 (dedicated login page, role redirect, workspaces, route guard). **Not executed against Supabase.** |
| 10 | Remove demo credentials | Done | `DEMO_PASSWORDS` and `demo_credentials.txt` removed; random dev accounts via `npm run dev:users`. |
| 10 | Configurable roles, granular permissions, server + DB enforcement, per-operation RLS, department restrictions, storage policies, permission matrix doc | Done | `docs/SECURITY_AND_RBAC.md`; 80 DB assertions. Permission-matrix edits persist to the DB in live mode. |
| 11 | Centralised, immutable audit log + searchable report | Done | Triggers with old/new values, changed fields, IP/user agent; report with filters, field diff and CSV export. |
| 12 | Notifications | Partial | Table, triggers (evidence, tasks, tickets), deadline-reminder function, topbar bell (live). No notification centre page. |
| 12 | Tasks, meetings, documents, complaints/requests, advising, student performance | Partial | **Database layer complete and tested.** V3.1 shows tasks, meetings, documents, tickets, internal audits and quality reports on the role dashboards (read). **Dedicated editing UIs for tasks, meetings, documents and student records are not built yet.** |
| 13 | Performance & code quality | Partial | Server Components for the public site, dynamic data, `next/image` optimisation enabled, strict TS for new code, lint errors fixed. Legacy portals remain large client components (unchanged to avoid regressions). |
| 14 | Accessibility & responsive | Partial | Skip link, landmarks, labelled controls, aria-expanded menus, focus rings, reduced-motion, contrast-checked palette; mobile overflow tested in EN/AR. No formal WCAG audit / screen-reader test yet. |
| 15 | Testing strategy | Done | Five suites; see `docs/TESTING.md`. Live integration tests pending credentials. |
| 17 | Deliverables & docs | Done | README, `.env.example`, ARCHITECTURE, DATABASE_DESIGN, SECURITY_AND_RBAC, TESTING, DEPLOYMENT, this report. |

## Institutional content decisions (please review)

* The V2 seed presented unverified facts as real (department chairs and head-counts, a
  Cybersecurity department, eight programmes incl. MSc/PhD, an establishment year, other
  phone numbers, a Dean's message written in the Dean's voice). The public site now shows
  only what iu.edu.eg publishes: four departments (CS, AI, IS, Digital Information), one
  BSc programme (145 credit hours, English-taught, AI/cybersecurity/data-science
  specialisation courses), vision/mission/objectives, the Dean's name, title and
  biography, hotline 16856 and address.
* Pending official input: Dean's message, faculty identity statement, Faculty Council,
  laboratories, student activities, quality-assurance/accreditation status, faculty
  e-mail, LMS/SIS links, faculty directory, department descriptions.
* Sample (demo) data in the internal portals remains fictional and is labelled; sample
  e-mails use the reserved `@demo.invalid` domain. Sample news that implied accreditation
  is filtered from the public site.

## Recommended next phase (in priority order)

1. Run the live acceptance script with a Supabase project; fix anything it finds.
2. Wire CMS image uploads to `public-media`.
3. Build UIs for tasks, meetings (agenda, attendance, minutes, decisions → tasks),
   documents (versions, approvals) and a notification centre on the existing tables.
4. Framework/indicator editor, quality reports and internal audits screens.
5. Normalise the remaining `module_records` modules, starting with research and labs.
6. Split the largest V2 portal components (college 2.1 k lines, quality 1.4 k, forms 1 k).
7. WCAG 2.2 AA audit with assistive technology.


## V3.2 — unified role-adaptive website (11 Dec 2026)

Implemented and tested: one shell for every page and role; login returning to the original page;
role-adaptive sections and contextual management; 25 public pages; CMS proposals, self-service,
preview (EN/AR, desktop/mobile), media galleries, validated uploads, content completeness;
migration `20261211090000_unified_site.sql`; Teaching Assistant role; server-side demo store.
See [V3_2_DELIVERY.md](V3_2_DELIVERY.md) — including the remaining limitations (live Supabase not
executed end-to-end here; official content still pending and labelled).
