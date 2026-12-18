/**
 * V3.2 corrections — executed against the REAL server actions and the REAL
 * demo data store (only the signed-in identity is substituted, as the cookie
 * of a demo persona would be). The same rules are tested against PostgreSQL
 * RLS/triggers in supabase/tests/30_corrections.test.sql.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { SessionUser } from "@/server/auth";

process.env.DEMO_STORE_DIR = mkdtempSync(path.join(tmpdir(), "fcit-v321-"));

let acting: SessionUser | null = null;
vi.mock("@/server/auth", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/server/auth")>();
  return { ...mod, getActingUser: async () => acting, getSessionUser: async () => null };
});

const { demoAccount, toSessionUser } = await import("@/server/auth");
const records = await import("@/server/demo/records");
const store = await import("@/server/demo/store");
const forms = await import("@/server/actions/forms");
const surveys = await import("@/server/actions/surveys");
const recordActions = await import("@/server/actions/records");
const { audienceMatches, formAvailable, surveyWindow, academicYearOf } = await import("@/lib/eligibility");
const { validateQuestions, validateAnswers, aggregate, resultsCsv } = await import("@/lib/surveys");
const { validateContent } = await import("@/lib/content-validation");
const { pagePath } = await import("@/lib/page-routes");
const { DATA_MODE } = await import("@/lib/config");

function user(persona: string): SessionUser {
  const acc = demoAccount(persona)!;
  return toSessionUser(acc, acc.workspaces.find((w) => w.isPrimary)!);
}
const as = (persona: string | null) => { acting = persona ? user(persona) : null; return acting; };
type Listed = { ok: boolean; items?: Record<string, unknown>[] };
const rows = (r: unknown) => ((r as Listed).items ?? []);
const ids = (r: unknown) => rows(r).map((x) => String(x.id)).sort();

beforeAll(async () => {
  expect(DATA_MODE).toBe("demo");
  await store.readState();
});

/* ------------------------------------------------------------------------ */
describe("eligibility rules (pure)", () => {
  const now = new Date("2026-12-11T10:00:00Z");
  const student = { role: "student", departmentId: "cs", student: { id: "st-1", programId: "prog-a", level: 2, departmentId: "cs" }, now };
  it("roles, departments, levels, programmes and named students", () => {
    expect(audienceMatches({}, student)).toBe(true);
    expect(audienceMatches({ roles: ["staff"] }, student)).toBe(false);
    expect(audienceMatches({ roles: ["student"], departments: ["dept-cs"] }, student)).toBe(true);
    expect(audienceMatches({ departments: ["ai"] }, student)).toBe(false);
    expect(audienceMatches({ levels: [3, 4] }, student)).toBe(false);
    expect(audienceMatches({ programmes: ["prog-a"] }, student)).toBe(true);
    expect(audienceMatches({ studentIds: ["st-2"] }, student)).toBe(false);
    expect(audienceMatches({ studentIds: ["st-1"] }, { role: "staff", departmentId: "cs", now })).toBe(false);
  });
  it("academic year and availability windows", () => {
    expect(academicYearOf(now)).toBe("2026/2027");
    expect(academicYearOf(new Date("2027-03-01"))).toBe("2026/2027");
    expect(audienceMatches({ academicYear: "2025/2026" }, student)).toBe(false);
    const base = { status: "published", audience: {} };
    expect(formAvailable({ ...base, availableUntil: "2026-12-10" }, student)).toBe(false);
    expect(formAvailable({ ...base, availableUntil: "2026-12-11" }, student)).toBe(true);
    expect(formAvailable({ ...base, availableFrom: "2026-12-12" }, student)).toBe(false);
    expect(formAvailable({ ...base, status: "draft" }, student)).toBe(false);
    expect(surveyWindow({ status: "published", closesAt: "2026-12-01" }, now)).toBe("closed");
    expect(surveyWindow({ status: "published", opensAt: "2026-12-20" }, now)).toBe("upcoming");
  });
});

describe("survey model (pure)", () => {
  const qs = [
    { id: "q1", type: "rating" as const, required: true, title: { en: "Overall", ar: "عام" }, scale: { min: 1, max: 5 } },
    { id: "q2", type: "multi_choice" as const, required: false, title: { en: "Pick", ar: "اختر" }, options: [{ id: "a", label: { en: "A", ar: "أ" } }, { id: "b", label: { en: "B", ar: "ب" } }] },
    { id: "q3", type: "yes_no" as const, required: false, title: { en: "OK?", ar: "موافق؟" } },
    { id: "q4", type: "short_text" as const, required: false, title: { en: "Say", ar: "قل" } },
  ];
  it("validates definitions (types, ids, options, Arabic before publishing)", () => {
    expect(validateQuestions(qs, { forPublish: true })).toEqual([]);
    expect(validateQuestions([{ ...qs[0], type: "teleport" }]).length).toBeGreaterThan(0);
    expect(validateQuestions([qs[0], qs[0]]).join()).toMatch(/duplicate/);
    expect(validateQuestions([{ ...qs[1], options: [{ id: "a", label: { en: "A", ar: "أ" } }] }]).join()).toMatch(/two options/);
    expect(validateQuestions([{ ...qs[0], title: { en: "x", ar: "" } }], { forPublish: true }).join()).toMatch(/Arabic/);
    expect(validateQuestions([], { forPublish: true }).length).toBe(1);
  });
  it("validates answers (types, options, ranges, required only on submit)", () => {
    expect(validateAnswers(qs, { q2: ["a"] }, { submit: false })).toEqual({});
    expect(validateAnswers(qs, { q2: ["a"] }, { submit: true })).toEqual({ q1: "required" });
    expect(validateAnswers(qs, { q1: 6 }, { submit: false })).toEqual({ q1: "out_of_range" });
    expect(validateAnswers(qs, { q2: ["z"] }, { submit: false })).toEqual({ q2: "invalid_option" });
    expect(validateAnswers(qs, { q3: "yes" }, { submit: false })).toEqual({ q3: "invalid_value" });
    expect(validateAnswers(qs, { zz: 1 }, { submit: false })).toEqual({ zz: "unknown_question" });
  });
  it("aggregates without identities and exports a safe CSV", () => {
    const res = aggregate(qs, [{ q1: 4, q2: ["a", "b"], q3: true }, { q1: 2, q2: ["a"], q3: false, q4: "fine" }]);
    expect(res[0]).toMatchObject({ kind: "scale", mean: 3, answered: 2 });
    expect(res[1]).toMatchObject({ kind: "choice", counts: [{ count: 2 }, { count: 1 }] });
    expect(res[2]).toMatchObject({ kind: "yes_no", yes: 1, no: 1 });
    expect(res[3]).toMatchObject({ kind: "text", samples: ["fine"] });
    const csv = resultsCsv(qs, [{ answers: { q1: 4, q4: "=HYPERLINK(\"x\")" }, submittedAt: "2026-12-01T00:00:00Z" }]);
    expect(csv.split("\n")[0]).toBe("Submitted at,Overall,Pick,OK?,Say");
    expect(csv).toContain("'=HYPERLINK");
  });
});

describe("content validation and page addresses", () => {
  it("audiences and survey definitions are validated before any write", () => {
    expect(validateContent("form_templates", { audience: { roles: ["wizard"] } })[0]?.field).toBe("audience.roles");
    expect(validateContent("surveys", { audience: { levels: [9] } })[0]?.field).toBe("audience.levels");
    expect(validateContent("surveys", { opensAt: "2026-12-10", closesAt: "2026-12-01" })[0]?.field).toBe("dates");
    expect(validateContent("surveys", { status: "published", questions: [] }).length).toBeGreaterThan(0);
    expect(validateContent("publications", { scholarUrl: "https://evil.example/scholar" }).length).toBe(1);
    expect(validateContent("publications", { doi: "10.3390/e23101264", scholarUrl: "https://scholar.google.com/scholar?q=x" })).toEqual([]);
  });
  it("CMS pages are published at /pages/<slug>; system pages keep their routes", () => {
    expect(pagePath("campus-guide")).toBe("/pages/campus-guide");
    expect(pagePath("dean-message")).toBe("/dean-message");
    expect(pagePath("../etc")).toBeNull();
  });
});

/* ------------------------------------------------------------------------ */
describe("forms & requests (server actions, demo store)", () => {
  it("each role lists only the form templates it is eligible for", async () => {
    expect(ids(await records.demoList(as("demo-student")!, "form_templates"))).toEqual(["ft-01", "ft-06", "ft-07", "ft-09"]);
    const staff = ids(await records.demoList(as("demo-staff")!, "form_templates"));
    expect(staff).toContain("ft-02");
    expect(staff).not.toContain("ft-01");
    expect(ids(await records.demoList(as("demo-quality_manager")!, "form_templates")).length).toBe(11);
  });
  it("a student cannot submit a form outside their audience, window or required fields", async () => {
    as("demo-student");
    expect(await forms.submitFormRequest({ templateId: "ft-08", data: {} })).toMatchObject({ ok: false, code: "forbidden" }); // level 4 only
    expect(await forms.submitFormRequest({ templateId: "ft-10", data: {} })).toMatchObject({ ok: false, code: "forbidden" }); // AI only
    expect(await forms.submitFormRequest({ templateId: "ft-11", data: {} })).toMatchObject({ ok: false, code: "forbidden" }); // window ended
    expect(await forms.submitFormRequest({ templateId: "ft-02", data: {} })).toMatchObject({ ok: false, code: "forbidden" }); // staff form
    expect(await forms.submitFormRequest({ templateId: "ft-09", data: { c1: "Employer" } })).toMatchObject({ ok: false, code: "validation" });
    expect(await forms.submitFormRequest({ templateId: "ft-09", data: { c1: "Employer", c2: "German", c3: "1" } })).toMatchObject({ ok: false, code: "validation" });
  });
  it("a valid submission gets a server-set requester, status, number and history", async () => {
    as("demo-student");
    const r = await forms.submitFormRequest({ templateId: "ft-09", departmentId: "cs", data: { c1: "Embassy", c2: "English", c3: "2" } });
    expect(r.ok).toBe(true);
    const item = (r as { item: Record<string, unknown> }).item;
    expect(item).toMatchObject({ requesterId: "demo-student", status: "pending", step: 0, departmentId: "cs" });
    expect(String(item.id)).toMatch(/^REQ-\d{4}-\d{4}$/);
    expect((item.history as unknown[]).length).toBe(1);
  });
  it("requests cannot be created through the generic record action", async () => {
    as("demo-student");
    expect(await recordActions.createRecord("requests", { templateId: "ft-09", status: "approved" })).toMatchObject({ ok: false, code: "forbidden" });
  });
  it("students see only their own requests; a department head sees the department's", async () => {
    const mine = await records.demoList(as("demo-student")!, "requests");
    expect(rows(mine).every((x) => x.requesterId === "demo-student")).toBe(true);
    expect(rows(mine).length).toBeGreaterThanOrEqual(2);
    const head = await records.demoList(as("demo-dept_head")!, "requests");
    expect(rows(head).length).toBeGreaterThan(0);
    expect(rows(head).every((x) => x.departmentId === "cs")).toBe(true);
    const staff = await records.demoList(as("demo-staff")!, "requests");
    expect(rows(staff).length).toBe(0);
  });
  it("reviewers advance the workflow but cannot rewrite submitted data", async () => {
    const head = as("demo-dept_head")!;
    expect((await records.demoUpdate(head, "requests", "REQ-2026-0151", { status: "under_review", step: 2 })).ok).toBe(true);
    expect(await records.demoUpdate(head, "requests", "REQ-2026-0151", { data: { c1: "changed" } })).toMatchObject({ ok: false, error: "request_fields_locked" });
    expect((await records.demoUpdate(as("demo-student")!, "requests", "REQ-2026-0151", { status: "approved" })).ok).toBe(false);
  });
  it("attachments are private and must belong to the requester", async () => {
    as("demo-student");
    const pdf = new File([Buffer.from("%PDF-1.4\n% test\n")], "transcript.pdf", { type: "application/pdf" });
    const fd = new FormData();
    fd.set("file", pdf);
    const up = await forms.uploadRequestAttachment(fd);
    expect(up.ok).toBe(true);
    const ref = (up as { file: { id: string } }).file;
    const s = await store.readState();
    expect(s.files[ref.id].private).toBe(true);
    const fake = new File([Buffer.from("not a pdf at all")], "x.pdf", { type: "application/pdf" });
    const fd2 = new FormData();
    fd2.set("file", fake);
    expect(await forms.uploadRequestAttachment(fd2)).toMatchObject({ ok: false, error: "file_content" });
    as("demo-teaching_assistant");
    // Someone else's file id cannot be attached.
    const data = { f1: "AI Research Lab", f2: "Projector broken", f3: "Minor", f4: { kind: "attachment" as const, id: ref.id, name: "t.pdf", size: 10, type: "application/pdf" } };
    expect(await forms.submitFormRequest({ templateId: "ft-06", data })).toMatchObject({ ok: false, error: "attachment_not_yours" });
    as("demo-student");
    const ok = await forms.submitFormRequest({ templateId: "ft-06", data });
    expect(ok.ok).toBe(true);
  });
});

/* ------------------------------------------------------------------------ */
describe("surveys (server actions, demo store)", () => {
  it("My Surveys lists only assigned surveys with the personal status", async () => {
    as("demo-student");
    const r = await surveys.listMySurveys();
    expect(r.ok).toBe(true);
    const list = (r as { data: { id: string; status: string }[] }).data;
    expect(list.map((x) => x.id).sort()).toEqual(["sv-01", "sv-03", "sv-06"]);
    expect(list.find((x) => x.id === "sv-03")?.status).toBe("closed");
    expect(list.find((x) => x.id === "sv-01")?.status).toBe("not_started");
  });
  it("students cannot open management data", async () => {
    as("demo-student");
    expect(await surveys.getSurveyResults("sv-01")).toMatchObject({ ok: false, code: "forbidden" });
    expect(await surveys.exportSurveyResults("sv-01", "en")).toMatchObject({ ok: false, code: "forbidden" });
    expect(await surveys.getMySurvey("sv-08")).toMatchObject({ ok: false, code: "not_found" }); // AI students only
    expect(await surveys.getMySurvey("sv-07")).toMatchObject({ ok: false, code: "not_found" }); // draft
    expect(ids(await records.demoList(acting!, "surveys"))).toEqual(["sv-01", "sv-03", "sv-06"]);
  });
  it("answers are validated, saved as progress, then submitted exactly once", async () => {
    as("demo-student");
    expect(await surveys.saveMyResponse("sv-01", { q2: 9 }, false)).toMatchObject({ ok: false, code: "validation" });
    expect(await surveys.saveMyResponse("sv-01", { q1: "q1-o1" }, false)).toMatchObject({ ok: true, data: { status: "in_progress" } });
    expect((await surveys.listMySurveys() as { data: { id: string; status: string }[] }).data.find((x) => x.id === "sv-01")?.status).toBe("in_progress");
    const missing = await surveys.saveMyResponse("sv-01", { q1: "q1-o1" }, true);
    expect(missing).toMatchObject({ ok: false, code: "validation" });
    const full = { q1: "q1-o2", q2: 4, q3: 5, q4: "q4-o1", q5: ["q5-o1"], q6: 6, q7: true, q8: "" };
    expect(await surveys.saveMyResponse("sv-01", full, true)).toMatchObject({ ok: true, data: { status: "submitted" } });
    expect(await surveys.saveMyResponse("sv-01", full, true)).toMatchObject({ ok: false, code: "conflict" });
    expect(await surveys.saveMyResponse("sv-03", { q1: 3 }, true)).toMatchObject({ ok: false, code: "forbidden" }); // closed
    const detail = await surveys.getMySurvey("sv-01");
    expect(detail.ok && detail.data.status).toBe("submitted");
    expect(detail.ok && detail.data.answers.q2).toBe(4);
  });
  it("responses are not readable through the generic record list", async () => {
    const r = await records.demoList(as("demo-quality_manager")!, "survey_responses");
    expect(rows(r).length).toBe(0);
    as("demo-student");
    expect(await recordActions.createRecord("survey_responses", { surveyId: "sv-06", answers: {} })).toMatchObject({ ok: false, code: "forbidden" });
  });
  it("managers get aggregates and a CSV without identities", async () => {
    as("demo-quality_manager");
    const r = await surveys.getSurveyResults("sv-01");
    expect(r.ok).toBe(true);
    const data = (r as { data: { submitted: number; questions: { id: string }[] } }).data;
    expect(data.submitted).toBe(19); // 18 illustrative + the student's submission
    expect(data.questions.length).toBe(8);
    const csv = await surveys.exportSurveyResults("sv-01", "ar");
    expect(csv.ok).toBe(true);
    const text = (csv as { data: { csv: string } }).data.csv;
    expect(text.split("\n").length).toBe(20);
    expect(text).not.toMatch(/demo-student|demo-respondent/);
  });
});

/* ------------------------------------------------------------------------ */
describe("Dean's Message — 'Our Leadership Commitments'", () => {
  it("is hidden while it has no approved content and shown (renamed) once it has", async () => {
    const React = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { PageSection } = await import("@/components/site/page-sections");
    const { buildIllustrativeCollections } = await import("@/content/illustrative");
    const dean = buildIllustrativeCollections().pages.find((p) => p.slug === "dean-message")!;
    const sec = (dean.sections as Record<string, unknown>[]).find((s) => s.key === "priorities")!;
    expect(sec.title_en).toBe("Our Leadership Commitments");
    expect(sec.title_ar).toBe("التزاماتنا القيادية");
    expect(renderToStaticMarkup(React.createElement(PageSection, { s: sec, lang: "en" }))).toBe("");
    const approved = { ...sec, pending: false, items: [{ en: "Commitment approved by the Dean's office", ar: "التزام معتمد" }] };
    const html = renderToStaticMarkup(React.createElement(PageSection, { s: approved, lang: "en" }));
    expect(html).toContain("Our Leadership Commitments");
    expect(html).toContain("Commitment approved by the Dean");
    // The message section is never shown while it is not approved (no fabricated message).
    const msg = (dean.sections as Record<string, unknown>[]).find((s) => s.key === "message")!;
    expect(renderToStaticMarkup(React.createElement(PageSection, { s: msg, lang: "en" }))).toBe("");
  });
});
