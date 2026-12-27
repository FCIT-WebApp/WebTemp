import { describe, expect, it } from "vitest";
import { buildIllustrativeCollections } from "@/content/illustrative";
import { NAVIGATION } from "@/content/institution";
import { NAV_MENUS } from "@/lib/nav";
import { validateContent } from "@/lib/content-validation";
import { UNIT_ACCREDITATION, UNIT_GROUPS, UNIT_KINDS, UNITS_PATH, groupUnits, leafCount, parseOutline } from "@/lib/units";
import { DEFAULT_PERMISSION_INDEX } from "@/lib/permissions/matrix";
import { portalPath } from "@/lib/portal-access";
import { specFor } from "@/server/data/collection-map";

type Rec = Record<string, unknown> & { id: string };
type LT = { en: string; ar: string };
const data = buildIllustrativeCollections() as Record<string, Rec[]>;
const units = data.units;
const quality = units.find((u) => u.id === "unit-quality")!;
const examples = units.filter((u) => u !== quality);

describe("units and centres", () => {
  it("other than the quality unit are illustrative, bilingual and carry no invented contact details", () => {
    expect(examples.length).toBeGreaterThan(0);
    for (const u of examples) {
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
    for (const u of examples) {
      for (const id of [u.headId as string, ...(u.memberIds as string[])]) expect(staff.get(id)?.illustrative, `${u.id}: ${id}`).toBe(true);
      expect(u.memberIds as string[]).not.toContain(u.headId);
    }
  });

  it("the quality unit follows its approved regulations and mixes in no example content", () => {
    expect(quality).toMatchObject({ illustrative: false, headId: null, memberIds: [], email: null, phone: null, hours: null });
    const both = (v: unknown, where: string) => { const x = v as LT; expect(x.en.trim() && x.ar.trim(), where).toBeTruthy(); };
    for (const k of ["name", "summary", "overview", "vision", "mission", "accreditationNote", "guideLabel", "guideNote", "location"]) both(quality[k], k);
    for (const k of ["goals", "structure", "board"]) for (const v of quality[k] as LT[]) both(v, k);
    expect(quality.goals).toHaveLength(9);
    expect(quality.board).toHaveLength(9);
    // Article 14: five committees, with the same number of tasks in both languages.
    const committees = quality.committees as Record<string, string>[];
    const count = (s: string) => s.split("\n").filter((x) => x.trim()).length;
    expect(committees.map((c) => count(c.body_ar))).toEqual([20, 15, 8, 13, 12]);
    for (const c of committees) { expect(c.title_en && c.title_ar, c.key).toBeTruthy(); expect(count(c.body_en), c.key).toBe(count(c.body_ar)); }
    for (const x of ["news", "events", "academic_documents"].flatMap((k) => data[k])) if (x.illustrative) expect(x.unitId, x.id).not.toBe(quality.id);
  });

  it("claim no accreditation status that the faculty has not confirmed", () => {
    expect(quality.accreditationStatus).toBe("preparing");
    for (const u of units) if (u.accreditationStatus) expect(Object.keys(UNIT_ACCREDITATION)).toContain(u.accreditationStatus);
    for (const u of examples) expect(u.accreditationStatus, u.id).toBeUndefined();
  });

  it("the guide link must be a secure address", () => {
    expect(validateContent("units", { guideUrl: quality.guideUrl })).toEqual([]);
    for (const bad of ["javascript:alert(1)", "http://example.com/guide.pdf", "/documents/guide.pdf"]) expect(validateContent("units", { guideUrl: bad }).map((x) => x.field), bad).toEqual(["guideUrl"]);
  });

  it("the organisational chart follows article 6 and never loses a line", () => {
    const [board, ...rest] = parseOutline(quality.structure);
    expect(rest).toEqual([]);
    const [director] = board.children;
    expect(director.children.map((c) => [c.label.en, c.children.length])).toEqual([["Deputy director of the unit", 5], ["Quality coordinators of the academic programmes", 0]]);
    expect(director.children[0].children.map((c) => c.label.ar)).toEqual((quality.committees as Record<string, string>[]).map((c) => c.title_ar));
    expect(leafCount(board)).toBe(6);
    const jump = parseOutline([{ en: "A", ar: "" }, { en: "--- B", ar: "" }, { en: "", ar: "- ج" }, { en: " ", ar: "" }, { en: "D", ar: "" }]);
    expect(jump.map((n) => [n.label.en, n.children.map((c) => c.label.en || c.label.ar)])).toEqual([["A", ["B", "ج"]], ["D", []]]);
    expect(parseOutline(null)).toEqual([]);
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
