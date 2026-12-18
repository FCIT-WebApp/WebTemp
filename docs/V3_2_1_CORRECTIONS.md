# V3.2.1 — Implementation corrections & functional completion

This document reports the work done for the "IU FCIT V3.2 — Implementation Corrections & Functional Completion" request.
It builds on V3.2 (commit `8ea60cf`).

**Verification status**

| Area | Status |
|---|---|
| Local production build | Done. Demo, unconfigured and simulated Vercel-production builds all succeeded. |
| Vercel compatibility | Reviewed, and a production build was simulated locally with `VERCEL=1 VERCEL_ENV=production`. See §6. |
| Vercel deployment | **Not performed.** No deployment was made from this environment. |
| Live Supabase | **Not run.** Supabase Auth and Storage servers could not be started here. The SQL (tables, RLS, triggers, functions, storage policies) was executed and tested on local PostgreSQL 16 with Supabase auth/storage stubs (`supabase/tests`). |

## 1. Features, and how each was demonstrated

| # | Item | What was built | Demonstrated by |
|---|---|---|---|
| 1 | Home | <ul><li>The pending notice is removed and not replaced by another one.</li><li>The Dean block shows the name, position and research interests, and links to the Dean's Message page. No message is shown unless one is approved.</li><li>"Working with industry and academia" uses a display heading (`Section titleSize="lg"`: 2–2.85 rem, `leading-[1.12]`, `max-w-[20ch]`, `text-balance`) with an introduction.</li></ul> | e2e `Home: no pending notices…` (asserts the link target and a font size of at least 31 px). |
| 2 | Labels | <ul><li>`VerifiedBadge` and the public "Official content" / "Official source" labels are removed everywhere.</li><li>`SourceNote` now reads "View reference (host)" / "عرض المرجع".</li><li>Source metadata and the internal verification fields (CMS only) are kept.</li></ul> | e2e faculty-profile and Dean tests (no forbidden labels; `[data-reference]` present). |
| 3 | Dean's Message | <ul><li>No pending notice and no fabricated message.</li><li>"Leadership priorities" is renamed "Our Leadership Commitments" / "التزاماتنا القيادية" and is rendered only when it has approved content.</li><li>The portrait and biography layout is kept.</li></ul> | <ul><li>Unit test: the section renders nothing while pending, and renders with its new title once content exists.</li><li>e2e Dean test.</li></ul> |
| 4 | Faculty publications | <ul><li>Each entry shows title, authors, venue, year and DOI, with View Publication, Download PDF, DOI, publisher and Google Scholar links.</li><li>**Real** publications: the Dean's three papers, verified against the publishers. DOIs: 10.3390/e23101264, 10.3390/diagnostics12123034, 10.1007/s11042-022-12572-1.</li><li>**Illustrative** publications are labelled and have **no DOI or URL**. Three of them carry watermarked PDFs ("ILLUSTRATIVE — NOT A REAL PAPER").</li><li>CMS fields: title, slug, authors, venue, year, kind, abstract, DOI, URL, Scholar URL, PDF upload or PDF URL, related staff, department, project, status.</li></ul> | <ul><li>e2e: the PDF is downloaded and its `%PDF` signature checked; the verified DOI, publisher and Scholar links are checked; illustrative records have no DOI.</li><li>DB tests: DOI, Scholar host, PDF path and slug uniqueness constraints.</li></ul> |
| 5 | Research | <ul><li>Every project card has "View Details", leading to `/research/projects/[slug]`. The page shows description, area, department, lab, dates, funding, researchers, gallery, related publications and related projects.</li><li>`/research/publications/[slug]` shows the full bibliography, abstract, and links. An uploaded PDF and an external PDF link are labelled differently.</li><li>Links are validated on the server (`src/lib/content-validation.ts`) and in the database.</li></ul> | e2e `Research: every project card…` |
| 6 | Student activities | <ul><li>"View Details" opens `/student-activities/[slug]`, with a stable slug, body, date, category, department, place, image and video gallery, related activities, share links and a Back link.</li><li>CMS supports slug, media, workflow and preview.</li><li>The invented "award" item was replaced by a neutral illustrative activity.</li></ul> | e2e `Student activities…` (facts, video, Back link, 404 for an unknown slug). |
| 7 | Forms & Requests | <ul><li>**Localization:** the portal was rewritten. Every string is bilingual, including aria-labels and errors. Field labels, hints and options are bilingual. Inputs use `dir` per language. User content is displayed as typed (`dir="auto"`).</li><li>**Eligibility:** templates have audience roles, departments, student levels, programmes, named students, an optional academic year, an availability window and status (draft, published, archived).</li><li>Eligibility is enforced on the server (`formAvailable`), in the demo store and by RLS plus `form_request_guard`.</li><li>Students see only eligible forms and their own requests. Reviewers see the requests within their scope.</li><li>The requester, status, number and history are set by the server.</li><li>Attachments are private: uploaded per user, served only to the requester and to reviewers in scope.</li><li>The fake "demo picker" and the toast-only "PDF" button were removed. A real preview dialog replaces the latter.</li></ul> | <ul><li>e2e: a student sees exactly 4 eligible forms, submits with a PDF, and fetches the own attachment (200). Another user gets 404; the department head gets 200.</li><li>e2e: the Arabic submit and tracking pages are right-to-left and show none of the checked English labels.</li><li>e2e: a manager builds, targets and publishes a form, and it reaches only that audience.</li><li>Unit tests: 7 form cases.</li><li>DB tests: 30 form, request and attachment assertions.</li></ul> |
| 8 | Surveys | <ul><li>**My Surveys** shows assigned surveys only, with title, description, category, deadline, estimated time and status (Not started / In progress / Submitted / Closed / Opens soon).</li><li>Respondents can complete or continue a survey, save progress, submit with a confirmation step, and see a thank-you screen. The empty state is "No surveys are currently assigned to you."</li><li>Management pages (Survey Center, Sections, Builder & Distribution, Results & Analytics with monitoring and CSV export) are for authorised roles only. This is enforced by the route guard, the server actions and the database.</li><li>Data model: surveys have an audience and open/close dates. Responses are the respondent's own, with a single submission unless allowed. Results come from `survey_results()` without identities.</li></ul> | <ul><li>e2e: the student gets 403 on management pages; a response is saved, restored after reload, refused while a required answer is missing, submitted once, then locked.</li><li>Unit tests: 5 survey cases.</li><li>DB tests: 30 survey assertions.</li></ul> |
| 9 | Survey Builder | <ul><li>10 question types.</li><li>Questions can be added, edited (bilingual), deleted, duplicated and reordered.</li><li>Each question has a required flag, options editor, rating scale (min, max, bilingual end labels) and number range.</li><li>Student preview, Save draft, Publish, Close and Reopen.</li><li>Questions are stored as structured JSON and validated in TypeScript and SQL.</li></ul> | e2e `Survey builder…`: all 10 types, duplicate/reorder/delete, preview, draft restored exactly after reload, publish reaches students. |
| 10 | CMS new page | <ul><li>`/pages/[slug]` uses the shared shell in Arabic and English.</li><li>Visitors see published pages only. Unknown, draft, unpublished and archived pages return 404.</li><li>Editors can preview with `?preview=1`. System slugs redirect to their own routes.</li><li>The CMS has slug and Sections editors. The address column and Preview use `/pages/<slug>`.</li></ul> | e2e `CMS new page…`: draft gives 404 to the visitor; preview works; submit, approve and publish make the page return 200 in EN and AR inside the shell; unpublish returns 404. |
| 11 | Unified architecture | One shell, header and footer, RTL/LTR and role-adaptive pages are unchanged. Portal tabs are filtered with the same rule as the server route guard. | Full e2e suite (unified-roles, CMS, responsive). |
| 12 | Vercel | See §6. | Simulated Vercel production build. |

## 2. Migrations and seeds

* **New migration:** `supabase/migrations/20261211150000_v32_corrections.sql` (idempotent).
  * Publication columns, constraints and slugs.
  * `research_projects.description_*`.
  * The activity category constraint now uses the application's categories.
  * Storage policies for publication PDFs.
  * `audience_valid`, `audience_matches`, `current_academic_year`, `norm_dept`.
  * Tables `form_templates` and `form_requests`, with `form_available()`, `form_request_guard`, the `form_request_seq` sequence and the private bucket `request-attachments` with its policies.
  * Tables `surveys` and `survey_responses`, with `survey_questions_valid`, `survey_answers_valid`, `survey_response_guard`, `survey_results()` and `survey_monitoring()`.
* **Seed:** `supabase/seeds/01_rbac.sql` was regenerated from the permission matrix.

## 3. New routes

| Route | Purpose |
|---|---|
| `/research/projects/[slug]` | Research project details |
| `/research/publications/[slug]` | Publication details |
| `/student-activities/[slug]` | Student activity details |
| `/pages/[slug]` | Dynamic CMS page |
| `/api/files/pub/[id]` | Publication PDF (live: 120 s signed URL) |
| `/api/files/request/[id]/[field]` | Request attachment (permission-checked; live: signed URL) |
| `/portal/surveys/my`, `/portal/surveys/builder` | My Surveys; Builder & Distribution |

## 4. Role and permission changes (`src/lib/permissions/matrix.ts`)

* **New module `survey_responses`:**
  * `create` plus `view` (own) for every internal role that can receive surveys.
  * No role reads others' responses directly; aggregates go through `survey_results()`.
* **`surveys`, `survey_sections`, `form_templates`, `form_sections` are now management read access only:**
  * Removed from `ACADEMIC_READ` and from `student`.
  * Granted explicitly to `vice_dean`, `dept_head` and `program_coordinator`.
  * Students, staff and teaching assistants see only the forms and surveys whose audience includes them (eligibility rules).
* **`dept_head`:** `requests` approver scoped to the own department, plus `create`.
* **`requests:create` and own view** added for `program_coordinator`; `requests:create` added for `admin_staff`.
* **Portal rules:**
  * `forms` opens with `requests:create`.
  * `surveys` opens with `surveys:view` or `survey_responses:create`.
  * New pages `my` (respondents) and `builder` (`surveys:create` / `surveys:edit`).
  * `analytics` requires `surveys:view`.
* `docs/PERMISSION_MATRIX.md` was regenerated.

## 5. Environment variables

| Variable | Change |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Unchanged. Required for live mode. |
| `SUPABASE_SERVICE_ROLE_KEY` | Unchanged. Server-only (`src/lib/supabase/admin.ts`, `server-only`). |
| `NEXT_PUBLIC_SITE_URL` | Recommended. On Vercel, when it is unset, the deployment URL is used instead of localhost. |
| `ENABLE_DEMO_MODE` | `true` enables JSON demo (including Vercel Production). Inlined via next.config. |
| `DEMO_STORE_DIR` | Demo only. Defaults to `/tmp/iu-fcit-demo-store` on Vercel, which is temporary. |
| `NEXT_PUBLIC_DEPLOYMENT_ENV`, `NEXT_PUBLIC_DEPLOYMENT_URL` | Set automatically by `next.config.ts` from `VERCEL_ENV`, `VERCEL_URL` and `VERCEL_PROJECT_PRODUCTION_URL`. Do not set them by hand. |

## 6. Vercel findings

* **Runtime:** no Edge-only code. Route handlers, server actions and `src/proxy.ts` run on Node.js. `engines.node >= 22.6`.
* **Demo mode:** it used to be possible on a production deployment if the flag was set. It is now refused when `VERCEL_ENV=production`.
  * Simulated: the Vercel production build offered 0 demo personas, `/login` reported "not configured", and no demo store was created.
  * Production therefore runs in live mode, or in the safe *unconfigured* state when Supabase variables are missing.
* **Filesystem:** the demo JSON store wrote to the project folder, which is read-only on Vercel. It now uses `/tmp` on Vercel (preview demos only, temporary). Live mode never touches the local filesystem.
* **Uploads (found and fixed):** uploads went through server actions, which hit both Next's 1 MB server-action default and Vercel's 4.5 MB body limit (videos up to 50 MB, PDFs up to 25 MB).
  * Live mode now uploads straight to Supabase Storage through one-time signed upload URLs.
  * The server checks permission, type and size before issuing the URL, then reads the first bytes back and deletes the object if its signature is wrong.
  * Demo and self-hosting raise `serverActions.bodySizeLimit` to 52 MB.
* **Private files:** served only through short-lived signed URLs: `/api/files/doc`, `/api/files/pub` and `/api/files/request`.
* **Auth URLs:** password-reset and invitation e-mails use `NEXT_PUBLIC_SITE_URL`, or the Vercel URL when it is unset.
  * Simulated: `metadataBase` used `https://fcit.example.edu`.
  * Add `https://<domain>/auth/callback` to the Supabase redirect allow-list.
* **Images:** `next/image` is limited to local images and the Supabase public bucket host.
* **Migrations:** applied with the Supabase CLI, not by the Vercel build.
* **No `vercel.json`:** none of the above needs one.

## 7. Test results (executed in this environment)

| Check | Result |
|---|---|
| `npm ci` | Succeeded: 533 packages, 0 vulnerabilities. |
| `npm run typecheck` | 0 errors. |
| `npm run typecheck:strict` | 0 errors. |
| `npm run lint` | 0 errors, 108 warnings (same as the V3.2 baseline). |
| `npm test` (vitest) | 11 files, **132 tests passed** (V3.2: 112). |
| `npm run test:db` (PostgreSQL 16, migrations applied twice) | **244 assertions passed** (V3.2: 178; new file `30_corrections.test.sql`). |
| `npm run build`, demo mode | Succeeded. |
| `npm run build`, unconfigured | Succeeded. 24 of 24 checked pages return 200; `/pages/unknown` returns 404. |
| `npm run build`, simulated Vercel production | Succeeded. Demo refused; deployment URL used. |
| Playwright (demo build) | **39 passed, 10 skipped.** The skipped tests are the live-Supabase suite, which needs credentials. New file `v32-corrections.spec.ts` contributes 10 tests. |

## 8. Limitations

* **Live mode is untested end-to-end here.** Live Supabase (Auth, Storage, PostgREST) was not run, so the live server-action paths have not been executed against a real project:
  * direct uploads to Storage;
  * `form_requests` inserts;
  * the `survey_results` RPC;
  * the 10 skipped live e2e tests.

  The SQL behind them is tested on PostgreSQL. Run `docs/DEPLOYMENT.md` §4 once credentials exist.
* **Earlier forms and surveys are not migrated.** Templates and surveys stored in `module_records` by earlier versions are not copied into the new tables. Recreate them, or copy them with SQL.
* **Surveys:**
  * In demo mode the "Assigned people" monitoring figure is not computed. In live mode `survey_monitoring()` computes it.
  * Anonymity is enforced for managers (no identities in results or CSV, no audit rows with answers). The database still stores `respondent_id` to enforce single submission.
* **Request workflow** keeps the existing 5-stage linear flow. Per-form routing rules were not added.
* **Demo-store concurrency:** the demo store now re-reads its file when another server module wrote it. It is still a single-file demo store and is not suitable for concurrent multi-instance use.
* **Untranslated image text:** the illustrative partner logo images contain English text ("illustrative partner"). The Arabic page shows an Arabic note under the logos.

## 9. Screenshots (English and Arabic side by side) — `docs/screenshots/v3.2.1/`

* `v3.2.1-01-home.png`
* `v3.2.1-02-dean-message.png`
* `v3.2.1-03-research.png`
* `v3.2.1-04-project-details.png`
* `v3.2.1-05-publications.png`
* `v3.2.1-06-activities.png`
* `v3.2.1-07-activity-details.png`
* `v3.2.1-08-forms-student.png`
* `v3.2.1-09-forms-manager.png`
* `v3.2.1-10-surveys-student.png`
* `v3.2.1-11-surveys-management.png`
* `v3.2.1-12-cms-page.png`
* `v3.2.1-13-cms-editor.png` (English)
