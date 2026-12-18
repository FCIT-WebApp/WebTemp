#!/usr/bin/env bash
# ============================================================================
# Database test runner
#  1. creates a throw-away PostgreSQL cluster (no Docker needed),
#  2. applies supabase/tests/bootstrap.sql (Supabase auth/storage stubs),
#  3. applies every migration in supabase/migrations in order,
#  4. applies the seeds in supabase/seeds,
#  5. runs supabase/tests/*.test.sql (RLS, workflow, audit assertions).
# Exit code 0 = all assertions passed.
#
# Requirements: PostgreSQL 15+ server binaries (initdb, pg_ctl, postgres, psql).
#   Ubuntu/Debian: sudo apt-get install postgresql
#   Override the location with PG_BIN=/path/to/bin
# When run as root, the cluster is started as the "postgres" system user.
# ============================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
PG_BIN="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
[ -x "$PG_BIN/initdb" ] || PG_BIN="$(dirname "$(command -v initdb || echo /usr/bin/initdb)")"
PORT="${PGTEST_PORT:-55432}"
WORK="$(mktemp -d /tmp/fcit-pgtest.XXXXXX)"
chmod 755 "$WORK"

as_pg() {
  if [ "$(id -u)" = "0" ]; then runuser -u postgres -- "$@"; else "$@"; fi
}
if [ "$(id -u)" = "0" ]; then chown postgres "$WORK"; fi

cleanup() {
  as_pg "$PG_BIN/pg_ctl" -D "$WORK/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$WORK"
}
trap cleanup EXIT

echo "• initdb ($PG_BIN)"
as_pg "$PG_BIN/initdb" -D "$WORK/data" -U postgres --auth=trust -E UTF8 --locale=C.UTF-8 >/dev/null
as_pg "$PG_BIN/pg_ctl" -D "$WORK/data" -o "-p $PORT -k $WORK -c listen_addresses=''" -l "$WORK/log" -w start >/dev/null

export PGOPTIONS="-c client_min_messages=warning"
PSQL=(psql -X -q -v ON_ERROR_STOP=1 -h "$WORK" -p "$PORT" -U postgres -d postgres)

echo "• bootstrap (Supabase stubs)"
"${PSQL[@]}" -f "$ROOT/supabase/tests/bootstrap.sql"

for f in "$ROOT"/supabase/migrations/*.sql; do
  echo "• migration $(basename "$f")"
  "${PSQL[@]}" -f "$f"
done

for f in "$ROOT"/supabase/seeds/*.sql; do
  echo "• seed $(basename "$f")"
  "${PSQL[@]}" -f "$f"
done

# Re-applying migrations and seeds must be safe (idempotent).
echo "• idempotency: re-applying migrations and seeds"
for f in "$ROOT"/supabase/migrations/*.sql "$ROOT"/supabase/seeds/*.sql; do
  "${PSQL[@]}" -f "$f" >/dev/null
done

status=0
for f in "$ROOT"/supabase/tests/*.test.sql; do
  echo "• tests $(basename "$f")"
  if ! "${PSQL[@]}" -f "$f"; then status=1; fi
done

if [ "$status" = "0" ]; then echo "ALL DATABASE TESTS PASSED"; else echo "DATABASE TESTS FAILED"; fi
exit "$status"
