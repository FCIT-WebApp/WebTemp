"use server";

import { z } from "zod";
import { getActingUser, userCan, type SessionUser } from "@/server/auth";
import { surveyAssigned, surveyWindow, type EligibilityContext } from "@/lib/eligibility";
import {
  aggregate, resultsCsv, validateAnswers, type Answers, type MySurveyStatus, type SurveyQuestion, type SurveyResults,
} from "@/lib/surveys";

/* ============================================================================
 * Surveys (V3.2 corrections)
 *  Respondents: listMySurveys / getMySurvey / saveMyResponse — only surveys
 *  assigned to them (audience rules), only their own answers, one submission
 *  unless the survey allows several, only while the survey is open.
 *  Management (surveys:view): getSurveyResults / exportSurveyResults —
 *  aggregates and CSV without respondent identities.
 * Live mode: RLS on surveys/survey_responses, the survey_response_guard
 * trigger and the survey_results()/survey_monitoring() functions enforce the
 * same rules in PostgreSQL.
 * ==========================================================================*/

type Item = Record<string, unknown>;
export type SurveyActionResult<T> = { ok: true; data: T } | { ok: false; code: "auth" | "forbidden" | "validation" | "not_found" | "conflict" | "config" | "db"; error: string; fields?: Record<string, string> };

export type MySurvey = {
  id: string; title: Item; description: Item | null; category: string | null; estimatedMinutes: number | null;
  opensAt: string | null; closesAt: string | null; status: MySurveyStatus; questions: number; submittedAt: string | null;
};
export type MySurveyDetail = MySurvey & { questionList: SurveyQuestion[]; answers: Answers; allowMultiple: boolean; anonymous: boolean };

const idSchema = z.string().regex(/^[A-Za-z0-9_.:-]{1,128}$/);

function myStatus(s: Item, own: Item[], now = new Date()): MySurveyStatus {
  const w = surveyWindow(s, now);
  const submitted = own.find((r) => r.status === "submitted");
  const progress = own.find((r) => r.status === "in_progress");
  if (submitted && !s.allowMultiple) return "submitted";
  if (w === "closed") return submitted ? "submitted" : "closed";
  if (w === "upcoming") return "upcoming";
  return progress ? "in_progress" : submitted ? "submitted" : "not_started";
}

function summary(s: Item, own: Item[]): MySurvey {
  return {
    id: String(s.id), title: s.title as Item, description: (s.description as Item) ?? null, category: (s.category as string) ?? null,
    estimatedMinutes: (s.estimatedMinutes as number) ?? null, opensAt: (s.opensAt as string) ?? null, closesAt: (s.closesAt as string) ?? null,
    status: myStatus(s, own), questions: Array.isArray(s.questions) ? s.questions.length : 0,
    submittedAt: (own.find((r) => r.status === "submitted")?.submittedAt as string) ?? null,
  };
}

/* ---------------- data access (demo store or Supabase with the user's session) ---------------- */

async function loadContext(user: SessionUser): Promise<{ surveys: Item[]; own: Item[]; ctx: EligibilityContext } | { error: SurveyActionResult<never> }> {
  const { readState } = await import("@/server/demo/store");
  const { demoEligibility } = await import("@/server/demo/records");
  const s = await readState();
  const ctx = demoEligibility(user, s);
  return {
    ctx,
    surveys: (s.data.surveys ?? []).filter((x) => !x.archived),
    own: (s.data.survey_responses ?? []).filter((r) => r.respondentId === user.id),
  };
}

/** Surveys assigned to the signed-in user, with their personal status. */
export async function listMySurveys(): Promise<SurveyActionResult<MySurvey[]>> {
  const user = await getActingUser();
  if (!user) return { ok: false, code: "auth", error: "Not signed in" };
  if (!userCan(user, "survey_responses", "create")) return { ok: false, code: "forbidden", error: "permission_denied:survey_responses:create" };
  const c = await loadContext(user);
  if ("error" in c) return c.error;
  const items = c.surveys
    .filter((s) => surveyAssigned(s, c.ctx))
    .map((s) => summary(s, c.own.filter((r) => r.surveyId === s.id)))
    .sort((a, b) => {
      const rank: Record<MySurveyStatus, number> = { in_progress: 0, not_started: 1, upcoming: 2, submitted: 3, closed: 4 };
      return rank[a.status] - rank[b.status] || String(a.closesAt ?? "").localeCompare(String(b.closesAt ?? ""));
    });
  return { ok: true, data: items };
}

/** One assigned survey with its questions and the user's saved answers. */
export async function getMySurvey(surveyId: string): Promise<SurveyActionResult<MySurveyDetail>> {
  if (!idSchema.safeParse(surveyId).success) return { ok: false, code: "validation", error: "invalid id" };
  const user = await getActingUser();
  if (!user) return { ok: false, code: "auth", error: "Not signed in" };
  if (!userCan(user, "survey_responses", "create")) return { ok: false, code: "forbidden", error: "permission_denied:survey_responses:create" };
  const c = await loadContext(user);
  if ("error" in c) return c.error;
  const s = c.surveys.find((x) => x.id === surveyId);
  if (!s || !surveyAssigned(s, c.ctx)) return { ok: false, code: "not_found", error: "survey_not_assigned" };
  const own = c.own.filter((r) => r.surveyId === s.id);
  const current = own.find((r) => r.status === "in_progress") ?? own.find((r) => r.status === "submitted");
  return {
    ok: true,
    data: {
      ...summary(s, own), questionList: (s.questions as SurveyQuestion[]) ?? [], answers: (current?.answers as Answers) ?? {},
      allowMultiple: !!s.allowMultiple, anonymous: s.anonymous !== false,
    },
  };
}

const answersSchema = z.record(z.string().regex(/^[A-Za-z0-9_-]{1,40}$/), z.union([z.string().max(5000), z.number(), z.boolean(), z.array(z.string().max(40)).max(50), z.null()]));

/** Save answers (draft) or submit them. */
export async function saveMyResponse(surveyId: string, rawAnswers: Answers, submit: boolean): Promise<SurveyActionResult<{ status: "in_progress" | "submitted"; submittedAt: string | null }>> {
  if (!idSchema.safeParse(surveyId).success) return { ok: false, code: "validation", error: "invalid id" };
  const parsed = answersSchema.safeParse(rawAnswers);
  if (!parsed.success) return { ok: false, code: "validation", error: "invalid answers" };
  const answers = parsed.data as Answers;
  const user = await getActingUser();
  if (!user) return { ok: false, code: "auth", error: "Not signed in" };
  if (!userCan(user, "survey_responses", "create")) return { ok: false, code: "forbidden", error: "permission_denied:survey_responses:create" };
  const c = await loadContext(user);
  if ("error" in c) return c.error;
  const s = c.surveys.find((x) => x.id === surveyId);
  if (!s || !surveyAssigned(s, c.ctx)) return { ok: false, code: "not_found", error: "survey_not_assigned" };
  if (String(s.status) !== "published" || surveyWindow(s) !== "open") return { ok: false, code: "forbidden", error: "survey_not_open" };
  const fieldErrors = validateAnswers((s.questions as SurveyQuestion[]) ?? [], answers, { submit });
  if (Object.keys(fieldErrors).length) return { ok: false, code: "validation", error: "answers_invalid", fields: fieldErrors };
  const own = c.own.filter((r) => r.surveyId === s.id);
  const draft = own.find((r) => r.status === "in_progress");
  if (!draft && own.some((r) => r.status === "submitted") && !s.allowMultiple) return { ok: false, code: "conflict", error: "already_submitted" };
  const now = new Date().toISOString();
  const status = submit ? "submitted" as const : "in_progress" as const;

  const { mutate, newId } = await import("@/server/demo/store");
  return mutate((st) => {
    const list = (st.data.survey_responses ??= []);
    const mine = list.filter((r) => r.surveyId === surveyId && r.respondentId === user.id);
    const open = mine.find((r) => r.status === "in_progress");
    if (!open && mine.some((r) => r.status === "submitted") && !s.allowMultiple) return { ok: false as const, code: "conflict" as const, error: "already_submitted" };
    if (open) Object.assign(open, { answers, status, submittedAt: submit ? now : null, updatedAt: now });
    else list.push({ id: newId("svr"), surveyId, respondentId: user.id, role: user.role, answers, status, startedAt: now, submittedAt: submit ? now : null, updatedAt: now });
    st.audit.unshift({ id: newId("audit"), occurred_at: now, actor_id: user.id, actor_email: user.email, actor_role: user.role, action: submit ? "submit" : "edit", entity: "survey_responses", record_id: surveyId, summary: submit ? "Survey response submitted" : "Survey response saved", changes: null });
    return { ok: true as const, data: { status, submittedAt: submit ? now : null } };
  });
}

/* ---------------- management ---------------- */

async function resultRows(_user: SessionUser, surveyId: string): Promise<{ survey: Item; rows: { answers: Answers; submittedAt: string | null }[]; inProgress: number; assigned: number | null } | SurveyActionResult<never>> {
  const { readState } = await import("@/server/demo/store");
  const s = await readState();
  const survey = (s.data.surveys ?? []).find((x) => x.id === surveyId);
  if (!survey) return { ok: false, code: "not_found", error: "survey not found" };
  const all = (s.data.survey_responses ?? []).filter((r) => r.surveyId === surveyId);
  return {
    survey,
    rows: all.filter((r) => r.status === "submitted").map((r) => ({ answers: r.answers as Answers, submittedAt: (r.submittedAt as string) ?? null })),
    inProgress: all.filter((r) => r.status === "in_progress").length,
    assigned: null,
  };
}

/** Aggregated results of one survey (management only; no identities). */
export async function getSurveyResults(surveyId: string): Promise<SurveyActionResult<SurveyResults>> {
  if (!idSchema.safeParse(surveyId).success) return { ok: false, code: "validation", error: "invalid id" };
  const user = await getActingUser();
  if (!user) return { ok: false, code: "auth", error: "Not signed in" };
  if (!userCan(user, "surveys", "view")) return { ok: false, code: "forbidden", error: "permission_denied:surveys:view" };
  const r = await resultRows(user, surveyId);
  if ("ok" in r) return r;
  return {
    ok: true,
    data: {
      surveyId, submitted: r.rows.length, inProgress: r.inProgress, assigned: r.assigned,
      questions: aggregate((r.survey.questions as SurveyQuestion[]) ?? [], r.rows.map((x) => x.answers)),
    },
  };
}

/** CSV export of submitted answers (requires surveys:export). */
export async function exportSurveyResults(surveyId: string, lang: "en" | "ar"): Promise<SurveyActionResult<{ filename: string; csv: string }>> {
  if (!idSchema.safeParse(surveyId).success) return { ok: false, code: "validation", error: "invalid id" };
  const user = await getActingUser();
  if (!user) return { ok: false, code: "auth", error: "Not signed in" };
  if (!userCan(user, "surveys", "export")) return { ok: false, code: "forbidden", error: "permission_denied:surveys:export" };
  const r = await resultRows(user, surveyId);
  if ("ok" in r) return r;
  const code = String(r.survey.code ?? surveyId).replace(/[^A-Za-z0-9-]/g, "");
  return { ok: true, data: { filename: `survey-${code}-results.csv`, csv: "﻿" + resultsCsv((r.survey.questions as SurveyQuestion[]) ?? [], r.rows, lang === "ar" ? "ar" : "en") } };
}
