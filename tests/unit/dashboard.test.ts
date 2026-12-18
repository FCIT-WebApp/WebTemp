import { describe, expect, it } from "vitest";
import { computeDemoMetrics } from "@/lib/dashboard-metrics";

describe("executive metrics (demo computation)", () => {
  const data = {
    departments: [{ id: "cs", name: { en: "CS", ar: "ع" } }],
    staff_members: [{ dep: "cs", rank: "professor" }, { dep: "cs", rank: "ta" }, { dep: "cs", rank: "ta", archived: true }],
    evidence: [
      { status: "approved", standardId: "s1", criterionId: "c1" },
      { status: "under_review", standardId: "s1", criterionId: null },
    ],
    standards: [{ id: "s1", code: "1", title: { en: "Gov", ar: "ح" } }],
    criteria: [{ id: "c1" }, { id: "c2" }],
    kpis: [{ code: "K1", name: { en: "k", ar: "k" }, baseline: 60, target: 80, measurements: [{ actual: 70 }] }],
    news: [{ status: "under_review" }, { status: "published" }],
  };
  const m = computeDemoMetrics(data);

  it("counts only live (non-archived) records", () => {
    expect(m.academic.staff).toBe(2);
    expect(m.academic.staffByRank).toEqual(expect.arrayContaining([{ key: "teaching_assistant", value: 1 }]));
  });
  it("computes readiness inputs and coverage", () => {
    expect(m.quality.evidence.approved).toBe(1);
    expect(m.quality.byStandard[0]).toMatchObject({ total: 2, approved: 1 });
    expect(m.quality.criteriaWithoutEvidence).toBe(1);
  });
  it("computes KPI progress against baseline and target", () => {
    expect(m.strategy.kpis[0].progress).toBe(50);
    expect(m.strategy.avgProgress).toBe(50);
  });
  it("never invents figures that the data set does not contain", () => {
    expect(m.academic.students).toBeNull();
    expect(m.operations.openTasks).toBeNull();
    expect(m.source).toBe("demo");
    expect(m.operations.pendingContent).toBe(1);
  });
});
