/**
 * Server-side authorisation tests: portal route guard and user-admin permission gates.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n)! } : undefined),
    getAll: () => [...jar.entries()].map(([name, value]) => ({ name, value })),
    set: (n: string, v: string) => { jar.set(n, v); },
    delete: (n: string) => { jar.delete(n); },
  }),
  headers: async () => new Headers(),
}));

class Interrupt extends Error {
  constructor(public kind: "redirect" | "forbidden" | "not_found", public url?: string) { super(`${kind}${url ? ` ${url}` : ""}`); }
}
vi.mock("next/navigation", () => ({
  redirect: (url: string) => { throw new Interrupt("redirect", url); },
  forbidden: () => { throw new Interrupt("forbidden"); },
  notFound: () => { throw new Interrupt("not_found"); },
}));
vi.mock("@/components/platform/portal-app", () => ({ PortalApp: () => null }));

let actingRole: string | null = null;
vi.mock("@/server/auth", async (orig) => {
  const real = await orig<typeof import("@/server/auth")>();
  const { DEFAULT_PERMISSION_INDEX } = await import("@/lib/permissions/matrix");
  const actingUser = async () => actingRole ? real.toSessionUser({
    source: "demo", id: "00000000-0000-4000-8000-000000000001", email: "admin@test", nameEn: "A", nameAr: "A",
    titleEn: null, titleAr: null, departmentId: null,
    workspaces: [{ key: actingRole, role: actingRole as never, departmentId: null, isPrimary: true }],
    index: { [actingRole]: DEFAULT_PERMISSION_INDEX[actingRole] ?? {} },
  }, { key: actingRole, role: actingRole as never, departmentId: null, isPrimary: true }) : null;
  return {
    ...real,
    getActingUser: actingUser,
    getSessionUser: async () => null,
  };
});

const { default: PortalPage } = await import("@/app/(site)/portal/[[...slug]]/page");
const users = await import("@/server/actions/users");

async function visit(path: string[], persona: string | null, ws?: string) {
  jar.clear();
  if (persona) jar.set("iu_demo_session", persona);
  if (ws) jar.set("iu_ws", ws);
  try {
    await PortalPage({ params: Promise.resolve({ slug: path }), searchParams: Promise.resolve({}) });
    return "render";
  } catch (e) {
    if (e instanceof Interrupt) return e.url ? `${e.kind} ${e.url}` : e.kind;
    throw e;
  }
}

describe("portal route guard (direct URL access)", () => {
  it("redirects anonymous visitors to /login with the intended URL", async () => {
    expect(await visit(["admin", "users"], null)).toBe("redirect /login?next=%2Fportal%2Fadmin%2Fusers");
  });

  it("redirects each role to its own landing page from /portal", async () => {
    expect(await visit([], "demo-dean")).toBe("redirect /portal/dashboard/executive");
    expect(await visit([], "demo-quality_manager")).toBe("redirect /portal/dashboard/quality");
    expect(await visit([], "demo-dept_head")).toBe("redirect /portal/dashboard/department");
    expect(await visit([], "demo-student")).toBe("redirect /portal/dashboard/student");
    expect(await visit([], "demo-multi")).toBe("redirect /portal/dashboard/faculty");
  });

  it("answers 403 for dashboards and admin pages outside the workspace's permissions", async () => {
    expect(await visit(["dashboard", "executive"], "demo-staff")).toBe("forbidden");
    expect(await visit(["admin", "users"], "demo-staff")).toBe("forbidden");
    expect(await visit(["dashboard", "quality"], "demo-dept_head")).toBe("forbidden");
    expect(await visit(["admin", "permissions"], "demo-student")).toBe("forbidden");
  });

  it("renders pages the workspace may open", async () => {
    expect(await visit(["dashboard", "executive"], "demo-dean")).toBe("render");
    expect(await visit(["admin", "users"], "demo-super_admin")).toBe("render");
    expect(await visit(["quality", "review"], "demo-staff")).toBe("render");
  });

  it("does not trust a forged workspace cookie", async () => {
    expect(await visit(["dashboard", "executive"], "demo-staff", "dean")).toBe("forbidden");
  });

  it("switches permissions with the workspace of a multi-role user, never adding any", async () => {
    expect(await visit(["dashboard", "quality-workspace"], "demo-multi", "staff@is")).toBe("forbidden");
    expect(await visit(["dashboard", "quality-workspace"], "demo-multi", "quality_member@is")).toBe("render");
    expect(await visit(["admin", "users"], "demo-multi", "quality_member@is")).toBe("forbidden");
  });

  it("returns 404 for unknown routes and rejects malformed segments", async () => {
    expect(await visit(["nope", "x"], "demo-dean")).toBe("not_found");
    expect(await visit(["admin", "Users"], "demo-dean")).toBe("not_found");
  });

  it("ignores an unknown demo persona (treated as signed out)", async () => {
    expect(await visit(["dashboard", "executive"], "demo-root")).toBe("redirect /login?next=%2Fportal%2Fdashboard%2Fexecutive");
  });
});

describe("user administration server actions", () => {
  beforeEach(() => { actingRole = null; });

  it("refuses the user directory to roles without users.view", async () => {
    actingRole = "staff";
    expect((await users.listUserDirectory()).ok).toBe(false);
  });

  it("refuses to invite without users.edit", async () => {
    actingRole = "dean";
    expect((await users.inviteUserAccount({ email: "new@iu.edu.eg", nameEn: "New User" })).ok).toBe(false);
  });

  it("refuses privileged roles without security.manage_permissions", async () => {
    actingRole = "faculty_admin";
    expect(await users.inviteUserAccount({ email: "new@iu.edu.eg", nameEn: "New User", role: "dean" })).toMatchObject({ ok: false, code: "forbidden" });
  });

  it("refuses self role assignment", async () => {
    actingRole = "super_admin";
    expect(await users.assignRole({ profileId: "00000000-0000-4000-8000-000000000001", role: "dean" })).toMatchObject({ ok: false, code: "forbidden" });
  });

  it("validates input", async () => {
    actingRole = "super_admin";
    expect((await users.setAccountActive("not-a-uuid", false)).ok).toBe(false);
  });

  it("requires an acting user", async () => {
    actingRole = null;
    expect((await users.listUserDirectory()).ok).toBe(false);
    expect((await users.revokeRole("x")).ok).toBe(false);
  });
});