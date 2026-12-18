/* Executive dashboard metric model + the demo-mode calculation.
 * Pure and isomorphic: the live version is computed on the server
 * (src/server/actions/dashboard.ts) with the same shape. */

import type { LText } from "./i18n-core";

export type ExecutiveMetrics = {
  source: "live" | "demo";
  generatedAt: string;
  academic: {
    students: number | null;
    staff: number;
    departments: number;
    programs: number;
    staffByDepartment: { label: LText; value: number }[];
    staffByRank: { key: string; value: number }[];
  };
  quality: {
    available: boolean;
    evidence: Record<"pending_submission" | "submitted" | "under_review" | "revision_required" | "approved", number>;
    total: number;
    byStandard: { id: string; code: string; title: LText; total: number; approved: number }[];
    criteriaWithoutEvidence: number;
    openActions: number;
    overdueActions: number;
  };
  strategy: {
    kpis: { code: string; name: LText; progress: number | null }[];
    avgProgress: number | null;
    delayedInitiatives: number | null;
  };
  research: { publications: number; projects: number; byYear: { year: string; count: number }[] };
  operations: {
    pendingContent: number;
    openRequests: number;
    openTickets: number | null;
    upcomingMeetings: number | null;
    openTasks: number | null;
    unreadNotifications: number | null;
  };
};

const CMS_KEYS = ["news", "events", "announcements", "pages", "hero_slides", "departments", "programs", "staff_members", "gallery", "research_highlights"];
const RANK_KEYS: Record<string, string> = {
  professor: "professor", associate: "associate_professor", assistant: "assistant_professor", lecturer: "lecturer", ta: "teaching_assistant",
};

/** Demo-mode metrics, computed from the sample data in the browser store. */
export function computeDemoMetrics(data: Record<string, any[]>): ExecutiveMetrics {
  const live = (k: string) => (data[k] ?? []).filter((x) => !x.archived);
  const staff = live("staff_members");
  const departments = live("departments");
  const evidence = live("evidence");
  const standards = live("standards");
  const criteria = live("criteria");
  const kpis = live("kpis");
  const pubs = live("publications");
  const statuses = ["pending_submission", "submitted", "under_review", "revision_required", "approved"] as const;
  const covered = new Set(evidence.map((e) => e.criterionId).filter(Boolean));
  const progress = (k: any): number | null => {
    const last = (k.measurements ?? []).at(-1);
    if (!last || k.target === k.baseline) return null;
    return Math.max(0, Math.min(100, Math.round((100 * (last.actual - k.baseline)) / (k.target - k.baseline))));
  };
  const kp = kpis.map((k) => ({ code: k.code, name: k.name, progress: progress(k) }));
  const withData = kp.filter((k) => k.progress !== null) as { progress: number }[];
  const years = new Map<string, number>();
  for (const p of pubs) { const y = String(p.year ?? ""); if (y) years.set(y, (years.get(y) ?? 0) + 1); }
  const ranks = new Map<string, number>();
  for (const s of staff) { const r = RANK_KEYS[s.rank] ?? "other"; ranks.set(r, (ranks.get(r) ?? 0) + 1); }
  const improvement = live("improvement");
  const today = new Date().toISOString().slice(0, 10);
  const openActs = improvement.filter((a) => !["completed", "closed", "verified"].includes(a.status));

  return {
    source: "demo",
    generatedAt: new Date().toISOString(),
    academic: {
      // Student records live in the secured students table (live mode only).
      students: null,
      staff: staff.length,
      departments: departments.length,
      programs: live("programs").length,
      staffByDepartment: departments.map((d) => ({ label: d.name, value: staff.filter((s) => s.dep === d.id).length })),
      staffByRank: [...ranks.entries()].map(([key, value]) => ({ key, value })),
    },
    quality: {
      available: true,
      evidence: Object.fromEntries(statuses.map((s) => [s, evidence.filter((e) => e.status === s).length])) as ExecutiveMetrics["quality"]["evidence"],
      total: evidence.length,
      byStandard: standards.map((s) => {
        const list = evidence.filter((e) => e.standardId === s.id);
        return { id: s.id, code: s.code, title: s.title, total: list.length, approved: list.filter((e) => e.status === "approved").length };
      }),
      criteriaWithoutEvidence: criteria.filter((c) => !covered.has(c.id)).length,
      openActions: openActs.length,
      overdueActions: openActs.filter((a) => a.due && String(a.due) < today).length,
    },
    strategy: {
      kpis: kp,
      avgProgress: withData.length ? Math.round(withData.reduce((a, k) => a + k.progress, 0) / withData.length) : null,
      delayedInitiatives: null,
    },
    research: {
      publications: pubs.length,
      projects: live("research_projects").length,
      byYear: [...years.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([year, count]) => ({ year, count })),
    },
    operations: {
      pendingContent: CMS_KEYS.reduce((n, k) => n + live(k).filter((x) => x.status === "under_review").length, 0),
      openRequests: live("requests").filter((r) => ["pending", "under_review", "submitted"].includes(r.status)).length,
      openTickets: live("service_requests").filter((r) => !["resolved", "closed", "completed", "approved", "rejected"].includes(r.status)).length,
      upcomingMeetings: null,
      openTasks: null,
      unreadNotifications: null,
    },
  };
}
