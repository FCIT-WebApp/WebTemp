/**
 * Survey model (V3.2 corrections): structured, bilingual questions stored as
 * JSON, answer validation and result aggregation. Pure functions used by the
 * builder, the respondent page, the server actions (demo and live) and the
 * unit tests. PostgreSQL mirrors the essential checks in
 * survey_questions_valid() and survey_answers_valid().
 */
import type { LText } from "./i18n-core";

export const QUESTION_TYPES = [
  "short_text", "long_text", "single_choice", "multi_choice", "dropdown",
  "rating", "likert", "yes_no", "number", "date",
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUESTION_TYPE_LABELS: Record<QuestionType, LText> = {
  short_text: { en: "Short text", ar: "نص قصير" },
  long_text: { en: "Long text", ar: "نص طويل" },
  single_choice: { en: "Single choice", ar: "اختيار واحد" },
  multi_choice: { en: "Multiple choice", ar: "اختيار متعدد" },
  dropdown: { en: "Dropdown", ar: "قائمة منسدلة" },
  rating: { en: "Rating scale", ar: "مقياس تقييم" },
  likert: { en: "Likert scale", ar: "مقياس ليكرت" },
  yes_no: { en: "Yes / No", ar: "نعم / لا" },
  number: { en: "Number", ar: "رقم" },
  date: { en: "Date", ar: "تاريخ" },
};

export const CHOICE_TYPES: QuestionType[] = ["single_choice", "multi_choice", "dropdown"];

export const LIKERT_LABELS: LText[] = [
  { en: "Strongly disagree", ar: "غير موافق بشدة" },
  { en: "Disagree", ar: "غير موافق" },
  { en: "Neutral", ar: "محايد" },
  { en: "Agree", ar: "موافق" },
  { en: "Strongly agree", ar: "موافق بشدة" },
];

export type SurveyOption = { id: string; label: LText };
export type SurveyQuestion = {
  id: string;
  type: QuestionType;
  title: LText;
  description?: LText;
  required: boolean;
  options?: SurveyOption[];
  scale?: { min: number; max: number; minLabel?: LText; maxLabel?: LText };
  number?: { min?: number | null; max?: number | null };
};
export type AnswerValue = string | number | boolean | string[] | null;
export type Answers = Record<string, AnswerValue>;

export type SurveyStatus = "draft" | "published" | "closed" | "archived";
/** Respondent-facing status. */
export type MySurveyStatus = "not_started" | "in_progress" | "submitted" | "closed" | "upcoming";

const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
const filled = (t?: LText | null) => !!t && typeof t.en === "string" && t.en.trim().length > 0;

export function scaleOf(q: SurveyQuestion): { min: number; max: number } {
  if (q.type === "likert") return { min: 1, max: 5 };
  return { min: q.scale?.min ?? 1, max: q.scale?.max ?? 5 };
}

/** Structural validation of a survey definition. Returns error messages (empty = valid). */
export function validateQuestions(questions: unknown, opts: { forPublish?: boolean } = {}): string[] {
  const errs: string[] = [];
  if (!Array.isArray(questions)) return ["questions: must be a list"];
  if (opts.forPublish && questions.length === 0) errs.push("questions: add at least one question before publishing");
  const ids = new Set<string>();
  questions.forEach((raw, i) => {
    const q = raw as SurveyQuestion;
    const at = `question ${i + 1}`;
    if (!q || typeof q !== "object") { errs.push(`${at}: invalid`); return; }
    if (!ID_RE.test(String(q.id ?? ""))) errs.push(`${at}: invalid id`);
    if (ids.has(q.id)) errs.push(`${at}: duplicate id`);
    ids.add(q.id);
    if (!(QUESTION_TYPES as readonly string[]).includes(q.type)) errs.push(`${at}: unknown type`);
    if (!filled(q.title)) errs.push(`${at}: English title is required`);
    if (opts.forPublish && !(q.title?.ar ?? "").trim()) errs.push(`${at}: Arabic title is required before publishing`);
    if (CHOICE_TYPES.includes(q.type)) {
      const o = q.options ?? [];
      if (o.length < 2) errs.push(`${at}: at least two options`);
      const oid = new Set<string>();
      o.forEach((x, j) => {
        if (!ID_RE.test(String(x?.id ?? "")) || oid.has(x.id)) errs.push(`${at}: option ${j + 1} has an invalid id`);
        oid.add(x?.id);
        if (!filled(x?.label)) errs.push(`${at}: option ${j + 1} needs an English label`);
        if (opts.forPublish && !(x?.label?.ar ?? "").trim()) errs.push(`${at}: option ${j + 1} needs an Arabic label`);
      });
    }
    if (q.type === "rating") {
      const { min, max } = scaleOf(q);
      if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max > 10 || max - min < 1) errs.push(`${at}: rating scale must be whole numbers between 0 and 10`);
    }
    if (q.type === "number" && q.number && q.number.min != null && q.number.max != null && Number(q.number.max) < Number(q.number.min)) {
      errs.push(`${at}: maximum is smaller than minimum`);
    }
  });
  return errs;
}

const isEmpty = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);

/**
 * Validate answers against the questions. Types and option ids are always
 * checked; required questions only when submitting.
 */
export function validateAnswers(questions: SurveyQuestion[], answers: Answers, opts: { submit: boolean }): Record<string, string> {
  const errs: Record<string, string> = {};
  const byId = new Map(questions.map((q) => [q.id, q]));
  for (const k of Object.keys(answers ?? {})) if (!byId.has(k)) errs[k] = "unknown_question";
  for (const q of questions) {
    const v = answers?.[q.id];
    if (isEmpty(v)) {
      if (opts.submit && q.required) errs[q.id] = "required";
      continue;
    }
    switch (q.type) {
      case "short_text": if (typeof v !== "string" || v.length > 500) errs[q.id] = "invalid_text"; break;
      case "long_text": if (typeof v !== "string" || v.length > 5000) errs[q.id] = "invalid_text"; break;
      case "single_choice": case "dropdown":
        if (typeof v !== "string" || !(q.options ?? []).some((o) => o.id === v)) errs[q.id] = "invalid_option"; break;
      case "multi_choice":
        if (!Array.isArray(v) || v.some((x) => !(q.options ?? []).some((o) => o.id === x)) || new Set(v).size !== v.length) errs[q.id] = "invalid_option"; break;
      case "rating": case "likert": {
        const { min, max } = scaleOf(q);
        if (typeof v !== "number" || !Number.isInteger(v) || v < min || v > max) errs[q.id] = "out_of_range"; break;
      }
      case "yes_no": if (typeof v !== "boolean") errs[q.id] = "invalid_value"; break;
      case "number":
        if (typeof v !== "number" || !Number.isFinite(v)
          || (q.number?.min != null && v < Number(q.number.min)) || (q.number?.max != null && v > Number(q.number.max))) errs[q.id] = "out_of_range";
        break;
      case "date": if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) errs[q.id] = "invalid_date"; break;
    }
  }
  return errs;
}

/* ---------------------------------------------------------------------------
 * Results (management only; never includes respondent identities)
 * -------------------------------------------------------------------------*/

export type QuestionResult =
  | { id: string; type: QuestionType; title: LText; answered: number; kind: "choice"; counts: { option: SurveyOption; count: number }[] }
  | { id: string; type: QuestionType; title: LText; answered: number; kind: "scale"; mean: number | null; distribution: { value: number; count: number }[]; min: number; max: number }
  | { id: string; type: QuestionType; title: LText; answered: number; kind: "yes_no"; yes: number; no: number }
  | { id: string; type: QuestionType; title: LText; answered: number; kind: "number"; mean: number | null; min: number | null; max: number | null }
  | { id: string; type: QuestionType; title: LText; answered: number; kind: "text"; samples: string[] };

export type SurveyResults = {
  surveyId: string;
  submitted: number;
  inProgress: number;
  assigned: number | null;
  questions: QuestionResult[];
};

export function aggregate(questions: SurveyQuestion[], answers: Answers[]): QuestionResult[] {
  return questions.map((q) => {
    const vals = answers.map((a) => a?.[q.id]).filter((v) => !isEmpty(v));
    const base = { id: q.id, type: q.type, title: q.title, answered: vals.length };
    if (CHOICE_TYPES.includes(q.type)) {
      const counts = (q.options ?? []).map((o) => ({
        option: o,
        count: vals.filter((v) => (Array.isArray(v) ? v.includes(o.id) : v === o.id)).length,
      }));
      return { ...base, kind: "choice" as const, counts };
    }
    if (q.type === "rating" || q.type === "likert") {
      const { min, max } = scaleOf(q);
      const nums = vals.filter((v): v is number => typeof v === "number");
      const distribution = Array.from({ length: max - min + 1 }, (_, i) => ({ value: min + i, count: nums.filter((n) => n === min + i).length }));
      return { ...base, kind: "scale" as const, mean: nums.length ? Math.round((nums.reduce((s, n) => s + n, 0) / nums.length) * 100) / 100 : null, distribution, min, max };
    }
    if (q.type === "yes_no") {
      return { ...base, kind: "yes_no" as const, yes: vals.filter((v) => v === true).length, no: vals.filter((v) => v === false).length };
    }
    if (q.type === "number") {
      const nums = vals.filter((v): v is number => typeof v === "number");
      return {
        ...base, kind: "number" as const,
        mean: nums.length ? Math.round((nums.reduce((s, n) => s + n, 0) / nums.length) * 100) / 100 : null,
        min: nums.length ? Math.min(...nums) : null, max: nums.length ? Math.max(...nums) : null,
      };
    }
    // Text and dates: the latest answers, without any identity.
    return { ...base, kind: "text" as const, samples: vals.map(String).slice(-20).reverse() };
  });
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : Array.isArray(v) ? v.join("; ") : String(v);
  // Neutralise spreadsheet formulas.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** CSV export of submitted answers (one row per response, no identities). */
export function resultsCsv(questions: SurveyQuestion[], rows: { answers: Answers; submittedAt: string | null }[], lang: "en" | "ar" = "en"): string {
  const label = (q: SurveyQuestion, v: AnswerValue) => {
    if (CHOICE_TYPES.includes(q.type)) {
      const ids = Array.isArray(v) ? v : v ? [String(v)] : [];
      return ids.map((id) => q.options?.find((o) => o.id === id)?.label[lang] ?? id).join("; ");
    }
    if (q.type === "yes_no" && typeof v === "boolean") return v ? (lang === "ar" ? "نعم" : "Yes") : (lang === "ar" ? "لا" : "No");
    return v;
  };
  const header = [lang === "ar" ? "تاريخ الإرسال" : "Submitted at", ...questions.map((q) => q.title[lang] || q.title.en)];
  const lines = [header.map(csvCell).join(",")];
  for (const r of rows) lines.push([r.submittedAt ?? "", ...questions.map((q) => label(q, r.answers?.[q.id] ?? null))].map(csvCell).join(","));
  return lines.join("\n");
}
