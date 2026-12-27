import { describe, expect, it } from "vitest";
import { buildIllustrativeCollections } from "@/content/illustrative";
import { NAVIGATION } from "@/content/institution";
import { NAV_MENUS } from "@/lib/nav";
import { validateContent } from "@/lib/content-validation";
import { UNIT_GROUPS, UNIT_KINDS, UNITS_PATH, groupUnits } from "@/lib/units";
import { DEFAULT_PERMISSION_INDEX } from "@/lib/permissions/matrix";
import { portalPath } from "@/lib/portal-access";
import { specFor } from "@/server/data/collection-map";

type Rec = Record<string, unknown> & { id: string };
type LT = { en: string; ar: string };
const data = buildIllustrativeCollections() as Record<string, Rec[]>;
const units = data.units;

describe("units and centres", () => {
  it("are illustrative, bilingual and carry no invented contact details", () => {
    expect(units.length).toBeGreaterThan(0);
    for (const u of units) {
      expect(u.illustrative, u.id).toBe(true);
      for (const k of ["name", "summary", "overview", "vision", "mission"]) {
        const v = u[k] as LT;
        expect(v.en.trim() && v.ar.trim(), `${u.id}.${k}`).toBeTruthy();
      }
      for (const k of ["goals", "services", "audience"]) for (const v of u[k] as LT[]) expect(v.en.trim() && v.ar.trim(), `${u.id}.${k}`).toBeTruthy();
      for (const k of ["email", "phone", "website", "location", "hours"]) expect(u[k], `${u.id}.${k}`).toBeNull();
      expect(JSON.stringify(u).toLowerCase()).not.toMatch(/\baccredited\b|معتمد من/);
    }
  });

  it("have valid, unique addresses and known groups, types and online services", () => {
    expect(new Set(units.map((u) => u.slug)).size).toBe(units.length);
    const tools = new Set(NAV_MENUS.flatMap((m) => m.children ?? []).map((c) => portalPath(c.target.portal, c.target.page ?? "")));
    for (const u of units) {
      expect(validateContent("units", u), u.id).toEqual([]);
      expect(UNIT_GROUPS.map((g) => g.id)).toContain(u.group);
      expect(Object.keys(UNIT_KINDS)).toContain(u.kind);
      for (const href of u.tools as string[]) expect(tools.has(href), `${u.id}: ${href}`).toBe(true);
    }
  });

  it("name only fictional staff, and never list the head twice", () => {
    const staff = new Map(data.staff_members.map((s) => [s.id, s]));
    for (const u of units) {
      for (const id of [u.headId as string, ...(u.memberIds as string[])]) expect(staff.get(id)?.illustrative, `${u.id}: ${id}`).toBe(true);
      expect(u.memberIds as string[]).not.toContain(u.headId);
    }
  });

  it("related news, events and documents point to existing units", () => {
    const ids = new Set(units.map((u) => u.id));
    const linked = ["news", "events", "academic_documents"].flatMap((k) => data[k]).filter((x) => x.unitId);
    expect(linked.length).toBeGreaterThan(0);
    for (const x of linked) expect(ids.has(String(x.unitId)), x.id).toBe(true);
  });

  it("the directory never hides a unit without a known group", () => {
    const groups = groupUnits([{ group: "students" }, { group: "retired-group" }, {}]);
    expect(groups.map((g) => [g.group.id, g.units.length])).toEqual([["students", 1], ["other", 2]]);
    expect(groupUnits([])).toEqual([]);
  });

  it("the menu lists the same groups as the directory", () => {
    const menu = NAVIGATION.filter((n) => n.parent_id === "nav-units" && n.href.startsWith(UNITS_PATH));
    expect(menu.map((n) => [n.href, n.label_en, n.label_ar])).toEqual(UNIT_GROUPS.map((g) => [`${UNITS_PATH}?group=${g.id}`, g.label.en, g.label.ar]));
  });

  it("follow the publishing workflow and the website content permissions", () => {
    expect(specFor("units")).toMatchObject({ kind: "table", module: "units", workflow: true, slugFrom: "name" });
    const can = (role: string, action: string) => (DEFAULT_PERMISSION_INDEX[role]?.units as Record<string, unknown> | undefined)?.[action];
    for (const role of ["dean", "faculty_admin"]) expect(can(role, "publish"), role).toBe("all");
    expect(can("editor", "edit")).toBe("all");
    expect(can("editor", "publish")).toBeUndefined();
    for (const role of ["student", "staff", "dept_head"]) expect(can(role, "edit"), role).toBeUndefined();
  });
});
