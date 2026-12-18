/**
 * V3.2 server-side authorisation of the unified website, executed against
 * the REAL demo data store and the REAL permission/workflow code that the
 * server actions use (Part 14 cases, demo mode). The same cases are tested
 * against PostgreSQL RLS in supabase/tests/20_unified_site.test.sql.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.DEMO_STORE_DIR = mkdtempSync(path.join(tmpdir(), "fcit-v32-"));

const { demoAccount, toSessionUser } = await import("@/server/auth");
const records = await import("@/server/demo/records");
const { allowedActions } = await import("@/server/manage");
const { toViewer, viewerCan } = await import("@/server/viewer");
const { safeNextPath, destinationFor } = await import("@/lib/portal-access");

function user(persona: string, workspaceKey?: string) {
  const acc = demoAccount(persona)!;
  const ws = acc.workspaces.find((w) => w.key === workspaceKey) ?? acc.workspaces.find((w) => w.isPrimary)!;
  return toSessionUser(acc, ws);
}

beforeAll(async () => { await records.demoList(user("demo-dean"), "departments"); });

describe("Part 14 — visitors and students", () => {
  it("a visitor has no viewer: no contextual action is ever offered", () => {
    expect(allowedActions(null, [{ collection: "news", mode: "add", label: { en: "x", ar: "x" } }])).toEqual([]);
  });
  it("a student sees only the own student record", async () => {
    const r = await records.demoList(user("demo-student"), "students");
    expect("items" in r && r.items!.length).toBe(1);
    expect("items" in r && r.items![0].profileId).toBe("demo-student");
  });
  it("a student cannot edit another student's (or the own) record", async () => {
    const r = await records.demoUpdate(user("demo-student"), "students", "st-demo-1", { level: 4 });
    expect(r.ok).toBe(false);
  });
});

describe("Part 14 — faculty members and department heads", () => {
  it("a faculty member cannot manage a department page", async () => {
    const r = await records.demoUpdate(user("demo-staff"), "departments", "ai", { pending_revision: { focus: { en: "x", ar: "x" } } });
    expect(r.ok).toBe(false);
  });
  it("a faculty member edits the self-service fields of the own published profile", async () => {
    const r = await records.demoUpdate(user("demo-staff"), "staff_members", "stf-07", { bio: { en: "Updated bio", ar: "سيرة محدثة" } });
    expect(r.ok).toBe(true);
  });
  it("…but not the rank of the own profile, and not a colleague's profile", async () => {
    expect((await records.demoUpdate(user("demo-staff"), "staff_members", "stf-07", { rank: "professor" })).ok).toBe(false);
    expect((await records.demoUpdate(user("demo-staff"), "staff_members", "stf-08", { bio: { en: "x", ar: "x" } })).ok).toBe(false);
  });
  it("a CS department head proposes changes to the CS page but cannot touch the AI page", async () => {
    const head = user("demo-dept_head");
    expect((await records.demoUpdate(head, "departments", "cs", { pending_revision: { focus: { en: "New", ar: "جديد" } } })).ok).toBe(true);
    expect((await records.demoUpdate(head, "departments", "ai", { pending_revision: { focus: { en: "x", ar: "x" } } })).ok).toBe(false);
    expect((await records.demoUpdate(head, "departments", "cs", { focus: { en: "direct", ar: "مباشر" } })).ok).toBe(false);
  });
  it("a CS department head adds a CS laboratory as a draft, but not an AI laboratory", async () => {
    const head = user("demo-dept_head");
    const ok = await records.demoCreate(head, "labs", { name: { en: "New CS lab", ar: "معمل جديد" }, dep: "cs", status: "published" });
    expect(ok.ok && ok.item?.status).toBe("draft");
    expect((await records.demoCreate(head, "labs", { name: { en: "x", ar: "x" }, dep: "ai" })).ok).toBe(false);
  });
  it("contextual actions follow the record's department", () => {
    const v = toViewer(user("demo-dept_head"));
    const req = (dep: string) => ({ collection: "departments", mode: "edit" as const, id: dep, label: { en: "x", ar: "x" }, record: { departmentId: dep } });
    expect(allowedActions(v, [req("cs")])).toHaveLength(1);
    expect(allowedActions(v, [req("ai")])).toHaveLength(0);
    expect(allowedActions(v, [req("dept-cs")])).toHaveLength(1);
  });
});

describe("Part 14 — quality and confidential evidence", () => {
  it("an unassigned quality member does not receive confidential evidence", async () => {
    const r = await records.demoList(user("demo-quality_member"), "evidence");
    const ids = "items" in r ? r.items!.map((x) => x.id) : [];
    expect(ids).not.toContain("ev-03");
    expect(ids).not.toContain("ev-07");
    expect(ids.length).toBeGreaterThan(0);
  });
  it("the quality manager (approver) does", async () => {
    const r = await records.demoList(user("demo-quality_manager"), "evidence");
    expect("items" in r && r.items!.map((x) => x.id)).toContain("ev-03");
  });
});

describe("Part 14 — administrators", () => {
  it("a faculty administrator cannot grant a privileged role or change his own account", async () => {
    const admin = user("demo-faculty_admin");
    const list = await records.demoList(admin, "users");
    const target = ("items" in list ? list.items! : []).find((u) => u.id !== admin.id && !JSON.stringify(u.roles ?? u.role ?? "").includes("dean"))!;
    expect((await records.demoUpdate(admin, "users", String(target.id), { roles: [{ id: "r", role: "dean", department_id: null, is_primary: true }] })).ok).toBe(false);
    expect((await records.demoUpdate(admin, "users", admin.id, { status: "inactive" })).ok).toBe(false);
  });
  it("a content editor creates news only as a draft and cannot publish", async () => {
    const ed = user("demo-editor");
    const c = await records.demoCreate(ed, "news", { title: { en: "Editor news", ar: "خبر" }, date: "2026-12-10", status: "published" });
    expect(c.ok && c.item?.status).toBe("draft");
    const id = c.ok ? String(c.item!.id) : "";
    expect((await records.demoUpdate(ed, "news", id, { status: "under_review" })).ok).toBe(true);
    expect((await records.demoUpdate(ed, "news", id, { status: "published" })).ok).toBe(false);
  });
  it("multi-role users get the permissions of the active role only", () => {
    expect(viewerCan(toViewer(user("demo-multi", "staff@is")), "evidence", "create")).toBe(false);
    expect(viewerCan(toViewer(user("demo-multi", "quality_member@is")), "evidence", "create")).toBe(true);
  });
});

describe("login redirect (V3.2)", () => {
  it("never goes to a role dashboard; returns to the page the user came from", () => {
    const acc = demoAccount("demo-dean")!;
    expect(destinationFor(acc.index, acc.workspaces, null).path).toBe("/");
    expect(destinationFor(acc.index, acc.workspaces, safeNextPath("/research")).path).toBe("/research");
  });
});
