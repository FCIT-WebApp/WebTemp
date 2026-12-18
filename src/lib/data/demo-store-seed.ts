/**
 * Demo-mode initial database payload (portable — no server-only).
 * Used by the demo store and by `npm run data:export` to write data/db.json.
 */
import { buildDemoData } from "./demo-seed";
import { buildIllustrativeCollections } from "../../content/illustrative";
import { FORM_AUDIENCES, extraFormTemplates, demoSurveys, demoSurveyResponses } from "../../content/services-demo";

/** Bump when the seed shape changes so the store reseeds incompatible files. */
export const DEMO_STORE_VERSION = 34;

/**
 * Initial demo store: the portal sample data (V2/V3) plus the illustrative
 * public-website content (V3.2). Illustrative collections replace sample
 * collections of the same key.
 */
export function buildDemoStoreSeed(): Record<string, Record<string, unknown>[]> {
  const base = buildDemoData() as Record<string, Record<string, unknown>[]>;
  const site = buildIllustrativeCollections();
  const merged: Record<string, Record<string, unknown>[]> = { ...base, ...site };
  for (const [k, list] of Object.entries(merged)) merged[k] = list.map((x) => ({ archived: false, ...x }));
  // Two confidential evidence records (e.g. staff appraisal and student
  // complaint statistics) assigned to other people: a quality committee
  // member who is not assigned must not see them.
  const CONFIDENTIAL: Record<string, { en: string; ar: string }> = {
    "ev-03": { en: "Staff appraisal summary (confidential)", ar: "ملخص تقييم أداء أعضاء هيئة التدريس (سري)" },
    "ev-07": { en: "Student complaints analysis (confidential)", ar: "تحليل شكاوى الطلاب (سري)" },
  };
  // Forms & surveys (V3.2 corrections): audiences, availability windows,
  // structured survey questions and illustrative responses.
  const now = new Date();
  const day = (n: number) => new Date(now.getTime() + n * 86400000).toISOString().slice(0, 10);
  merged.form_templates = [
    ...(merged.form_templates ?? []).map((t) => ({
      ...t, status: t.status === "draft" ? "draft" : "published", ...(FORM_AUDIENCES[String(t.id)] ?? { audience: {} }),
    })),
    ...extraFormTemplates(now).map((t) => ({ archived: false, ...t })),
  ];
  const DEPT_BY_NAME: Record<string, string> = { "Artificial Intelligence": "ai", "Computer Science": "cs", "Information Systems": "is" };
  merged.requests = [
    {
      id: "REQ-2026-0151", ref: "REQ-2026-0151", templateId: "ft-09", archived: false, illustrative: true,
      title: { en: "Enrolment certificate request — Student (demo)", ar: "طلب إفادة قيد — طالب (تجريبي)" },
      requester: { en: "Student (demo)", ar: "طالب (تجريبي)" }, requesterId: "demo-student", createdBy: "demo-student",
      department: { en: "Computer Science", ar: "علوم الحاسب" }, departmentId: "cs", submittedAt: day(-3), step: 1, status: "in_progress",
      data: { c1: "Embassy (illustrative)", c2: "English", c3: "2" },
      history: [
        { step: 0, actor: { en: "Student (demo)", ar: "طالب (تجريبي)" }, at: day(-3), note: { en: "Submitted through the portal", ar: "قُدّم عبر البوابة" } },
        { step: 1, actor: { en: "Department of Computer Science", ar: "قسم علوم الحاسب" }, at: day(-2), note: { en: "Under department review", ar: "قيد مراجعة القسم" } },
      ],
    },
    ...(merged.requests ?? []).map((r) => {
      const dep = (r.department as { en?: string } | undefined)?.en ?? "";
      // Sample requests belong to other (sample) accounts, never to a demo persona.
      return { ...r, departmentId: DEPT_BY_NAME[dep] ?? null, requesterId: `sample-${r.id}`, createdBy: `sample-${r.id}` };
    }),
  ];
  merged.surveys = demoSurveys(now).map((x) => ({ archived: false, ...x }));
  merged.survey_responses = demoSurveyResponses(now);
  merged.evidence = (merged.evidence ?? []).map((e) => (CONFIDENTIAL[String(e.id)] ? { ...e, confidential: true, title: CONFIDENTIAL[String(e.id)] } : { ...e, confidential: false }));
  return merged;
}

/** Full DemoState-shaped object for export / first-time seed. */
export function buildFreshDemoStoreState() {
  return {
    version: DEMO_STORE_VERSION,
    seededAt: new Date().toISOString(),
    data: buildDemoStoreSeed(),
    audit: [] as unknown[],
    files: {} as Record<string, unknown>,
    permissionIndex: null as Record<string, unknown> | null,
  };
}
