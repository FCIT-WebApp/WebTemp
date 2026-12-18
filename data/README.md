# JSON database

This app always uses this folder as its database (no Supabase, no env flags).

| Path | Role |
|------|------|
| `db.json` | All portal/CMS collections, audit log metadata, and file index |
| `uploads/` | Binary files uploaded through the UI (gitignored except `.gitkeep`) |

## Local

```bash
npm run dev          # reads/writes data/db.json
npm run data:export  # reset db.json from TypeScript seeds
```

Or delete `db.json` and restart — it reseeds automatically.

## Vercel

No special env vars required for data mode. Optional: `NEXT_PUBLIC_SITE_URL`, `DEMO_STORE_DIR`.

The deployment ships `data/db.json` as the seed. Runtime writes go to `/tmp` and are ephemeral. For lasting content changes, edit and commit `data/db.json`, then redeploy.
