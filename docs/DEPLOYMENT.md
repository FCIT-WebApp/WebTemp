# Deployment

## 1. Requirements

* Node.js ≥ 22.6 (22 LTS), npm 10+.
* Optional for e2e: Chrome/Chromium.

## 2. Environment variables

Copy `.env.example` → `.env.local` (development) or set them in the hosting platform.

| Variable | Where | Required | Notes |
|----------|-------|----------|-------|
| `NEXT_PUBLIC_SITE_URL` | build + runtime | recommended | Public site URL. On Vercel, when missing, the deployment URL is used. |
| `DEMO_STORE_DIR` | runtime | no | Writable folder for `db.json` + `uploads/`. Default `data/` locally, or `/tmp/iu-fcit-demo-store` on Vercel. |

This app always uses the JSON database (`data/db.json`). No Supabase variables are used.

## 3. Database (JSON)

* Source of truth: [`data/db.json`](../data/db.json)
* Reset from TypeScript seeds: `npm run data:export`
* See [`data/README.md`](../data/README.md)

## 4. Local run

```bash
npm ci
npm run dev
```

Open http://localhost:3000 — sign in via persona picker on `/login`.

## 5. Vercel

Import the repository (Next.js preset). Optional: set `NEXT_PUBLIC_SITE_URL`.

* **Data** — always JSON. Seeded from committed `data/db.json` (file-traced into the serverless bundle). Writable state on Vercel lives under `/tmp` and is ephemeral; commit + redeploy for lasting content changes.
* **Auth** — demo personas via cookie (`iu_demo_session`); no password auth.
* **Runtime** — Node.js (`engines.node >= 22.6`).
* `output: "standalone"` is for Docker/self-hosting; Vercel ignores it.

### Docker / self-hosting

```bash
npm ci && npm run build
node .next/standalone/server.js
```

Copy `public/` and `.next/static/` next to the standalone server as usual.

## 6. Checks

```bash
npm run check          # typecheck + lint + unit tests
npm run test:e2e       # Playwright (after build)
```

The `supabase/` folder may remain as an archived SQL reference; it is not used at runtime.
