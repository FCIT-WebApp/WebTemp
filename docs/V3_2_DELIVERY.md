# IU FCIT V3.2 — Unified role-adaptive website: delivery report

This document answers the 12 final deliverables of the V3.2 master prompt. Everything listed as
"tested" was executed in this repository on 11 December 2026. The results are in section 10.

---

## 1. Architecture changes

| Before (V3.1) | V3.2 |
|---|---|
| Public website at `(site)`, plus a separate dark "portal" app with its own sidebar, top bar and footer at `/portal` | **One shell.** `src/app/(site)/layout.tsx` wraps every page: public pages, `/login`, `/account`, `/access-denied`, the 403 page and the tool pages at `/portal/...` |
| Login sent users to role dashboards or a forced workspace selector | Login returns the user to the page they came from (`?next=`), or to `/`. Roles are switched from the account menu. The page stays the same. |
| Demo CMS edits were stored in browser localStorage, and public pages read static content | The demo data store runs on the server (`src/server/demo/store.ts`). It uses the same server actions, permission matrix and workflow rules as live mode. Public pages read published records from it, so edit → preview → publish → public works in demo mode too. |
| The portal contained copies of public pages (website preview, staff directory) | The copies were removed. Old addresses redirect to the real pages. Management happens **in place** from the public pages (contextual side panel) or in the CMS. |
| Public pages rendered the same output for every visitor | **Viewer-aware rendering.** `src/server/viewer.ts` resolves the viewer (roles from `user_roles` and permissions from `role_permissions`) on the server. Pages add "For you" sections and `ManageBar` actions only when `allowedActions()` / `viewerCan()` allow them for that record's department or owner. |

**Key modules**

- `src/server/viewer.ts`: `getViewer()`, `viewerCan(viewer, module, action, record)`, `clientViewer()`.
- `src/server/manage.ts`: `allowedActions()` decides on the server which contextual actions a viewer may see.
- `src/server/content/site.ts` and `page-context.ts`: published content in all three data modes. Preview of drafts is limited to viewers who may edit them.
- `src/components/site/contextual.tsx`: Manage buttons and the side panel. The CMS editor is loaded lazily (`contextual-editor.tsx`), so visitors never download it.
- `src/components/site/session-bridge.tsx`: hands the server-resolved identity to client tools.
- `src/components/platform/workspace-frame.tsx`: light page header for tool pages inside the shell (breadcrumb from Home, sibling tools).

**Data modes** (unchanged contract)

| Mode | When | Behaviour |
|---|---|---|
| `live` | Supabase env set | Supabase Auth, RLS, Storage |
| `demo` | `ENABLE_DEMO_MODE=true` | Server demo store, fictional personas without passwords |
| `unconfigured` | Production build without either | Verified content only. No illustrative data, no accounts. |

## 2. Unified shell implementation

`src/components/site/site-chrome.tsx` renders the same header and footer for every viewer.

1. **Demo banner** (demo mode only).
2. **Social media / utility bar** (navy, above the navigation). It contains:
   - social icons from the CMS collection `social_links`;
   - the Innovation University link and hotline;
   - the language switch;
   - for visitors, the **Login** button, which carries `?next=` back to the current page;
   - for signed-in users, **notifications** and the **account menu**.
3. **Identity row**:
   - the official IU logo at its native aspect ratio and the faculty name;
   - "Explore programmes";
   - "Contact" for visitors;
   - **"My workspace"** for signed-in users: the tools of the active role, built with the same `canOpen()` rule as the server route guard.
4. **Main navigation** (IU purple, sticky). It has 11 items, the Academic mega-menu and the News & Events dropdown, plus a mobile drawer.
5. **Account menu** (`account-menu.tsx`):
   - name, email and a demo badge;
   - Profile (`/account`), Notifications and Account settings;
   - **My roles**: switch the active role, staying on the same page;
   - My overview and Logout.

   Logout returns to the public page the user was on.
6. **Footer** (navy): social links, Explore, Quick links and Contact.
7. **403 / 404**:
   - 403 renders inside the site layout.
   - Unknown URLs render `src/app/not-found.tsx` with the same shell.
8. **Tool pages** (`/portal/...`) render inside the same shell through `WorkspaceFrame`. The dark sidebar shell was deleted.

## 3. Navigation structure

```
Home  /
Faculty Identity  /faculty-identity
Dean's Message  /dean-message
Faculty Council & Leadership  /leadership
Academic  /academic   ← mega-menu, icons + descriptions
   Programmes            /academic/programmes
   Departments           /academic/departments
   Faculty Members       /academic/faculty
   Laboratories          /academic/laboratories
   Study Plans           /academic/study-plans
   Academic Regulations  /academic/regulations   (download)
Research  /research
Units & Centres  /units-and-centres   ← dropdown: the four unit groups (?group=…) · Quality Assurance /quality-assurance
Partnerships  /partnerships
News & Events  /news   ← dropdown: News /news · Events /events
Student Activities  /student-activities
Contact  /contact
```

- The menu is defined in `src/content/institution.ts` (`NAVIGATION`) and seeded to `cms_navigation_items`, so it is editable in the CMS.
- **Postgraduate study was removed.** `/study/postgraduate` and `/study/undergraduate` redirect to `/academic/programmes`.
- Every old address redirects with HTTP 308 (`next.config.ts`):
  - `/about*` → `/faculty-identity`
  - `/about/dean` → `/dean-message`
  - `/about/leadership` → `/leadership`
  - `/programs*` → `/academic/programmes`
  - `/departments*` → `/academic/departments`
  - `/faculty` → `/academic/faculty`
  - `/laboratories` → `/academic/laboratories`
  - `/regulations` → `/academic/regulations`
  - `/units-and-centers*`, `/units` → `/units-and-centres`
- **Units & Centres** (added 27 Dec 2026): groups and types are defined in `src/lib/units.ts`; units are edited in the CMS (collection `units`). News, events and documents appear on a unit's page through their `unitId` field. The Quality Assurance and Accreditation Unit has official content from its regulations (`src/content/quality-unit.ts`: committees, organisational chart, board, accreditation status, guide link); the other seeded units are illustrative until the faculty provides its official list. The bar holds 11 items at most, so screens narrower than 1280px use the drawer.
- Old portal copies (`/portal/staff/*`, `/portal/college/home`…) redirect to the real pages.

## 4. Role–permission matrix

See **[PERMISSION_MATRIX.md](PERMISSION_MATRIX.md)**. It is generated from the code (`scripts/generate-permission-matrix.ts`) and covers all 13 roles and 24 modules, with scopes.

V3.2 changes to the matrix:

- **Teaching Assistant** role (`teaching_assistant`): own profile, own requests, own evidence and tasks, academic read.
- New modules:
  - `academic_documents`
  - `student_activities`
  - `contact_messages`
- Department head (own department only):
  - `departments` edit;
  - edit of labs, documents, news, events, activities and publications;
  - add faculty profiles.
- Faculty member: create and edit own publications and research projects.
- Faculty administrator: `contact_messages` view and edit.

No duplicate roles were invented. Roles come from the database (`user_roles`). A multi-role user acts with **one active role at a time**: the workspace is only a preference, it is validated against the user's own assignments, and it never combines permissions.

## 5. Page list

| Page | Route | Role-adaptive additions |
|---|---|---|
| Homepage (15 sections) | `/` | "For you" panel: student programme, my profile, my department, approvals, evidence assigned, tasks, executive overview, tools. Manage: edit hero, add announcement, add news, edit programme. |
| Faculty identity | `/faculty-identity` | Edit page |
| Dean's message | `/dean-message` | Edit page. **No text written for the Dean, no photo.** |
| Council & leadership | `/leadership` | Edit page, manage council members |
| Academic overview | `/academic` | Your academic tools |
| Programmes, programme detail | `/academic/programmes`, `/[slug]` | Student: your programme. Edit programme, upload study plan. |
| Departments, 4 department pages | `/academic/departments`, `/[slug]` | Your department. Head: edit page (proposal), manage profiles, add lab, add news, upload document, student-record count in scope. |
| Faculty directory (search and filters), profiles | `/academic/faculty`, `/[slug]` | "Edit my profile" (self-service). Head or admin: edit. |
| Laboratories, laboratory detail (gallery) | `/academic/laboratories`, `/[slug]` | Lab operations links. Edit lab. |
| Study plans | `/academic/study-plans` | Student: plan for your specialisation. Upload or manage. |
| Academic regulations (download) | `/academic/regulations` | Upload new version, rules tools |
| Research showcase | `/research` | Your research. Add project or publication. |
| Partnerships, partner detail | `/partnerships`, `/[slug]` | Add, edit, categories |
| News, article (gallery, tags, related, share) | `/news`, `/news/[slug]` | Add, edit, manage |
| Events, event (agenda, speakers, gallery) | `/events`, `/events/[slug]` | Add, edit |
| Student activities | `/student-activities` | Add activity |
| Quality assurance (public) | `/quality-assurance` | Quality roles: own counts and links. **Confidential records are never rendered.** |
| Contact (secure form + on-demand map) | `/contact` | Inbox link for authorised staff |
| Login | `/login` | Returns to `next` |
| Account (profile & roles, notifications, settings) | `/account`, `/account/notifications`, `/account/settings` | Signed-in only |
| Tools (inside the shell) | `/portal/<tool>/<page>` | Server route guard (403) |

**Content labelling**

- Verified facts carry an "Official content" label. These are the names, programme facts, Dean's bio, vision, mission, objectives, hotline, address and social links, all taken from iu.edu.eg.
- Demonstration content carries an **"Illustrative example"** label and an explanatory note.
- Items that wait for official text carry an **"Awaiting administrative approval"** label.

## 6. CMS features

- **CRUD** for every website collection:
  - pages, hero, announcements;
  - news, events, news categories, activities;
  - departments, programmes, faculty profiles, laboratories;
  - academic documents, research projects, publications;
  - partnerships and partnership categories;
  - social links, settings, navigation;
  - contact messages.

  It runs in two places:
  - in the CMS (`/portal/college/cms`);
  - **in place**, from the public page (side panel), with the record pre-opened and the list restricted to its context, for example one department.
- **Workflow**: Draft → Under review → Approved → Published, with scheduling and unpublishing. Every step is audited.
- **Proposed revisions**: editors without the publish permission propose changes to published content. Approvers see "Changes awaiting approval", review a field-by-field diff, and apply and publish or discard. The public page is unchanged until then. This is enforced by the DB trigger.
- **Self-service** edits of a member's own published profile (limited fields).
- **Preview before publishing**: the real page in an iframe, with drafts visible only to authorised editors.
  - Toggles: **English / العربية** (`preview_lang`) and **desktop / mobile (390 px)**.
  - "Open in a new tab".
- **Media**:
  - ordered galleries of images and videos (upload or URL, YouTube embed link);
  - bilingual captions and alt text, with alt text required for images by a DB check;
  - thumbnails for videos;
  - reordering.
- **Documents**: PDF upload or replace, with academic year, version, description, file name and size, publish and download. Uploads are checked on the server for type, size (≤25 MB) and **content signature**.
- **Content Completeness dashboard** (`/portal/college/completeness`) shows:
  - published items, drafts and pending approvals;
  - missing images, translations and documents;
  - broken internal links;
  - illustrative items still to replace;
  - a per-collection table and an "items needing attention" list.

  All counts are scoped to what the viewer may manage.
- **Social links editor**: it drives the utility bar and footer, and enforces https URLs.

## 7. Authentication and security implementation

- **Login** (`/login`, inside the shell):
  - official logo and faculty identity;
  - email and password with show/hide;
  - forgot password, validation, loading and errors, AR/EN;
  - Supabase Auth with a generic error message (no account enumeration);
  - "remember me" via session-only cookies.
- **No role selection at login, and no credentials in the frontend.** Demo personas exist only when demo mode is on, have no passwords, and are validated on the server.
- **Redirect safety.** `safeNextPath()` accepts only same-site page paths and refuses:
  - absolute and protocol-relative URLs;
  - backslashes, control characters, and dot or encoded-slash segments in the path;
  - `/login`, `/auth`, `/api` and `/_next`.

  The destination page re-checks permissions.
- **Server checks everywhere:**
  - the route guard for tool pages (403);
  - server actions (`records.ts` and `users.ts` re-check permission and scope);
  - the demo store (same rules);
  - PostgreSQL RLS and triggers in live mode.

  Hidden buttons are only a convenience.
- **The proxy now runs on every page.** It refreshes and validates the Supabase session, and protects `/portal` and `/account`.
- **New database protection** (migration `20261211090000_unified_site.sql`):
  - department-scoped policies for `departments`, using `id`;
  - `faculty_profiles` ownership by `profile_id`, with a guard against moving department or re-linking accounts;
  - generalised workflow guard (owner column, self-service columns, pending revisions, department column);
  - confidential evidence;
  - contact form only through a security-definer RPC with validation and a rate limit;
  - storage policies for published documents.
- **Demo store parity** with the same guards:
  - account guard: no self-change, privileged roles, super_admin;
  - confidential evidence;
  - self-service and proposals;
  - drafts on create;
  - slugs.

## 8. Database migrations

`supabase/migrations/20261211090000_unified_site.sql` is new, idempotent and re-applied twice by the test runner.

- **New tables**, all with foreign keys, check constraints, indexes, the audit trigger and RLS:
  - `laboratories`, `research_projects`, `publications`;
  - `partnership_categories`, `cms_partnerships`;
  - `academic_documents`, with a "file required before publishing" check and a 25 MB limit;
  - `student_activities`;
  - `cms_social_links`, which requires an https URL when visible;
  - `contact_messages`.
- **Extended tables:**
  - `departments`: vision, mission, research areas, contact email;
  - `faculty_profiles`: slug, qualifications, publications, courses, links, council role, office;
  - `cms_news` and `cms_events`: `media` (validated by `media_is_valid()`), related event, agenda, speakers;
  - `quality_evidence.is_confidential`.
- **Functions:**
  - `is_json_array`, `is_safe_link`, `media_is_valid`;
  - `faculty_profile_guard`;
  - `submit_contact_message()`;
  - `content_workflow_guard()` (v3.2 arguments) and `can_see_evidence()`.
- **Storage:** bucket `public-documents` (PDF only), readable only for published documents.
- **Seeds** (generated): Teaching Assistant role, new modules and grants, the Dean's profile slug, social links and partnership categories.

## 9. Screenshots

These are in `docs/screenshots/v3.2/`, captured from the production build in demo mode.

| File | Shows |
|---|---|
| `v3.2-home-by-role.png` | Same homepage: visitor, student, CS department head, dean |
| `v3.2-department-by-role.png` | CS page: visitor, student, CS head (Manage bar). AI page seen by the CS head (no actions). |
| `v3.2-profile-qa-by-role.png` | Faculty profile: visitor vs the member herself ("Edit my profile"). QA page: visitor vs quality member. |
| `v3.2-cms-and-account.png` | In-page editing (proposal note), CMS preview (Arabic, mobile), completeness dashboard, multi-role account menu, workspace menu, login |
| `v3.2-mobile.png` | Mobile homepage and menu drawer |
| `v3.2-arabic-megamenu.png` | Arabic RTL page (department head) and the Academic mega-menu |
| `v3.2-homepage-full.png` | Full homepage, visitor |

## 10. Actual test results (executed)

| Check | Command | Result |
|---|---|---|
| TypeScript | `npm run typecheck` | **0 errors** |
| TypeScript strict | `npm run typecheck:strict` | **0 errors** |
| ESLint | `npm run lint` | **0 errors**, 108 warnings |
| Unit / server tests | `npm test` | **112 passed** (10 files) |
| Database tests (PostgreSQL 16, real RLS and triggers, migrations applied twice) | `npm run test:db` | **178 assertions passed**: 112 from V3.1 and 66 new in `20_unified_site.test.sql` |
| Production build, demo mode | `ENABLE_DEMO_MODE=true npm run build` | **Succeeded** |
| Production build, unconfigured | `npm run build` (no env) | **Succeeded**. 22/22 public pages return 200 with no illustrative content. |
| End-to-end, Playwright, Chrome | `npm run test:e2e` | **29 passed**, 10 skipped (opt-in live Supabase suite, `E2E_LIVE=1`) |

**Part 14 security cases**

Each case is tested at three levels: in the database (RLS), on the server (demo store and actions), and in the browser (end-to-end).

| Case | DB (`20_unified_site.test.sql`) | Server (`v32-authorization.test.ts`) | E2E |
|---|---|---|---|
| Visitor cannot access student records | ✓ | ✓ | Scenario 1 |
| Student cannot edit another student's data | ✓ | ✓ | Scenario 2 |
| Faculty member cannot manage an unauthorised department | ✓ | ✓ | Scenario 3 |
| Department head cannot manage another department | ✓ | ✓ | Scenario 4 |
| Quality member cannot access unassigned confidential evidence | ✓ | ✓ | Scenario 5 |
| Administrator can only do what is permitted | ✓ | ✓ | per-role overview test |

**Seven scenarios** (`tests/e2e/unified-roles.spec.ts`, real permission checks):

| # | Scenario |
|---|---|
| 1 | Visitor |
| 2 | Student (returns to the original page) |
| 3 | Faculty member (edits own profile in place) |
| 4 | Department head (department-only, draft labs, preview) |
| 5 | Quality member versus quality manager (confidential evidence) |
| 6 | Multi-role switch (same page, tools change, no combined permissions) |
| 7 | CMS: the editor drafts in place and submits. The dean sees the approval, previews the real page in EN/AR/mobile, then approves and publishes. The visitor sees the item, and the audit log contains it. |

Two additional end-to-end tests:

- Every role sees the identical navigation.
- A department head's proposal is applied by the dean.

**Performance**

These were measured on the local production build, demo mode, Chrome, with no throttling. They are not field data. JavaScript on public pages is **221 KB gzip** (703 KB raw). It was 915 KB raw before the CMS editor was split out of the visitors' bundle.

| Page | TTFB ms | DCL ms | LCP ms |
|---|---|---|---|
| `/` | 30 | 327 | 280 |
| `/academic/departments/computer-science` | 29 | 260 | 244 |
| `/academic/faculty` | 32 | 151 | 196 |
| `/news` | 26 | 231 | 324 |
| `/news/[slug]` | 23 | 157 | 180 |
| `/events` | 25 | 208 | 184 |
| `/research` | 24 | 85 | 200 |
| `/contact` | 18 | 125 | 160 |
| `/academic/regulations` | 27 | 148 | 192 |

Other performance measures:

- Images use `next/image` (AVIF/WebP, lazy).
- The map loads from OpenStreetMap only on request.
- Pages are dynamic because the language and viewer come from cookies.

## 11. Remaining limitations

- **Live Supabase was not executed end to end here.** The Supabase Auth/PostgREST server binaries could not be downloaded in this environment.
  - The schema, RLS, triggers and RPCs are tested on a real PostgreSQL 16 with Supabase auth/storage stubs.
  - The live server code paths for the new collections (`collection-map.ts` mappings, storage upload, signed-URL download) are implemented but **untested against a running Supabase project**.
  - The live end-to-end suite exists and is skipped until `E2E_LIVE=1` is set with test accounts.
- **Official content is still missing:**
  - Dean's message and leadership priorities, vice deans;
  - official department texts and heads;
  - faculty members, laboratories, research, news, events, activities and partnerships (all illustrative);
  - faculty email;
  - official photographs.

  The site labels each of these, and the Content Completeness dashboard counts the illustrative items still to replace (81 in the seed).
- Proposed revisions hold **one pending proposal per record** (a later proposal replaces the earlier one). There is no revision history or merge.
- The contact form stores messages but **sends no e-mail notification**.
- Notifications in demo mode are derived from the demo store. Live mode reads the `notifications` table, which is filled by existing triggers.
- Completeness link checks cover **internal links only**. External URLs are not fetched.
- Accessibility follows WCAG 2.2 AA practices: one h1, labelled controls, alt text enforced in the DB, focus states, RTL, contrast-checked CTA colour, skip link, ARIA on menus. **No full automated (axe) or manual screen-reader audit was run.**
- The demo store is a single-process JSON file intended for demonstration, not production.
- Tool pages behind "My workspace" (quality, regulations engine, journal, surveys, services, reports, admin) are the V3.1 implementations, now rendered inside the unified shell.
- 108 ESLint warnings remain (0 errors).

## 12. Run instructions

```bash
npm install

# Demonstration mode (fictional personas, server demo store in .demo-store/)
ENABLE_DEMO_MODE=true npm run build
ENABLE_DEMO_MODE=true npm start          # http://localhost:3000
#   /login → "Role preview" → pick a persona; you return to the page you came from.
#   Reset demo data: delete .demo-store/ and restart (or Admin → Settings → reset, super_admin).

# Live mode (Supabase)
cp .env.example .env.local    # NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY (server only)
supabase db push              # applies supabase/migrations (incl. 20261211090000_unified_site.sql)
psql "$DATABASE_URL" -f supabase/seeds/01_rbac.sql -f supabase/seeds/02_institution.sql
npm run build && npm start

# Checks
npm run typecheck && npm run typecheck:strict && npm run lint && npm test
npm run test:db                                   # needs PostgreSQL 15+ binaries
ENABLE_DEMO_MODE=true npm run build && CHROME_PATH=/usr/bin/google-chrome npm run test:e2e
```
