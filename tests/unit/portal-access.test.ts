import { describe, expect, it } from "vitest";
import { DEFAULT_PERMISSION_INDEX, ROLES, type RoleKey } from "@/lib/permissions/matrix";
import {
  ROLE_LANDING, PORTAL_RULES, authorizeRoute, canOpen, destinationFor, hashToPath, indexForRole, landingFor, meets,
  parsePortalSegments, resolveWorkspace, routeFromPath, safeNextPath, workspaceForPath, workspaceKey, type Workspace,
} from "@/lib/portal-access";
import { DEMO_PERSONAS, personaWorkspaces } from "@/lib/demo-personas";
import { accountFromRows } from "@/server/auth";

const IDX = DEFAULT_PERMISSION_INDEX;
const ws = (role: RoleKey, dept: string | null = null, isPrimary = false): Workspace => ({ key: workspaceKey(role, dept), role, departmentId: dept, isPrimary });

describe("role landing (V3.1 requirement 3)", () => {
  it("maps every configured role to a landing page that role may open", () => {
    for (const r of ROLES) {
      const l = ROLE_LANDING[r.key];
      expect(l, r.key).toBeDefined();
      expect(authorizeRoute(IDX, r.key, l.portal, l.page), `${r.key} → ${l.portal}/${l.page}`).toBe("allow");
      expect(landingFor(IDX, r.key)).toEqual(l);
    }
  });

  it.each([
    ["dean", "dashboard/executive"],
    ["vice_dean", "dashboard/academic"],
    ["faculty_admin", "dashboard/administration"],
    ["quality_manager", "dashboard/quality"],
    ["quality_member", "dashboard/quality-workspace"],
    ["dept_head", "dashboard/department"],
    ["program_coordinator", "dashboard/program"],
    ["staff", "dashboard/faculty"],
    ["admin_staff", "dashboard/staff"],
    ["student", "dashboard/student"],
  ] as [RoleKey, string][])("%s lands on %s", (role, path) => {
    const l = landingFor(IDX, role);
    expect(`${l.portal}/${l.page}`).toBe(path);
  });

  it("Vice Dean may also open the executive dashboard (Executive / Academic)", () => {
    expect(canOpen(IDX, "vice_dean", "dashboard", "executive")).toBe(true);
  });
});

describe("route authorisation (server guard rules)", () => {
  it("blocks restricted dashboards and admin pages for ordinary roles", () => {
    for (const role of ["staff", "student", "admin_staff", "editor", "quality_member"] as RoleKey[]) {
      expect(authorizeRoute(IDX, role, "dashboard", "executive"), role).toBe("forbidden");
      expect(authorizeRoute(IDX, role, "admin", "permissions"), role).toBe("forbidden");
      expect(authorizeRoute(IDX, role, "dashboard", "quality"), role).toBe("forbidden");
    }
  });

  it("keeps students out of every administrative portal", () => {
    for (const portal of ["admin", "reports", "quality", "labs", "journal"]) {
      for (const page of Object.keys(PORTAL_RULES[portal].pages)) {
        expect(canOpen(IDX, "student", portal, page), `${portal}/${page}`).toBe(false);
      }
    }
    expect(canOpen(IDX, "student", "dashboard", "student")).toBe(true);
    expect(canOpen(IDX, "staff", "dashboard", "student")).toBe(false);
  });

  it("only user administrators reach user management", () => {
    expect(canOpen(IDX, "super_admin", "admin", "users")).toBe(true);
    expect(canOpen(IDX, "faculty_admin", "admin", "users")).toBe(true);
    expect(canOpen(IDX, "staff", "admin", "users")).toBe(false);
    expect(canOpen(IDX, "quality_member", "admin", "users")).toBe(false);
  });

  it("returns not_found for unknown portals or pages instead of a default page", () => {
    expect(authorizeRoute(IDX, "dean", "nope", "")).toBe("not_found");
    expect(authorizeRoute(IDX, "dean", "admin", "nope")).toBe("not_found");
  });

  it("denies everything without a role", () => {
    expect(authorizeRoute(IDX, null, "college", "cms")).toBe("forbidden");
    expect(authorizeRoute(IDX, null, "dashboard", "")).toBe("forbidden");
    expect(authorizeRoute({}, "dean", "dashboard", "executive")).toBe("forbidden");
  });

  it("evaluates minimum scopes", () => {
    expect(meets(IDX, "dept_head", "students:view@department")).toBe(true);
    expect(meets(IDX, "dept_head", "students:view@all")).toBe(false);
    expect(meets(IDX, "dean", "students:view@department")).toBe(true);
  });
});

describe("workspaces (multi-role)", () => {
  const multi = DEMO_PERSONAS.find((p) => p.id === "demo-multi")!;
  const wss = personaWorkspaces(multi);
  const index = { staff: IDX.staff, quality_member: IDX.quality_member };

  it("a workspace only carries its own role's permissions", () => {
    const narrowed = indexForRole(index, "staff");
    expect(Object.keys(narrowed)).toEqual(["staff"]);
    expect(canOpen(narrowed, "staff", "dashboard", "quality-workspace")).toBe(canOpen(IDX, "staff", "dashboard", "quality-workspace"));
  });

  it("ignores a tampered workspace cookie and falls back to the primary role", () => {
    expect(resolveWorkspace(wss, "dean")?.role).toBe("staff");
    expect(resolveWorkspace(wss, "quality_member@is")?.role).toBe("quality_member");
    expect(resolveWorkspace([], "dean")).toBeNull();
  });

  it("V3.2: after sign-in every user returns to the homepage — never a role dashboard or a forced selector", () => {
    expect(destinationFor(index, wss, null)).toEqual({ path: "/", workspace: wss.find((w) => w.isPrimary) });
    expect(destinationFor(IDX, [ws("dean", null, true)], null).path).toBe("/");
    expect(destinationFor(IDX, [ws("student", "cs", true)], "/portal").path).toBe("/");
    expect(destinationFor(IDX, [], null).path).toBe("/access-denied?reason=no_role");
  });

  it("V3.2: returns to the original public page after sign-in", () => {
    expect(destinationFor(IDX, [ws("dept_head", "cs", true)], "/academic/departments/computer-science").path).toBe("/academic/departments/computer-science");
    expect(destinationFor(IDX, [ws("student", "cs", true)], "/news?category=cat-faculty").path).toBe("/news?category=cat-faculty");
  });

  it("honours a deep link only when one of the user's own workspaces may open it", () => {
    const ok = destinationFor(index, wss, "/portal/dashboard/quality-workspace");
    expect(ok.path).toBe("/portal/dashboard/quality-workspace");
    expect(ok.workspace?.role).toBe("quality_member");
    // A tool page none of the user's roles may open → homepage (not a 403, not a selector).
    const denied = destinationFor(index, wss, "/portal/admin/users");
    expect(denied.path).toBe("/");
    expect(denied.workspace?.isPrimary).toBe(true);
    expect(workspaceForPath(index, wss, "/portal/admin/users")).toBeNull();
  });
});

describe("post-login redirect safety", () => {
  it.each([
    "//evil.example/portal", "https://evil.example/portal", "/\\evil.example", "javascript:alert(1)", "/portal/../admin",
    "/login", "/login?next=/x", "/auth/callback", "/api/files/x", "/portal/%2e%2e/x", "/%2F%2Fevil.example", "/a/./b", "", null, 42, "x".repeat(400),
  ])("rejects %s", (v) => {
    expect(safeNextPath(v)).toBeNull();
  });

  it("V3.2: accepts any same-site page path (authorisation is re-checked by the page)", () => {
    expect(safeNextPath("/")).toBe("/");
    expect(safeNextPath("/academic/departments/computer-science")).toBe("/academic/departments/computer-science");
    expect(safeNextPath("/news?category=cat-faculty")).toBe("/news?category=cat-faculty");
  });

  it("accepts same-site portal paths with a query", () => {
    expect(safeNextPath("/portal/quality/review?id=ev-1")).toBe("/portal/quality/review?id=ev-1");
    expect(routeFromPath("/portal/quality/review?id=ev-1")).toEqual({ portal: "quality", page: "review", params: { id: "ev-1" } });
  });

  it("parses portal segments strictly and maps legacy hash links", () => {
    expect(parsePortalSegments(["admin", "users"])).toEqual({ portal: "admin", page: "users" });
    expect(parsePortalSegments(["Admin"])).toBeNull();
    expect(parsePortalSegments(["a", "b", "c"])).toBeNull();
    expect(hashToPath("#/quality/review?id=x")).toBe("/portal/quality/review?id=x");
    expect(hashToPath("#/")).toBeNull();
  });
});

describe("account state from the database", () => {
  const acc = { id: "u1", email: "a@iu.edu.eg", full_name_en: "A", full_name_ar: "أ", title_en: null, title_ar: null, department_id: "dept-cs", is_active: true, active_role_count: 2 };

  it("deactivated accounts are refused whatever roles they hold", () => {
    const s = accountFromRows("demo", { ...acc, is_active: false }, [{ role_key: "dean", department_id: null, is_primary: true, module_key: "kpis", action: "view", scope: "all" }]);
    expect(s.status).toBe("inactive");
  });

  it("accounts without an active role get no workspace", () => {
    expect(accountFromRows("demo", acc, []).status).toBe("no_role");
  });

  it("builds one workspace per assignment and a per-role permission index", () => {
    const s = accountFromRows("demo", acc, [
      { role_key: "staff", department_id: "dept-cs", is_primary: true, module_key: "evidence", action: "view", scope: "own" },
      { role_key: "quality_member", department_id: "dept-cs", is_primary: false, module_key: "evidence", action: "create", scope: "department" },
      { role_key: "quality_member", department_id: "dept-cs", is_primary: false, module_key: "standards", action: "view", scope: "all" },
    ]);
    expect(s.status).toBe("ok");
    if (s.status !== "ok") return;
    expect(s.account.workspaces.map((w) => w.key)).toEqual(["staff@dept-cs", "quality_member@dept-cs"]);
    expect(s.account.index.staff?.evidence?.view).toBe("own");
    expect(s.account.index.staff?.standards).toBeUndefined();
    expect(s.account.index.quality_member?.standards?.view).toBe("all");
  });
});

