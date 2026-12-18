import { describe, expect, it } from "vitest";
import { DEPARTMENTS, LEADERSHIP, NAVIGATION, PAGES, PROGRAMS, SITE_SETTINGS } from "@/content/institution";

describe("institutional content", () => {
  it("contains only the officially published academic structure", () => {
    expect(DEPARTMENTS.map((d) => d.name_en)).toEqual(["Computer Science", "Artificial Intelligence", "Information Systems", "Digital Information"]);
    expect(PROGRAMS).toHaveLength(1);
    expect(PROGRAMS[0].credit_hours).toBe(145);
  });

  it("every verified item cites an official source", () => {
    for (const x of [...DEPARTMENTS, ...PROGRAMS, ...PAGES, ...LEADERSHIP, ...SITE_SETTINGS]) {
      if (x.verification === "verified") expect(x.source_url, JSON.stringify(x).slice(0, 60)).toMatch(/^https:\/\/iu\.edu\.eg\//);
    }
  });

  it("is fully bilingual", () => {
    for (const p of PAGES) {
      expect(p.title_ar.length).toBeGreaterThan(0);
      if (p.summary_en) expect(p.summary_ar).toBeTruthy();
      if (p.body_en) expect(p.body_ar).toBeTruthy();
    }
    for (const n of NAVIGATION) expect(n.label_ar.length).toBeGreaterThan(0);
  });

  it("makes no accreditation claims", () => {
    const text = JSON.stringify([PAGES, PROGRAMS, DEPARTMENTS]).toLowerCase();
    expect(text).not.toMatch(/\baccredited\b|fully accredited|معتمد من/);
  });

  it("navigation parents exist", () => {
    const ids = new Set(NAVIGATION.map((n) => n.id));
    for (const n of NAVIGATION) if (n.parent_id) expect(ids.has(n.parent_id)).toBe(true);
  });
});
