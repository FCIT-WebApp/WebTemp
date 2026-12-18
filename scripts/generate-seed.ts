/**
 * Generates supabase/seeds/01_rbac.sql (permission matrix) and
 * supabase/seeds/02_institution.sql (verified institutional content).
 * Run: npm run db:generate-seed   (Node >= 22.6, native TypeScript stripping)
 * The unit test `tests/unit/rbac-seed.test.ts` fails when the file is stale.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { buildInstitutionSeedSql, buildRbacSeedSql } from "../src/lib/permissions/seed-sql.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
for (const [file, sql] of [
  ["supabase/seeds/01_rbac.sql", buildRbacSeedSql()],
  ["supabase/seeds/02_institution.sql", buildInstitutionSeedSql()],
] as const) {
  writeFileSync(resolve(root, file), sql);
  console.log(`wrote ${file}`);
}
