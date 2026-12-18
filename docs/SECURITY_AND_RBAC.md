# Security, authentication & RBAC

## 1. Authentication (live mode)

* **Supabase Auth**, e-mail + password, on the dedicated **`/login`** page
  (`src/app/login/page.tsx`, `src/components/auth/*`): official IU logo, the IU campus
  photograph, show/hide password, "remember me", forgot-password link, loading state,
  client-side and server-side validation, bilingual EN/AR with correct RTL.
* Accounts are created by **invitation** (Portal → Users & Roles → Invite user). Public
  self sign-up is disabled (`supabase/config.toml`). A new auth user gets a profile
  **without a role**, i.e. no permissions and an access-denied page, until an
  administrator assigns one.
* Sign-in, sign-out, password reset and workspace switching are server actions
  (`src/server/actions/auth.ts`) and route handlers (`src/app/auth/callback/route.ts`).
  Messages never reveal whether an e-mail exists; Supabase Auth rate-limits attempts.
* **Sessions** live in HTTP-only cookies managed by `@supabase/ssr`. `src/proxy.ts`
  refreshes them on every portal request (session refresh), redirects anonymous users to
  `/login?next=…`, and — when an auth cookie no longer validates (expired, revoked,
  password changed elsewhere, account banned) — clears it and shows "Your session has
  expired". Server code uses `auth.getUser()` (validated by Supabase on every request),
  never the unverified cookie.
* **Remember me**: unchecked (the default) turns the Supabase auth cookies into
  *session cookies* — closing the browser ends the session; checked keeps the library's
  persistent cookies (`src/lib/supabase/cookie-policy.ts`). Only cookie lifetime changes;
  **no credential is ever stored** in cookies, localStorage or code.
* After a password change, every other session of the user is signed out
  (`signOut({ scope: "others" })`).
* Sign-in, sign-out, workspace switches and password resets are written to the audit log
  (`log_event`).

**No passwords exist in the code base.** V2 shipped demo passwords inside the browser
bundle and in `demo_credentials.txt`; both were removed in V3. Demo mode (only when no
database is configured, off by default in production builds) is a labelled *role
preview* on `/login` with fictional personas and no passwords; the server validates the
persona and applies **the same route guard** as live mode, and demo personas are never
accepted by data server actions. Development accounts for a local Supabase are created by
`npm run dev:users` (random passwords printed once; refuses production).

## 2. Role-based redirect, workspaces and route protection (V3.1)

### Roles come from the database, never from the browser

`getAccount()` (`src/server/auth.ts`) reads, for the authenticated user, `my_account()`
(profile, active flag) and `my_role_permissions()` (each active role assignment with its
permissions). There is no role selector on the login form.

| Situation | Result |
|---|---|
| Not signed in | `/login?next=<requested URL>` |
| Account deactivated | refused at sign-in (a banned Auth account gets the same generic message as a wrong password); an existing session → `/access-denied?reason=inactive` |
| No role assigned | signed out → `/access-denied?reason=no_role` |
| One role | landing page of that role |
| Several roles | **workspace selector** `/portal/workspaces` |
| `next` given | honoured only if `safeNextPath()` accepts it (same-site `/portal/...` only) **and** one of the user's own workspaces may open it; otherwise ignored |

### Landing pages

| Role | Landing page |
|---|---|
| Dean | `/portal/dashboard/executive` — Executive dashboard |
| Vice Dean | `/portal/dashboard/academic` (may also open the executive dashboard) |
| Faculty Administrator | `/portal/dashboard/administration` |
| Quality Manager | `/portal/dashboard/quality` |
| Quality Committee Member | `/portal/dashboard/quality-workspace` |
| Department Head | `/portal/dashboard/department` |
| Program Coordinator | `/portal/dashboard/program` |
| Faculty Member (`staff`) | `/portal/dashboard/faculty` |
| Staff Member (`admin_staff`) | `/portal/dashboard/staff` |
| Student | `/portal/dashboard/student` |
| Content Editor | `/portal/college/cms` |
| System Administrator | `/portal/admin/users` |

### Multiple roles and workspaces

* Assignments live in **`public.user_roles`** (role, optional department scope, primary
  flag, optional expiry, granted by/at). `profiles.role_key` is only a derived mirror of
  the primary role and cannot be written directly.
* The database evaluates **every active assignment**: a user's permissions are the union
  of their roles, each scoped to its own department (a CS faculty member who heads the AI
  department sees AI records as a head and only their own CS records as a member).
* A **workspace** is one assignment. It decides which navigation and operations the UI
  offers, and the server checks route access and server actions against **that role only**
  — always a subset of what the database allows. The workspace cookie (`iu_ws`) is a mere
  preference: the server accepts it only if it names one of the user's own assignments,
  otherwise it uses the primary role. A forged cookie therefore grants nothing (tested).

### Route guard (direct URL access)

Every `/portal/<portal>/<page>` URL — typed, bookmarked or reached through in-app
navigation, which goes through the Next.js router — is a server request handled by
`src/app/portal/[[...slug]]/page.tsx`. It resolves identity → account state →
workspace → `authorizeRoute()` with the rules in **`src/lib/portal-access.ts`** (each page
declares the permissions it needs, e.g. the executive dashboard requires
`kpis:view@all`, `evidence:view@all`, `students:view@all`, `reports:view`). A page the
workspace may not open returns **HTTP 403** (`src/app/forbidden.tsx`); unknown pages
return 404. Navigation, dashboard links, the search palette and notifications are built
from the same rules, so users are not offered links that end in 403 — but hiding them is
never the protection: the server guard, server actions and RLS are.

### Deactivation and role changes during an active session

* Deactivating an account takes effect on the **next request**: every RLS-protected table
  has a RESTRICTIVE policy `active_account_only` (ANDed with all other policies), so even
  rows a user owns become unreadable with a still-valid JWT; the route guard sends the
  user to the access-denied page; and the Supabase Auth account is banned through the
  Admin API (only after the database accepted the change), which stops token refresh.
* Revoking or changing a role is effective on the next request as well: permissions are
  read from `user_roles` per request, never cached in the token.

## 3. Authorisation — three layers

| Layer | Where | Purpose |
|-------|-------|---------|
| UI | `canOpenPage()` / `canAct()` in `src/lib/rbac.ts` | Build navigation and hide actions the workspace cannot perform (convenience only). |
| Server | route guard (`src/app/portal/[[...slug]]/page.tsx`), `userCan()` in every server action | Reject before rendering or touching the database; zod validation of all input. |
| Database | RLS policies + triggers | The authority. Per-operation policies on every table, the `active_account_only` restrictive policy, workflow, role-assignment and integrity triggers. |

The service-role key is used in exactly two operations, both in
`src/server/actions/users.ts`, both after the caller's own database write or permission
check succeeded: sending an invitation, and banning / un-banning a deactivated account.
It never reaches the browser (`server-only` modules).

### Scopes

Each grant has a scope: **all**, **department** (record's `department_id` equals the
department of the role assignment, or the user's department for faculty-wide roles) or
**own** (record's owner/responsible column equals the user). `can_access(module, action,
department, owner)` evaluates it in SQL over all assignments; `checkPermission()`
implements the same rule for the server and UI.

### Guards enforced by the database

* **Role assignments** (`user_roles_guard`): nobody changes their own assignments;
  privileged roles (System Administrator, Dean, Vice Dean, Faculty Administrator,
  Quality Manager — `roles.is_privileged`) can only be granted or revoked by holders of
  `security.manage_permissions`; only a System Administrator grants the System
  Administrator role; other roles need `users.edit`. Every change is audited as
  `permission_change`.
* **Profiles** (`protect_profile_privileges`): `role_key` cannot be written directly;
  department / e-mail / activation changes need `users.edit`; nobody deactivates
  themselves; (de)activating a privileged role holder needs `security.manage_permissions`.
* The `super_admin` wildcard grant and system roles cannot be deleted or disabled.
* Content workflow: valid transitions only, with the required permission; approved
  content can be edited only by approvers, published content only by publishers;
  workflow stamps cannot be forged; published content cannot be hard-deleted.
* Evidence workflow: responsible person submits; reviewers review; **nobody approves
  evidence they are responsible for**; revision requests require a comment; every
  transition is recorded in `quality_evidence_events`.
* Tickets: submitters can only rate resolved tickets; resolutions require a note.
* Task assignees can only change status and progress.
* Audit log: no INSERT/UPDATE/DELETE policies; triggers block UPDATE, DELETE and TRUNCATE
  even for the table owner.

### Sensitive data

* `students`, `advising_sessions`, `academic_warnings`: never readable anonymously;
  students see only their own record (not advising notes); advisors see their advisees;
  department-scoped staff see their department. The student portal shows only the
  student's own requests and public announcements; grades and registration are reported
  as "not integrated" until the SIS integration exists.
* `profiles`: users read their own row; administrators read others
  (`admin_user_directory()` adds roles and last sign-in for `users.view` holders only).
  Colleague pickers use the minimal `people_directory` view.
* Storage: `private-documents` is not public. Read/write is decided per object from the
  owning record. `public-media` is world-readable; uploads require create/edit rights on
  the module named in the path.
* Anonymous users can read only published, in-window public content.

## 4. User management

Portal → **Users & Roles** (`src/components/portals/user-management.tsx`, server actions
in `src/server/actions/users.ts`): search and filter accounts, invite (Supabase e-mail
invitation — administrators never create or see passwords), activate / deactivate (with
confirmation), set the home department, assign several roles with department scope and
optional expiry, choose the primary role, revoke roles, send a password-recovery e-mail,
and see the last sign-in reported by Supabase Auth. The Dean may view accounts read-only;
the Faculty Administrator may manage non-privileged roles; privileged roles need the
System Administrator. All changes run with the administrator's own session and are
audited by the database.

## 5. Roles

Roles are data (`public.roles`) and can be extended. Defaults: System Administrator,
Dean, Vice Dean, Faculty Administrator, Quality Manager, Quality Committee Member,
Department Head, Program Coordinator, Faculty Member, Staff Member, Content Editor,
Student. Role names must reflect the faculty's actual organisational structure — review
them before launch.

## 6. Permission matrix (defaults)

Source: `src/lib/permissions/matrix.ts` → `supabase/seeds/01_rbac.sql`.
Legend: **V** view · **C** create · **E** edit · **D** delete · **A** approve · **P** publish ·
**X** export · **M** manage permissions · ᵈ department scope · ᵒ own records · · none.

| Module | super_admin | dean | vice_dean | faculty_admin | quality_manager | quality_member | dept_head | program_coordinator | staff | admin_staff | editor | student |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Website pages (`pages`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | VCED | · |
| Homepage hero (`hero_slides`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | VCED | · |
| News (`news`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | VCED | VCED | · |
| Events (`events`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | VCED | VCED | · |
| Announcements (`announcements`) | VCEDAPXM | VCEDAP | · | VCEDAP | VCE | · | · | · | · | VCED | VCED | · |
| Research highlights (`research_highlights`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | VCED | · |
| Gallery (`gallery`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | VCED | VCED | · |
| Videos (`videos`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | VCED | VCED | · |
| Testimonials (`testimonials`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | VCED | VCED | · |
| Student life (`student_life`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | VCED | · |
| Organisation charts (`org_charts`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | VCED | · |
| Partnerships (`partnerships`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | VCED | · |
| Partnership categories (`partnership_categories`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | VCED | · |
| News categories (`blog_categories`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | VCED | · |
| About sections (`about_sections`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | VCED | · |
| About videos (`about_videos`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | VCED | · |
| Social links (`social_links`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | VCED | · |
| Dean's message (`dean_message`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | VCED | · |
| Site settings (`site_settings`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | · | · |
| Navigation menus (`navigation`) | VCEDAPXM | VCEDAP | · | VCEDAP | · | · | · | · | · | · | · | · |
| Departments (`departments`) | VCEDAPXM | VCEDAP | V | VCE | V | V | V | V | V | · | V | V |
| Academic programmes (`programs`) | VCEDAPXM | VCEDAP | V | VCE | V | V | VCᵈEᵈ | VCᵈEᵈ | V | · | V | V |
| Faculty profiles (`staff_members`) | VCEDAPXM | VEAP | VCE | VCE | V | V | VCᵈEᵈ | V | VEᵒ | · | V | V |
| Accreditation standards (`standards`) | VCEDAPXM | VEAPX | VCE | · | VCEDAPX | V | V | V | · | · | · | · |
| Criteria (`criteria`) | VCEDAPXM | VEAPX | V | · | VCEDAPX | V | V | V | · | · | · | · |
| Evidence (`evidence`) | VCEDAPXM | VEAPX | VCE | · | VCEDAPX | VCEᵒ | VᵈCᵈEᵈAᵈ | VᵈCᵈEᵒ | VᵒEᵒ | · | · | · |
| Strategic plan (`strategic_goals`) | VCEDAPXM | VEAPX | VCE | · | VCEDAPX | V | V | · | · | · | · | · |
| KPIs (`kpis`) | VCEDAPXM | VEAPX | VCE | · | VCEDAPX | V | VᵈCᵈEᵈ | V | · | · | · | · |
| Committees (`committees`) | VCEDAPXM | VEAPX | VCE | · | VCEDAPX | V | V | · | · | · | · | · |
| Corrective & preventive actions (`improvement`) | VCEDAPXM | VEAPX | VCE | · | VCEDAPX | VEᵒ | VᵈCᵈEᵈ | · | · | · | · | · |
| SWOT analysis (`swot_items`) | VCEDAPXM | VEAPX | V | · | VCEDAPX | V | V | · | · | · | · | · |
| Quality reports (`quality_reports`) | VCEDAPXM | VEAPX | V | · | VCEDAPX | · | · | · | · | · | · | · |
| Internal audits (`internal_audits`) | VCEDAPXM | VEAPX | · | · | VCEDAPX | · | · | · | · | · | · | · |
| Surveys (`surveys`) | VCEDAPXM | VEAPX | VCE | · | VCEDAPX | V | V | V | V | · | · | V |
| Survey sections (`survey_sections`) | VCEDAPXM | VEAPX | V | · | VCEDAPX | · | V | V | V | · | · | V |
| Course catalogue (`courses`) | VCEDAPXM | VEAP | VCE | · | · | · | VCᵈEᵈ | VCᵈEᵈ | V | · | · | V |
| Regulation documents (`regulation_docs`) | VCEDAPXM | VEAP | VCE | · | · | · | VCᵈEᵈ | V | V | · | · | V |
| Study plans (`study_plans`) | VCEDAPXM | VEAP | VCE | · | · | · | VCᵈEᵈ | VCᵈEᵈ | V | · | · | V |
| Cohorts (`cohorts`) | VCEDAPXM | VEAP | V | · | · | · | V | V | V | · | · | · |
| Cohort assignments (`cohort_students`) | VCEDAPXM | VEAP | · | · | · | · | · | · | · | · | · | · |
| Academic rules (`rules`) | VCEDAPXM | VEAP | VCE | · | · | · | V | V | V | · | · | V |
| Journal issues (`issues`) | VCEDAPXM | VEAP | V | · | · | · | V | V | V | · | · | · |
| Journal articles (`articles`) | VCEDAPXM | VEAP | V | · | · | · | V | V | VC | · | · | · |
| Research projects (`research_projects`) | VCEDAPXM | VEAP | V | · | · | · | VCᵈEᵈDᵈAᵈPᵈ | V | VC | · | · | · |
| Publications (`publications`) | VCEDAPXM | VEAP | V | · | · | · | V | V | V | · | · | · |
| Form templates (`form_templates`) | VCEDAPXM | VEAP | V | · | VCEDAP | · | VCE | V | V | V | · | V |
| Form sections (`form_sections`) | VCEDAPXM | VEAP | V | · | VCEDAP | · | V | V | V | V | · | V |
| Form requests (`requests`) | VCEDAPXM | VEAP | VEAP | · | VEAP | · | · | · | VᵒC | V | · | VᵒC |
| Student service requests (`service_requests`) | VCEDAPXM | VEAP | VEAP | · | · | · | · | · | · | VEAP | · | VᵒC |
| Internships (`internships`) | VCEDAPXM | VEAP | VEAP | · | · | · | VᵈEᵈAᵈPᵈ | · | · | VCE | · | · |
| Student records (`students`) | VCEDAPXM | V | VE | · | · | · | VᵈEᵈ | Vᵈ | Vᵒ | V | · | Vᵒ |
| Academic advising (`advising`) | VCEDAPXM | V | VCED | · | · | · | VᵈEᵈ | VᵒEᵒ | VᵒEᵒ | · | · | · |
| Student activities (`activities`) | VCEDAPXM | VEAP | VCED | · | · | · | · | · | · | VCED | · | · |
| Complaints & requests (`tickets`) | VCEDAPXM | VEA | VE | VE | · | · | VᵈCᵈEᵈ | · | · | VE | · | · |
| Laboratories (`labs`) | VCEDAPXM | VEAP | · | VCED | · | · | · | · | · | VCE | · | · |
| Equipment (`equipment`) | VCEDAPXM | VEAP | · | VCED | · | · | · | · | · | V | · | · |
| Maintenance (`maintenance`) | VCEDAPXM | VEAP | · | VCED | · | · | · | · | · | VCED | · | · |
| Tasks (`tasks`) | VCEDAPXM | VCEDAP | VCE | VCED | VCED | Vᵒ | VᵈCᵈEᵈDᵈ | VᵒCᵒ | Vᵒ | · | · | · |
| Meetings (`meetings`) | VCEDAPXM | VCEDAP | VCE | VCED | VCED | V | VᵈCᵈEᵈDᵈ | · | V | · | · | · |
| Documents (`documents`) | VCEDAPXM | VCEDAP | V | VCEDAP | VCE | V | VᵈCᵈEᵈ | · | V | · | · | · |
| Notifications (`notifications`) | VCEDAPXM | C | · | C | · | · | · | · | · | · | · | · |
| Executive reports (`reports`) | VCEDAPXM | VX | VX | VX | VX | · | V | · | · | V | · | · |
| Users (`users`) | VCEDAPXM | V | · | VE | · | · | · | · | · | V | · | · |
| Roles & permissions (`security`) | VCEDAPXM | V | · | · | · | · | · | · | · | · | · | · |
| Audit log (`audit`) | VCEDAPXM | V | · | V | · | · | · | · | · | · | · | · |
| Platform settings (`settings`) | VCEDAPXM | · | · | VE | · | · | · | · | · | · | · | · |

## 7. Verified by tests

* `supabase/tests/10_security.test.sql` (**111 assertions** on PostgreSQL 16): anonymous
  access, scheduling, CMS workflow, forged stamps, audit immutability, department scoping,
  evidence workflow and separation of duties, privilege escalation, student-record
  isolation, tickets, storage, module records, KPI views — and for V3.1: multi-role
  union, assignment-level department scope, expired assignments, privileged-grant rules,
  no self-assignment, primary role, `admin_user_directory` access, deactivation lockout
  (including rows the user owns) and role revocation during an active session.
* `tests/unit/server-guard.test.ts`: the real route guard (redirects by role, 403 on
  direct URLs, forged workspace and persona cookies, multi-role narrowing) and the real
  user-administration server actions (refusals before any database or Auth Admin call).
* `tests/unit/portal-access.test.ts`: landing map, route rules, safe `next`, workspaces,
  account state, remember-me cookie policy.
* `tests/e2e/auth-rbac.spec.ts` (built app): login page, redirects, workspace selector,
  403 pages, forged cookies, sign-out, user management.
* `tests/e2e/auth-live.spec.ts`: real Supabase Auth flows — opt-in (see
  `docs/TESTING.md`).

## 8. Operational checklist

* Keep `SUPABASE_SERVICE_ROLE_KEY` only in server environment variables.
* Disable e-mail sign-ups in Supabase Auth; enable leaked-password protection and MFA for
  administrators (Supabase dashboard → Authentication).
* Review `role_permissions` with the Dean's office before launch; record decisions.
* Never run `npm run dev:users` against production (the script refuses by default).
* Paste the branded templates in `supabase/templates/` into Supabase → Authentication →
  Email Templates (hosted projects), and set the Site URL so the logo URL resolves.
* Keep at least two System Administrators; the database prevents self-demotion and
  self-deactivation, so a single administrator cannot lock themselves out but also
  cannot be replaced without another.


## V3.2 additions

* Roles: Teaching Assistant added; generated matrix in [PERMISSION_MATRIX.md](PERMISSION_MATRIX.md).
* Login no longer redirects to role dashboards or a selector; `safeNextPath()` accepts any same-site
  page path except `/login`, `/auth`, `/api`, `/_next` and rejects dot/encoded-slash segments.
* Workflow guard v3.2: owner column, self-service columns, proposed revisions, department column;
  department pages scoped by `departments.id`; faculty profiles owned via `profile_id`.
* Confidential evidence; contact form via security-definer RPC with rate limit.
* Contextual actions (`allowedActions`) are presentation only — every write is re-checked by the
  server action / demo store and by RLS.
