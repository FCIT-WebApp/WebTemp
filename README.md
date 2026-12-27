# IU FCIT Digital Platform — V3.2

**Faculty of Computers and Information Technology · Innovation University (iu.edu.eg)**

**One unified, role-adaptive website** (العربية / English): every visitor and every role uses
the same pages, header, navigation and footer; signed-in users additionally see the sections,
contextual "Manage" actions and workspace tools their database permissions allow — with a
content-management system and approval workflow, quality assurance and accreditation, user and
role administration and the internal tools of V2/V3 — on Next.js 16 and Supabase (PostgreSQL,
Auth, Storage), in the official visual identity of Innovation University.

> **V3.2 delivery report (architecture, navigation, permission matrix, pages, CMS, security,
> migrations, screenshots, executed test results, limitations, run instructions):**
> [`docs/V3_2_DELIVERY.md`](docs/V3_2_DELIVERY.md)

> **Status:** see [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md).
> Everything runs and is tested in demonstration mode and on PostgreSQL; the live
> Supabase integration (including sign-in) is implemented but has not yet been run
> against a real project — see `docs/TESTING.md`.

## What is new in V3.2

| Area | Highlights |
|------|------------|
| One shell | Social media bar above the navigation, Academic mega-menu, account menu (profile, roles switch, notifications, settings, logout), "My workspace" tools — identical for everyone; tool pages and login render inside the same website. |
| Login | Returns to the page you came from (or the homepage) — never an automatic role dashboard; roles are switched from the account menu. |
| Role-adaptive pages | "For you" sections and contextual Manage actions decided on the server per record (department / owner); in-place editing in a side panel. |
| Content | 25 fully designed pages (homepage with 15 sections, faculty identity, Dean, leadership, academic hub, programmes, 4 departments, faculty directory & profiles, labs, study plans, regulations download, research, partnerships, news, events, activities, QA, contact), plus the units & centres directory (`/units-and-centres`, grouped, one page per unit); illustrative examples clearly labelled; no postgraduate study. |
| CMS | Proposed revisions for published content, self-service profiles, preview of the real page in EN/AR and desktop/mobile, media galleries, validated PDF uploads, Content Completeness dashboard, social links editor. |
| Data & security | Migration `20261211090000_unified_site.sql` (labs, research, publications, partnerships, documents, activities, social links, contact messages, confidential evidence), Teaching Assistant role, server-side demo store with the same rules. |

## What is inside

| Area | Highlights |
|------|------------|
| Public website | Server-rendered pages for the Faculty, departments, programme, faculty members, research, labs, news, events, student activities, quality assurance and contact; Arabic RTL and English LTR; verified content only, with placeholders marked "awaiting administrative approval". |
| Content management | Hero, pages, news, events, announcements, research highlights, departments, programmes, faculty profiles, gallery, contact/footer settings and navigation menus — **Draft → Under review → Approved → Published**, scheduling, preview. |
| Quality & accreditation | Configurable frameworks → standards → criteria → indicators (database), evidence review workflow with history and separation of duties, strategic KPIs with measurements, corrective actions, committees. |
| Brand (V3.1) | Official IU purple #654b99 (dominant), orange #f14d20 and navy #031f42, verified on iu.edu.eg; official logos only; branded login, loaders, print header, charts and auth e-mails — see [`docs/BRAND.md`](docs/BRAND.md). |
| Sign-in & roles (V3.1) | Dedicated `/login` (Supabase Auth, show/hide password, remember me, reset, AR/EN). After sign-in the **server** reads the user's roles; V3.2 returns the user to the original page; several roles per person, switched from the account menu; every `/portal` URL is authorised on the server (403 otherwise); deactivation and role changes apply on the next request. |
| Dashboards | Executive (Dean, with pending approvals & alerts), academic affairs, administration, quality management, quality workspace, department, programme, faculty workspace, staff and student — all computed from records the viewer may read. |
| User management (V3.1) | Invite, search, activate/deactivate, multiple roles with department scope and expiry, primary role, password-recovery e-mail, last sign-in; privileged roles restricted; audited. |
| Security | Supabase Auth, configurable roles, scoped permissions (all / department / own) enforced by the route guard, server actions **and** per-operation RLS over all of a user's roles; immutable audit log with field-level changes. |
| Legacy portals | All V2 portals (forms, surveys, regulations, journal, research, student services, labs, reports, administration) keep working on the new data layer. |

## Quick start

```bash
npm ci
npm run dev            # http://localhost:3000 — demonstration mode (no database needed)
```

Without Supabase, development runs in **demo mode**: `/login` shows the real sign-in
form (which reports that authentication is not configured) and a labelled *role preview*
with fictional personas (no passwords, including a two-role persona); the server applies
the same redirects and route guard as live mode, and sample data stays in your browser.
Production builds without Supabase do not offer the preview.

### With Supabase (live mode)

```bash
cp .env.example .env.local      # fill in the Supabase URL + keys
supabase start                  # or: supabase db push to a cloud project
npm run dev:users               # local only: one dev account per role (random passwords, printed once)
npm run dev
```

Full instructions: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run check` | Type check (all + strict new code), lint, unit tests |
| `npm test` | Unit tests (Vitest) |
| `npm run test:db` | Migrations + 112 RLS/workflow/audit/multi-role assertions on a throw-away PostgreSQL |
| `npm run test:e2e` | Playwright end-to-end tests (build first); `E2E_LIVE=1` adds the live Supabase Auth suite |
| `npm run db:generate-seed` | Regenerate SQL seeds from the permission matrix and institutional content |
| `npm run dev:users` | Create development accounts on a **local** Supabase |

## Project structure

```
src/
├── app/
│   ├── (site)/            public website (Server Components)
│   ├── portal/[[...slug]] server route guard + portal entry; portal/workspaces selector
│   ├── login/, auth/      branded sign-in, password reset, callback
│   ├── access-denied/, forbidden.tsx   no role / deactivated / HTTP 403
│   └── layout.tsx         fonts, <html lang/dir> from the language cookie
├── components/
│   ├── site/              public-website components
│   ├── auth/              sign-in / reset forms
│   ├── platform/          portal shell, CRUD manager (with workflow), shared widgets
│   ├── portals/           portal screens (V2 + V3: CMS hub, QA workspaces, dashboards, users, audit)
│   └── ui/                shadcn/ui primitives
├── content/institution.ts verified institutional content (→ SQL seed)
├── lib/
│   ├── permissions/       permission matrix (single source of truth) + seed generator
│   ├── portal-access.ts   role landing pages, route rules, workspaces, safe redirects
│   ├── workflow.ts        content & evidence workflow rules (mirror DB triggers)
│   ├── collections.ts     portal data API — live (server actions) or demo adapter
│   ├── supabase/          browser, server and admin clients
│   ├── i18n-core.ts       bilingual helpers usable on the server
│   └── config.ts          data mode (live / demo / unconfigured)
├── server/
│   ├── actions/           server actions (records, auth, quality, dashboard, security…)
│   ├── content/           public content repository
│   └── data/              collection ↔ table mapping
└── proxy.ts               session refresh + route protection
supabase/
├── migrations/            versioned schema, RLS, triggers, storage
├── seeds/                 generated reference data
└── tests/                 database test runner + assertions
tests/                     unit (Vitest) and e2e (Playwright)
docs/                      plan, architecture, database, security, testing, deployment, status
```

## Documentation

* **[V3.2 delivery report](docs/V3_2_DELIVERY.md)** · [V3.2 plan](docs/V3_2_PLAN.md) · [Permission matrix](docs/PERMISSION_MATRIX.md)
* [V3 implementation plan](docs/V3_IMPLEMENTATION_PLAN.md)
* [Architecture](docs/ARCHITECTURE.md)
* [Database design](docs/DATABASE_DESIGN.md)
* [Security & RBAC (roles, workspaces, route guard, permission matrix)](docs/SECURITY_AND_RBAC.md)
* [Brand identity (verified IU colours, fonts, logo rules)](docs/BRAND.md)
* [Testing](docs/TESTING.md)
* [Deployment](docs/DEPLOYMENT.md)
* [Implementation status](docs/IMPLEMENTATION_STATUS.md)
* [Development patterns](docs/PATTERNS.md)

## Content policy

The public website publishes only information verified on iu.edu.eg (each verified page
cites its source). Anything else appears as an editable placeholder marked as awaiting
administrative approval until the Faculty supplies and approves the official text.
No accreditation status is claimed.
