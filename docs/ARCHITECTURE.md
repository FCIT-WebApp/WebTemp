# Architecture — IU FCIT Digital Platform V3.1

## 1. Overview

```
Browser ──► Next.js 16 (App Router, Node runtime)
            ├─ src/proxy.ts              session refresh, expired-session handling, /portal sign-in redirect
            ├─ (site) routes             Server Components — public website, SEO, RTL on first paint
            ├─ /login                    branded sign-in (Supabase Auth); demo role preview in demo mode
            ├─ /portal/[[...slug]]       SERVER ROUTE GUARD → role landing, 403/404, then the portal
            │                             client app for /portal/<portal>/<page>
            ├─ /portal/workspaces        workspace selector for multi-role accounts
            ├─ /access-denied, 403 page  no role / deactivated / not permitted
            ├─ /auth/*                   password reset and invitation callback
            └─ server actions            src/server/actions/* — every read/write runs with the
                                         user's JWT → PostgreSQL RLS + triggers + audit
                                          │
                                          ▼
                                 Supabase: PostgreSQL 15 · Auth · Storage
                                 (supabase/migrations — RLS on every table)
```

### Data modes (`src/lib/config.ts`)

| Mode | When | Behaviour |
|------|------|-----------|
| `live` | `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` set | Real auth, PostgreSQL, RLS, storage, audit. Nothing institutional is stored in the browser. |
| `demo` | No Supabase **and** demo enabled (default in `next dev`, or `ENABLE_DEMO_MODE=true`) | Role preview without passwords; sample data in this browser only; banners on every screen say so. |
| `unconfigured` | Neither | Public website shows verified institutional content only; `/portal` explains what is missing. Nothing is simulated. |

## 2. Layers

| Layer | Location | Notes |
|-------|----------|-------|
| UI — public website | `src/app/(site)/**`, `src/components/site/**` | Server Components; presentational pieces are hook-free and reusable. |
| UI — portals | `src/components/portals/**`, `src/components/platform/**` | Client components (V2 portals preserved), new shell with sidebar + breadcrumbs. |
| Business rules | `src/lib/permissions/matrix.ts`, `src/lib/workflow.ts`, `src/lib/dashboard-metrics.ts` | Pure, isomorphic, unit-tested. Mirror the database rules (parity tests). |
| Server actions / API | `src/server/actions/*.ts` | Validate input (zod) → check permission → query with the user's session. |
| Data access | `src/server/data/collection-map.ts`, `src/server/content/repository.ts` | Collection ↔ table mapping; public-content repository. |
| Auth | `src/server/auth.ts`, `src/lib/supabase/*`, `src/proxy.ts` | `getUser()` (JWT validated by Supabase), profile + effective permissions per request. |
| Database | `supabase/migrations/*.sql` | Tables, constraints, RLS, workflow triggers, audit triggers, storage policies. |

### The portal data contract

Every V2 portal reads and writes through `useCollection(key)` (`src/lib/collections.ts`).
That contract is unchanged; behind it:

* **live** – `listRecords/createRecord/updateRecord/archiveRecord/deleteRecord` server
  actions. The collection key maps either to a normalised table (`COLLECTION_SPECS`,
  bilingual fields → `*_en/*_ar`, unknown fields → `attributes` jsonb) or to the
  transitional `module_records` table. Mutations are optimistic and rolled back with an
  error toast if the server/RLS rejects them.
* **demo** – a zustand store persisted to `localStorage` (sample data only).

### Public content

`src/server/content/repository.ts` reads published content with the **anonymous**
Supabase client (RLS returns published, in-window rows only). `?preview=1` uses the
signed-in user's session so editors can preview drafts. Without a database it serves
`src/content/institution.ts` (verified facts + editable placeholders).

## 3. Internationalisation

* `src/lib/i18n-core.ts` — `L()`, `loc()`, `Intl`-based `fmtDate/fmtDateTime/fmtNum`
  (Arabic uses Latin digits, `Africa/Cairo` time zone), status labels. Usable on the server.
* `src/lib/i18n.ts` — client hook `useLang()`.
* Language is stored in the `iu_lang` cookie; the root layout renders `<html lang dir>`
  from it (no RTL flash). Arabic uses IBM Plex Sans Arabic with a taller line-height;
  English uses Inter + Source Serif 4 for display headings. Fonts are self-hosted
  (`@fontsource`), so builds do not depend on Google Fonts.
* Layouts use logical properties (`ms-`, `ps-`, `start-`, `rtl:` variants).

## 4. Design system and brand

Tokens live in `src/app/globals.css` and follow the **official Innovation University
identity verified on iu.edu.eg** (details and sources in `docs/BRAND.md`):

* IU purple `#654b99` is the dominant primary colour (`--brand`, `--primary`), with
  derived shades for hover, text and dark surfaces; IU orange `#f14d20` and a darker
  accessible shade `--cta` for calls to action; IU navy `#031f42` for the footer.
* Fonts: Outfit / Playfair Display (open substitutes for the licensed Gordita / Butler)
  and the official Arabic typeface Tajawal, self-hosted.
* Chart palette led by IU purple and orange, validated for colour-vision deficiency.
* V2 token names (`primary`, `secondary`, `gold`, `success`…) are kept, so every legacy
  screen inherits the identity.

## 4a. Routing, identity and workspaces (V3.1)

* `src/lib/portal-access.ts` (pure, shared by server, client and tests) holds the role →
  landing map, the per-page route rules (permissions with minimum scope), workspace
  resolution, safe `next` handling and legacy hash-link mapping.
* `src/server/auth.ts` resolves the identity per request: `getAccount()` (live:
  Supabase `getUser()` + `my_account()` + `my_role_permissions()`; demo: persona cookie),
  `getPortalIdentity()` (+ the active workspace, validated against the account's own
  assignments) and `getSessionUser()` (live only — used by data server actions).
* The portal client never routes by itself: `useUI.navigate()` calls the Next.js router,
  so every page change is a server request through the route guard. The identity and
  route are installed into the client stores in a layout effect (client only), so nothing
  can leak between requests on the server.
* Role dashboards: `src/components/portals/dashboard-portal.tsx` (executive) and
  `role-dashboards.tsx` (academic, administration, quality, quality workspace,
  department, programme, faculty, staff, student), built from the same RLS-scoped
  collections as the rest of the portal; data owned by systems that are not integrated
  (SIS grades, course loads) is shown as not available, never estimated.

## 5. Key decisions

1. **Keep the V2 portals, replace what is underneath.** Rewriting 25 k lines of UI was
   not justified; the data layer, auth, permissions and shell were replaced instead.
2. **Database is the authority.** UI permission checks only decide what to show. Server
   actions re-check; RLS and triggers enforce (workflow transitions, separation of duties,
   immutable audit).
3. **Single source of truth for permissions.** `matrix.ts` → generated SQL seed → test
   fails if they drift.
4. **No invented institutional data on the public site.** Verified facts cite
   `iu.edu.eg`; everything else is an explicit placeholder awaiting approval.


## V3.2 update — one website

The separate portal shell was removed. `src/app/(site)/layout.tsx` wraps all pages, including
`/login`, `/account` and the tool pages `/portal/...` (rendered with `WorkspaceFrame`). Pages resolve
the viewer on the server (`src/server/viewer.ts`) and add authorised sections and contextual actions
(`src/server/manage.ts`, `src/components/site/contextual.tsx`). Demo mode uses a server-side store
(`src/server/demo/*`) with the same actions and rules as live mode. Full description:
[V3_2_DELIVERY.md](V3_2_DELIVERY.md).
