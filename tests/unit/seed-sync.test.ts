import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { buildInstitutionSeedSql, buildRbacSeedSql } from "@/lib/permissions/seed-sql";

/** The SQL seeds are generated from TypeScript; a stale file must fail CI. */
describe("generated database seeds", () => {
  it("supabase/seeds/01_rbac.sql matches the permission matrix", () => {
    expect(readFileSync("supabase/seeds/01_rbac.sql", "utf8")).toBe(buildRbacSeedSql());
  });
  it("supabase/seeds/02_institution.sql matches src/content/institution.ts", () => {
    expect(readFileSync("supabase/seeds/02_institution.sql", "utf8")).toBe(buildInstitutionSeedSql());
  });
});
