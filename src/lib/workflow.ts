/* ============================================================================
 * Workflow rules (isomorphic, dependency-free)
 * ----------------------------------------------------------------------------
 * These tables MIRROR the database triggers:
 *   content_workflow_guard()   supabase/migrations/20261210090200_cms.sql
 *   evidence_workflow_guard()  supabase/migrations/20261210090300_quality.sql
 * The UI uses them to offer only valid actions; the database remains the
 * authority. tests/unit/workflow.test.ts keeps both in sync.
 * ==========================================================================*/

import type { Action } from "./permissions/matrix";

export type ContentStatus = "draft" | "under_review" | "approved" | "published" | "archived";
export type EvidenceStatus = "pending_submission" | "submitted" | "under_review" | "revision_required" | "approved";

export type Transition<S extends string> = {
  from: S;
  to: S;
  /** Every listed permission is required. */
  requires: Action[];
  /** Alternative: any one of these is enough (used for withdraw/return). */
  anyOf?: Action[];
  /** Audit action recorded for the change. */
  audit: "submit" | "approve" | "reject" | "publish" | "unpublish" | "archive" | "restore" | "edit";
  label: { en: string; ar: string };
  /** A comment is mandatory (returns / revision requests). */
  noteRequired?: boolean;
  /** Only the responsible person (evidence) may also perform it. */
  responsibleMayDo?: boolean;
};

export const CONTENT_TRANSITIONS: Transition<ContentStatus>[] = [
  { from: "draft", to: "under_review", requires: ["edit"], audit: "submit", label: { en: "Submit for review", ar: "إرسال للمراجعة" } },
  { from: "under_review", to: "approved", requires: ["approve"], audit: "approve", label: { en: "Approve", ar: "اعتماد" } },
  { from: "under_review", to: "published", requires: ["approve", "publish"], audit: "publish", label: { en: "Approve & publish", ar: "اعتماد ونشر" } },
  { from: "under_review", to: "draft", requires: [], anyOf: ["approve", "edit"], audit: "reject", label: { en: "Return to draft", ar: "إعادة إلى المسودة" }, noteRequired: true },
  { from: "approved", to: "published", requires: ["publish"], audit: "publish", label: { en: "Publish", ar: "نشر" } },
  { from: "approved", to: "draft", requires: ["approve"], audit: "reject", label: { en: "Reopen as draft", ar: "إعادة فتح كمسودة" } },
  { from: "published", to: "approved", requires: ["publish"], audit: "unpublish", label: { en: "Unpublish", ar: "إلغاء النشر" } },
  { from: "draft", to: "archived", requires: ["delete"], audit: "archive", label: { en: "Archive", ar: "أرشفة" } },
  { from: "under_review", to: "archived", requires: ["delete"], audit: "archive", label: { en: "Archive", ar: "أرشفة" } },
  { from: "approved", to: "archived", requires: ["delete"], audit: "archive", label: { en: "Archive", ar: "أرشفة" } },
  { from: "archived", to: "draft", requires: ["edit"], audit: "restore", label: { en: "Restore as draft", ar: "استرجاع كمسودة" } },
];

export const EVIDENCE_TRANSITIONS: Transition<EvidenceStatus>[] = [
  { from: "pending_submission", to: "submitted", requires: [], anyOf: ["edit"], responsibleMayDo: true, audit: "submit", label: { en: "Submit evidence", ar: "تقديم الدليل" } },
  { from: "revision_required", to: "submitted", requires: [], anyOf: ["edit"], responsibleMayDo: true, audit: "submit", label: { en: "Resubmit", ar: "إعادة التقديم" } },
  { from: "submitted", to: "pending_submission", requires: [], anyOf: ["edit"], responsibleMayDo: true, audit: "edit", label: { en: "Withdraw", ar: "سحب" } },
  { from: "submitted", to: "under_review", requires: ["approve"], audit: "edit", label: { en: "Start review", ar: "بدء المراجعة" } },
  { from: "under_review", to: "revision_required", requires: ["approve"], audit: "reject", label: { en: "Request revision", ar: "طلب تعديل" }, noteRequired: true },
  { from: "under_review", to: "approved", requires: ["approve"], audit: "approve", label: { en: "Approve", ar: "اعتماد" } },
  { from: "approved", to: "under_review", requires: ["approve"], audit: "edit", label: { en: "Reopen review", ar: "إعادة فتح المراجعة" } },
];

export function contentTransitions(status: string | undefined, can: (a: Action) => boolean): Transition<ContentStatus>[] {
  const from = (status ?? "draft") as ContentStatus;
  return CONTENT_TRANSITIONS.filter((t) =>
    t.from === from && t.requires.every(can) && (!t.anyOf || t.anyOf.some(can)));
}

export function evidenceTransitions(
  status: string | undefined, can: (a: Action) => boolean, isResponsible: boolean,
): Transition<EvidenceStatus>[] {
  const from = (status ?? "pending_submission") as EvidenceStatus;
  return EVIDENCE_TRANSITIONS.filter((t) => {
    if (t.from !== from) return false;
    if (t.to === "approved" && isResponsible) return false; // separation of duties
    const permitted = t.requires.every(can) && (!t.anyOf || t.anyOf.some(can));
    return permitted || (t.responsibleMayDo === true && isResponsible);
  });
}

/** Which permission is needed to edit a record's content in its current status. */
export function contentEditPermission(status: string | undefined): Action | null {
  switch (status ?? "draft") {
    case "approved": return "approve";
    case "published": return "publish";
    case "archived": return null;
    default: return "edit";
  }
}

/** Public visibility rule (same as is_publicly_visible() in SQL). */
export function isPubliclyVisible(
  r: { status?: string; archived?: boolean; publishAt?: string | null; expiresAt?: string | null }, now = new Date(),
): boolean {
  if (r.status !== "published" || r.archived) return false;
  if (r.publishAt && new Date(r.publishAt) > now) return false;
  if (r.expiresAt && new Date(r.expiresAt) <= now) return false;
  return true;
}


/**
 * Fields the OWNER of a published faculty profile may change without
 * re-approval (same list as the database trigger on faculty_profiles).
 */
export const SELF_SERVICE_FIELDS: Record<string, string[]> = {
  staff_members: ["bio", "specialization", "qualifications", "publications", "courses", "links", "office", "photo", "scholar", "orcid", "email"],
};

/** Key under which proposed changes to published content are stored. */
export const PENDING_REVISION = "pending_revision";

/** May this patch be applied as a self-service edit of a published record? */
export function isSelfServicePatch(key: string, patch: Record<string, unknown>): boolean {
  const allowed = SELF_SERVICE_FIELDS[key];
  return !!allowed && Object.keys(patch).every((k) => allowed.includes(k));
}
