import { describe, expect, it } from "vitest";
import { DEFAULT_PERMISSION_INDEX as IDX, ROLES, MODULES, ROLE_GRANTS, checkPermission, expandGrants } from "@/lib/permissions/matrix";

const can = (role: string, module: string, action: Parameters<typeof checkPermission>[3], ctx?: Parameters<typeof checkPermission>[4]) =>
  checkPermission(IDX, role, module, action, ctx);

describe("permission matrix", () => {
  it("every grant references a known role and module", () => {
    const roles = new Set<string>(ROLES.map((r) => r.key));
    const modules = new Set(["*", ...MODULES.map((m) => m.key)]);
    for (const g of expandGrants()) {
      expect(roles.has(g.role), g.role).toBe(true);
      expect(modules.has(g.module), `${g.role}:${g.module}`).toBe(true);
    }
    expect(Object.keys(ROLE_GRANTS).sort()).toEqual([...roles].sort());
  });

  it("super admin has everything through the wildcard", () => {
    expect(can("super_admin", "audit", "view")).toBe(true);
    expect(can("super_admin", "security", "manage_permissions")).toBe(true);
  });

  it("no role but super_admin can manage permissions", () => {
    for (const r of ROLES.filter((x) => x.key !== "super_admin")) {
      expect(can(r.key, "security", "manage_permissions"), r.key).toBe(false);
    }
  });

  it("content editors draft but cannot approve or publish", () => {
    expect(can("editor", "news", "create")).toBe(true);
    expect(can("editor", "news", "approve")).toBe(false);
    expect(can("editor", "news", "publish")).toBe(false);
    expect(can("dean", "news", "publish")).toBe(true);
  });

  it("unknown or missing roles have no permissions", () => {
    expect(can("", "news", "view")).toBe(false);
    expect(checkPermission(IDX, null, "news", "view")).toBe(false);
    expect(can("nonexistent", "news", "view")).toBe(false);
  });

  it("department scope only matches the user's own department", () => {
    const ctx = (dept: string) => ({ userId: "u1", userDepartmentId: "dept-cs", recordDepartmentId: dept, recordOwnerId: null });
    expect(can("dept_head", "evidence", "approve", ctx("dept-cs"))).toBe(true);
    expect(can("dept_head", "evidence", "approve", ctx("dept-ai"))).toBe(false);
  });

  it("own scope only matches records owned by the user", () => {
    const own = { userId: "u1", userDepartmentId: null, recordDepartmentId: null, recordOwnerId: "u1" };
    const other = { ...own, recordOwnerId: "u2" };
    expect(can("quality_member", "evidence", "edit", own)).toBe(true);
    expect(can("quality_member", "evidence", "edit", other)).toBe(false);
  });

  it("students can never read other students' records or approve anything", () => {
    expect(can("student", "students", "view", { userId: "s1", userDepartmentId: null, recordDepartmentId: null, recordOwnerId: "s2" })).toBe(false);
    for (const m of MODULES) expect(can("student", m.key, "approve"), m.key).toBe(false);
  });

  it("the widest scope wins when grants overlap", () => {
    const rows = expandGrants({ x: [{ modules: ["news"], actions: ["view"], scope: "own" }, { modules: ["news"], actions: ["view"] }] });
    expect(rows).toEqual([{ role: "x", module: "news", action: "view", scope: "all" }]);
  });
});
