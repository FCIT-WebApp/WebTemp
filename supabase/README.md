# Supabase

| Path | Purpose |
|------|---------|
| `migrations/` | Versioned schema: tables, constraints, RLS, workflow/audit triggers, storage policies. Apply in order (`supabase db push`). |
| `seeds/` | **Generated** reference data (`npm run db:generate-seed`): roles/permissions and verified institutional content. Safe to re-run; never overwrites edits. |
| `tests/` | `run.sh` builds a throw-away PostgreSQL with Supabase stubs, applies everything twice and runs `*.test.sql`. |
| `config.toml` | Supabase CLI settings (sign-ups disabled, seed paths). |
| `legacy_v2_schema.sql` | Superseded V2 single-file schema, kept for reference only. Do not apply. |

Details: `docs/DATABASE_DESIGN.md`, `docs/SECURITY_AND_RBAC.md`, `docs/DEPLOYMENT.md`.
