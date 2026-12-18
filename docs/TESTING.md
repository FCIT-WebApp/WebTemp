# Testing

| Suite | Command | What it covers | Runs against |
|-------|---------|----------------|--------------|
| Types | `npm run typecheck` | Whole project (`strict`) | — |
| Strict types | `npm run typecheck:strict` | New V3 code with `noImplicitAny` (server, lib core, site, auth, scripts, tests) | — |
| Lint | `npm run lint` | Next.js + TypeScript + React hooks rules; 0 errors required | — |
| Unit | `npm test` | Permission matrix & scopes, generated-seed freshness, workflow rules **parity with the SQL triggers**, collection ↔ table mapping, i18n formatting, institutional-content integrity, dashboard metrics; **V3.1:** role landing map, route rules, safe `next`, workspaces, account state, remember-me cookie policy (`portal-access.test.ts`); **the real server route guard and user-administration server actions** with only cookies / redirect / Supabase replaced (`server-guard.test.ts`) | Vitest (Node) |
| Database | `npm run test:db` | Applies all migrations + seeds to a throw-away PostgreSQL cluster (twice — idempotency), then **112** RLS / workflow / audit / storage / multi-role / deactivation assertions | PostgreSQL 15+ with Supabase `auth`/`storage` stubs (`supabase/tests/bootstrap.sql`) |
| End-to-end | `npm run test:e2e` | Public site (all pages, Arabic RTL, 404s, navigation, search); **V3.1 `auth-rbac.spec.ts`:** branded `/login` (logo, campus photo, validation, show/hide password, remember me, AR/RTL, no fake sign-in, nothing stored), server-side redirects for Dean / QM / Head / Vice Dean / Student, role-specific dashboards, deep links honoured only when authorised, off-site `next` ignored, multi-role workspace selector and switching, 403 on direct URLs, forged workspace and identity cookies, permission-aware navigation, sign-out, access-denied page, user management (scoped role assign/revoke, deactivation, own account read-only, privileged roles restricted, read-only Dean); CMS workflow across roles; evidence review; dashboard drill-down; audit; mobile overflow of public, login and portal pages in EN and AR | Playwright on a production build in demo mode |
| Live auth (opt-in) | `E2E_LIVE=1 … npm run test:e2e` | `auth-live.spec.ts`: real Supabase Auth — successful login & httpOnly session cookies, invalid credentials, QM / Head redirects, multi-role selection, logout, expired session, password-reset request, account without role, deactivated account, role revoked during an active session | Playwright against a build with Supabase configured and dedicated test accounts (`npm run dev:users` on a local stack) |

## Running

```bash
npm ci
npm run check                     # typecheck + strict + lint + unit
npm run test:db                   # needs PostgreSQL server binaries (apt install postgresql)
ENABLE_DEMO_MODE=true npm run build
CHROME_PATH=/usr/bin/google-chrome npm run test:e2e   # or: npx playwright install chromium
```

`supabase/tests/run.sh` finds the newest `/usr/lib/postgresql/*/bin` (override with
`PG_BIN`), starts a private cluster on a socket in `/tmp`, and removes it afterwards. When
run as root it uses the `postgres` system user.

## Results of the V3.1 delivery run (10 December 2026)

| Check | Result |
|-------|--------|
| `npm run typecheck` | 0 errors |
| `npm run typecheck:strict` | 0 errors |
| `npm run lint` | 0 errors, 86 warnings (legacy V2 portal code: unused variables, `set-state-in-effect`) |
| `npm test` | **91 / 91** passed (9 files) |
| `npm run test:db` | **112 / 112** assertions passed on PostgreSQL 16.15; migrations and seeds re-applied cleanly |
| `npm run build` | succeeded in demo mode and in unconfigured production mode (`/login` shows the form and the "not configured" notice without any role preview; `/portal` explains the missing configuration) |
| `npm run test:e2e` | **40 passed**, 10 skipped — the skipped tests are the opt-in live Supabase suite |

Mutation check: removing the 403 branch from the route guard makes three
`server-guard.test.ts` tests fail, i.e. the tests exercise the real guard.

## What is NOT covered (requires a Supabase project)

* **Live Supabase Auth flows were not executed.** No Supabase project credentials were
  available, and starting a local Supabase stack needs the GoTrue / PostgREST binaries,
  whose download from GitHub was refused by this build environment's network policy (it
  was not worked around). Covered instead: the SQL those flows rely on (on PostgreSQL),
  the server code paths with the framework/Supabase boundary replaced (unit), and the
  same route guard in demo mode (e2e). Run `tests/e2e/auth-live.spec.ts` and the
  acceptance script in `docs/DEPLOYMENT.md` §4 once a project exists.
* Storage uploads against a real bucket, e-mail delivery of the branded templates.
* Visual regression and screen-reader audits (manual checks were done with screenshots in
  both languages and at mobile width).

## Adding tests

* Business rules → `tests/unit/*.test.ts`.
* New tables/policies → add assertions to `supabase/tests/10_security.test.sql`
  (each block in its own `begin … rollback`, use `tests.act_as('<email>')`).
* User journeys → `tests/e2e/*.spec.ts`; prefer role/label selectors.


## V3.2 test suites (executed 11 Dec 2026)

| Suite | File | Result |
|---|---|---|
| DB — unified site, Part 14 cases | `supabase/tests/20_unified_site.test.sql` | 66 assertions passed (178 total with V3.1) |
| Server — Part 14 cases on the demo store | `tests/unit/v32-authorization.test.ts` | 15 passed (112 unit tests total) |
| E2E — public site | `tests/e2e/public-site.spec.ts` | 11 passed |
| E2E — seven role scenarios + navigation parity + proposals | `tests/e2e/unified-roles.spec.ts` | 9 passed |
| E2E — CMS, uploads, social links, account, per-role overview | `tests/e2e/cms.spec.ts` | 6 passed |
| E2E — mobile | `tests/e2e/responsive.spec.ts` | 3 passed |
| E2E — live Supabase (opt-in) | `tests/e2e/auth-live.spec.ts` | 10 skipped (needs `E2E_LIVE=1` + test accounts) |

The V3.1 demo e2e suites (`auth-rbac`, `portal`, `public-site`, `responsive`) were replaced: they
asserted the separate dark portal shell, role-dashboard redirects and the workspace selector, which
V3.2 removes by design. Details: [V3_2_DELIVERY.md §10](V3_2_DELIVERY.md#10-actual-test-results-executed).
