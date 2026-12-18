/**
 * Audience & eligibility rules for form templates and surveys (V3.2
 * corrections). Pure functions shared by the server (demo store, server
 * actions) and mirrored by the PostgreSQL functions form_available() and
 * survey_eligible() in live mode. The UI never decides on its own.
 */

export type Audience = {
  /** Roles that may use it. Empty = every signed-in role. */
  roles?: string[];
  /** Department ids (short or "dept-" form). Empty = all departments. */
  departments?: string[];
  /** Student-only restrictions. Empty = all students. */
  programmes?: string[];
  levels?: number[];
  /** Specific students (student record ids). Empty = no individual list. */
  studentIds?: string[];
  /** Academic year in the form 2026/2027 (optional). */
  academicYear?: string | null;
};

export type EligibilityContext = {
  role: string;
  departmentId: string | null;
  student?: { id: string; programId?: string | null; level?: number | null; departmentId?: string | null } | null;
  now?: Date;
};

const norm = (v: string | null | undefined) => (v ? v.replace(/^dept-/, "") : null);

/** Academic year of a date: September → August (e.g. Dec 2026 → 2026/2027). */
export function academicYearOf(d: Date = new Date()): string {
  const y = d.getUTCFullYear();
  const start = d.getUTCMonth() >= 8 ? y : y - 1;
  return `${start}/${start + 1}`;
}

export function audienceMatches(a: Audience | null | undefined, ctx: EligibilityContext): boolean {
  const aud = a ?? {};
  if (aud.roles?.length && !aud.roles.includes(ctx.role)) return false;
  const dept = norm(ctx.role === "student" ? ctx.student?.departmentId ?? ctx.departmentId : ctx.departmentId);
  if (aud.departments?.length && !aud.departments.map(norm).includes(dept)) return false;
  if (aud.academicYear && aud.academicYear !== academicYearOf(ctx.now)) return false;
  if (ctx.role === "student") {
    const s = ctx.student;
    if (aud.studentIds?.length && !(s && aud.studentIds.includes(s.id))) return false;
    if (aud.programmes?.length && !(s?.programId && aud.programmes.includes(s.programId))) return false;
    if (aud.levels?.length && !(s?.level != null && aud.levels.includes(Number(s.level)))) return false;
  } else if (aud.studentIds?.length && !aud.roles?.length) {
    // A survey sent to named students only is not for staff roles.
    return false;
  }
  return true;
}

const inWindow = (from: unknown, until: unknown, now: Date) => {
  const t = now.getTime();
  if (typeof from === "string" && from && Date.parse(from) > t) return false;
  if (typeof until === "string" && until && Date.parse(until.length === 10 ? `${until}T23:59:59Z` : until) < t) return false;
  return true;
};

/** A form template can be used now by this user. */
export function formAvailable(t: Record<string, unknown>, ctx: EligibilityContext): boolean {
  const status = String(t.status ?? "");
  if (!(status === "published" || status === "active")) return false;
  if (t.archived) return false;
  if (!inWindow(t.availableFrom, t.availableUntil, ctx.now ?? new Date())) return false;
  return audienceMatches(t.audience as Audience, ctx);
}

export type SurveyWindow = "upcoming" | "open" | "closed";
export function surveyWindow(s: Record<string, unknown>, now: Date = new Date()): SurveyWindow {
  if (String(s.status) === "closed" || String(s.status) === "archived") return "closed";
  if (typeof s.opensAt === "string" && s.opensAt && Date.parse(s.opensAt) > now.getTime()) return "upcoming";
  if (typeof s.closesAt === "string" && s.closesAt && Date.parse(s.closesAt.length === 10 ? `${s.closesAt}T23:59:59Z` : s.closesAt) < now.getTime()) return "closed";
  return "open";
}

/** A survey is assigned to this user (published or closed; drafts never). */
export function surveyAssigned(s: Record<string, unknown>, ctx: EligibilityContext): boolean {
  const status = String(s.status ?? "");
  if (!(status === "published" || status === "closed")) return false;
  if (s.archived) return false;
  return audienceMatches(s.audience as Audience, ctx);
}
