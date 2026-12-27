/**
 * Field validation for website content, applied by the server actions in
 * BOTH data modes before any write (live mode additionally has database
 * check constraints). Prevents broken or unsafe links from being published.
 */
const HTTPS = /^https:\/\/[^\s<>"']+$/;
const LOCAL = /^\/(?!\/)[A-Za-z0-9/_.~%-]*$/;
const DOI = /^10\.\d{4,9}\/\S+$/;
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,118}[a-z0-9])?$/;

import { validateQuestions } from "./surveys";
import { ROLES } from "./permissions/matrix";

const ROLE_KEYS = new Set(ROLES.map((r) => r.key as string));
const DATE = /^\d{4}-\d{2}-\d{2}/;

/** Audience rules of form templates and surveys. */
function audienceIssues(a: unknown): ValidationIssue[] {
  if (a == null) return [];
  if (typeof a !== "object" || Array.isArray(a)) return [{ field: "audience", message: "invalid audience" }];
  const x = a as Record<string, unknown>;
  const out: ValidationIssue[] = [];
  const list = (k: string) => x[k] == null || (Array.isArray(x[k]) && (x[k] as unknown[]).every((v) => typeof v === "string" && v.length <= 64));
  for (const k of ["roles", "departments", "programmes", "studentIds"]) if (!list(k)) out.push({ field: `audience.${k}`, message: "must be a list" });
  if (Array.isArray(x.roles) && (x.roles as string[]).some((r) => !ROLE_KEYS.has(r))) out.push({ field: "audience.roles", message: "unknown role" });
  if (x.levels != null && !(Array.isArray(x.levels) && (x.levels as unknown[]).every((n) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 6))) {
    out.push({ field: "audience.levels", message: "levels are whole numbers 1–6" });
  }
  if (x.academicYear && !/^\d{4}\/\d{4}$/.test(String(x.academicYear))) out.push({ field: "audience.academicYear", message: "use the form 2026/2027" });
  return out;
}

const LINK_FIELDS = ["url", "scholarUrl", "pdfUrl", "website", "registrationUrl", "ctaHref", "link", "guideUrl"];

export type ValidationIssue = { field: string; message: string };

function linkOk(v: unknown, allowLocal: boolean) {
  if (v == null || v === "") return true;
  if (typeof v !== "string") return false;
  return HTTPS.test(v) || (allowLocal && LOCAL.test(v));
}

export function validateContent(key: string, v: Record<string, unknown>): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  for (const f of LINK_FIELDS) {
    if (!(f in v)) continue;
    const allowLocal = f === "ctaHref" || f === "link";
    if (!linkOk(v[f], allowLocal)) out.push({ field: f, message: allowLocal ? "must be an https:// address or a site path" : "must be an https:// address" });
  }
  if ("scholarUrl" in v && typeof v.scholarUrl === "string" && v.scholarUrl && !/^https:\/\/scholar\.google\.[a-z.]+\//.test(v.scholarUrl)) {
    out.push({ field: "scholarUrl", message: "must be a Google Scholar address" });
  }
  if ("doi" in v && v.doi != null && v.doi !== "" && !(typeof v.doi === "string" && DOI.test(v.doi.trim()))) {
    out.push({ field: "doi", message: "must look like 10.xxxx/… (a registered DOI)" });
  }
  if ("slug" in v && v.slug != null && v.slug !== "" && !(typeof v.slug === "string" && SLUG.test(v.slug))) {
    out.push({ field: "slug", message: "use lower-case letters, digits and hyphens" });
  }
  if ("year" in v && v.year != null && v.year !== "" && !(Number(v.year) >= 1950 && Number(v.year) <= 2100)) {
    out.push({ field: "year", message: "must be between 1950 and 2100" });
  }
  for (const f of ["pdf", "file"]) {
    const doc = v[f] as { url?: unknown } | null | undefined;
    if (doc && typeof doc === "object" && !linkOk(doc.url, true)) out.push({ field: f, message: "file link must be an uploaded file or https:// address" });
  }
  if (Array.isArray(v.media)) {
    v.media.forEach((m, i) => {
      const x = (m ?? {}) as { type?: string; url?: unknown; alt?: { en?: string } };
      if (!["image", "video", "embed"].includes(String(x.type))) out.push({ field: `media.${i}`, message: "unknown media type" });
      else if (!x.url || !linkOk(x.url, true)) out.push({ field: `media.${i}`, message: "media link must be an uploaded file or https:// address" });
      else if (x.type === "image" && !String(x.alt?.en ?? "").trim()) out.push({ field: `media.${i}`, message: "images need alternative text (English)" });
    });
  }
  if (key === "form_templates" || key === "surveys") {
    out.push(...audienceIssues(v.audience));
    const from = key === "surveys" ? v.opensAt : v.availableFrom;
    const until = key === "surveys" ? v.closesAt : v.availableUntil;
    for (const [f, d] of [["from", from], ["until", until]] as const) {
      if (d != null && d !== "" && (typeof d !== "string" || !DATE.test(d) || Number.isNaN(Date.parse(d)))) out.push({ field: f, message: "invalid date" });
    }
    if (typeof from === "string" && typeof until === "string" && from && until && Date.parse(until) < Date.parse(from)) {
      out.push({ field: "dates", message: "the closing date is before the opening date" });
    }
    if (v.status != null && !(key === "surveys" ? ["draft", "published", "closed", "archived"] : ["draft", "published", "archived"]).includes(String(v.status))) {
      out.push({ field: "status", message: "unknown status" });
    }
  }
  if (key === "surveys" && "questions" in v) {
    for (const m of validateQuestions(v.questions, { forPublish: v.status === "published" })) out.push({ field: "questions", message: m });
  }
  if (key === "form_templates" && "fields" in v) {
    if (!Array.isArray(v.fields)) out.push({ field: "fields", message: "must be a list" });
    else (v.fields as Record<string, unknown>[]).forEach((fl, i) => {
      const lab = fl?.label as { en?: string } | undefined;
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(String(fl?.id ?? ""))) out.push({ field: `fields.${i}`, message: "invalid field id" });
      if (!["text", "textarea", "select", "date", "number", "file"].includes(String(fl?.type))) out.push({ field: `fields.${i}`, message: "unknown field type" });
      if (!String(lab?.en ?? "").trim()) out.push({ field: `fields.${i}`, message: "English label is required" });
      if (fl?.type === "select" && !(Array.isArray(fl.options) && fl.options.length >= 1)) out.push({ field: `fields.${i}`, message: "a dropdown needs options" });
    });
  }
  if (key === "academic_documents" && "academicYear" in v && v.academicYear && !/^\d{4}\/\d{4}$/.test(String(v.academicYear))) {
    out.push({ field: "academicYear", message: "use the form 2026/2027" });
  }
  return out;
}
