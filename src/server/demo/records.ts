import "server-only";

import type { SessionUser } from "@/server/auth";
import type { Action, Scope } from "@/lib/permissions/matrix";
import { PENDING_REVISION, isSelfServicePatch } from "@/lib/workflow";
import { scopeOf } from "@/lib/portal-access";
import { ROLES } from "@/lib/permissions/matrix";
import {
  CONTENT_TRANSITIONS, EVIDENCE_TRANSITIONS, contentEditPermission, type ContentStatus, type EvidenceStatus,
} from "@/lib/workflow";
import { slugify, specFor, type TableSpec } from "@/server/data/collection-map";
import { mutate, newId, readState, type DemoAuditRow, type DemoState } from "./store";
import { formAvailable, surveyAssigned, type EligibilityContext } from "@/lib/eligibility";

/* ============================================================================
 * Demo-mode implementation of the record server actions.
 * Mirrors what PostgreSQL enforces in live mode:
 *   - permission + scope (all / department / own) per record   ≈ RLS
 *   - content workflow transitions and edit locks              ≈ content_workflow_guard
 *   - evidence workflow + separation of duties                 ≈ evidence_workflow_guard
 *   - an audit row for every change                            ≈ audit triggers
 * The acting user is the server-validated demo persona; nothing from the
 * browser is trusted.
 * ==========================================================================*/

export type DemoResult<T = Record<string, unknown>> =
  | { ok: true; item?: T; items?: T[] }
  | { ok: false; error: string; code: "auth" | "forbidden" | "validation" | "not_found" | "conflict" | "db" | "config" };

type Item = Record<string, unknown>;

const normDept = (v: unknown) => (typeof v === "string" && v ? v.replace(/^dept-/, "") : null);

function fieldsOf(key: string) {
  const spec = specFor(key);
  const table = spec.kind === "table" ? (spec as TableSpec) : null;
  return {
    module: spec.module,
    workflow: !!table?.workflow,
    deptField: table?.departmentField ?? null,
    ownerField: table?.ownerField ?? null,
  };
}

function deptOf(item: Item, deptField: string | null): string | null {
  return normDept(deptField ? item[deptField] : item.departmentId ?? item.dep ?? item.department);
}

function ownerOf(item: Item, ownerField: string | null): string | null {
  const v = ownerField ? item[ownerField] : item.ownerId ?? item.createdBy;
  return typeof v === "string" ? v : null;
}

/** Scope-aware check on one record (the demo equivalent of an RLS policy). */
export function demoCan(user: SessionUser, key: string, action: Action, item?: Item): boolean {
  if (!user.role) return false;
  const { module, deptField, ownerField } = fieldsOf(key);
  const scope: Scope | null = scopeOf(user.permissions, user.role, module, action);
  if (!scope) return false;
  if (scope === "all" || !item) return true;
  if (scope === "department") {
    const d = deptOf(item, deptField);
    return !!d && d === normDept(user.departmentId);
  }
  // own
  if (key === "evidence" && item.responsibleId === user.id) return true;
  return ownerOf(item, ownerField) === user.id;
}

/** Eligibility context of the acting user (demo: the student record linked to the account). */
export function demoEligibility(user: SessionUser, s: DemoState): EligibilityContext {
  const st = user.role === "student" ? (s.data.students ?? []).find((x) => x.profileId === user.id) : undefined;
  return {
    role: user.role ?? "",
    departmentId: normDept(user.departmentId),
    student: st ? { id: String(st.id), programId: (st.programId as string) ?? null, level: Number(st.level ?? 0) || null, departmentId: normDept(st.departmentId) } : null,
    now: new Date(),
  };
}

function visible(user: SessionUser, key: string, item: Item, ctx?: EligibilityContext): boolean {
  // Forms and surveys: managers (view permission) see everything; everyone
  // else only what is published for an audience that includes them.
  if (key === "form_templates" && !demoCan(user, key, "view")) return !!ctx && formAvailable(item, ctx);
  if (key === "surveys" && !demoCan(user, key, "view")) return !!ctx && surveyAssigned(item, ctx);
  // Survey answers are only read through the survey actions (own answers / anonymous aggregates).
  if (key === "survey_responses") return item.respondentId === user.id;
  // Confidential evidence: assigned people and in-scope approvers only (as RLS).
  if (key === "evidence" && item.confidential) {
    return item.responsibleId === user.id || item.reviewerId === user.id || demoCan(user, key, "approve", item);
  }
  if (demoCan(user, key, "view", item)) return true;
  // Owners and responsible persons always see their own records (as in live RLS).
  const { ownerField } = fieldsOf(key);
  if (ownerOf(item, ownerField) === user.id) return true;
  if (key === "evidence" && item.responsibleId === user.id) return true;
  if (key === "tasks" && item.assigneeId === user.id) return true;
  if (key === "tickets" && (item.submittedBy === user.id || item.assignedTo === user.id)) return true;
  return false;
}

function diff(before: Item | null, after: Item | null) {
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  const out: Record<string, { before: unknown; after: unknown }> = {};
  for (const k of keys) {
    if (["updatedAt", "updatedBy"].includes(k)) continue;
    const a = before?.[k];
    const b = after?.[k];
    if (JSON.stringify(a) !== JSON.stringify(b)) out[k] = { before: a ?? null, after: b ?? null };
  }
  return Object.keys(out).length ? out : null;
}

const title = (item: Item | null) => {
  const v = (item?.title ?? item?.name ?? item?.subject ?? item?.id) as unknown;
  if (v && typeof v === "object") return String((v as { en?: string }).en ?? "");
  return String(v ?? "");
};

export function auditRow(user: Pick<SessionUser, "id" | "email" | "role"> | null, action: string, entity: string, recordId: string | null,
  summary: string | null, before: Item | null, after: Item | null): DemoAuditRow {
  return {
    id: newId("audit"), occurred_at: new Date().toISOString(), actor_id: user?.id ?? null, actor_email: user?.email ?? null,
    actor_role: user?.role ?? null, action, entity, record_id: recordId, summary, changes: diff(before, after),
  };
}

/* ---------------------------------------------------------------------------
 * Operations
 * -------------------------------------------------------------------------*/

export async function demoList(user: SessionUser, key: string): Promise<DemoResult> {
  const s = await readState();
  const all = s.data[key] ?? [];
  const ctx = key === "form_templates" || key === "surveys" ? demoEligibility(user, s) : undefined;
  const items = all.filter((x) => visible(user, key, x, ctx));
  if (key === "form_templates" || key === "surveys") return { ok: true, items };
  if (!items.length && all.length && !demoCan(user, key, "view")) {
    return { ok: false, code: "forbidden", error: `permission_denied:${fieldsOf(key).module}:view` };
  }
  return { ok: true, items };
}

export async function demoCreate(user: SessionUser, key: string, values: Item): Promise<DemoResult> {
  const { workflow, deptField, ownerField } = fieldsOf(key);
  const draft: Item = { ...values };
  // A faculty profile is linked to an account explicitly (never to its creator).
  if (ownerField && !draft[ownerField] && key !== "staff_members") draft[ownerField] = user.id;
  if (deptField && !draft[deptField] && user.departmentId && scopeOf(user.permissions, user.role!, fieldsOf(key).module, "create") === "department") {
    draft[deptField] = normDept(user.departmentId);
  }
  if (key === "users") {
    const g = accountGuard(user, null, draft);
    if (g) return { ok: false, code: "forbidden", error: g };
  }
  if (!demoCan(user, key, "create", draft)) {
    return { ok: false, code: "forbidden", error: `permission_denied:${fieldsOf(key).module}:create` };
  }
  if (workflow) {
    const requested = String(draft.status ?? "draft");
    // New content starts as a draft unless the author may publish directly.
    if (requested !== "draft" && !(demoCan(user, key, "approve", draft) && demoCan(user, key, "publish", draft))) draft.status = "draft";
  }
  // Same slug rule as live mode (TableSpec.slugFrom).
  const spec = specFor(key);
  if (spec.kind === "table" && (spec as TableSpec).slugFrom && !draft.slug) {
    const src = draft[(spec as TableSpec).slugFrom!];
    const en = typeof src === "object" && src ? String((src as { en?: string }).en ?? "") : String(src ?? "");
    draft.slug = slugify(en) || newId(key).toLowerCase().replace(/[^a-z0-9-]/g, "-");
  }
  const now = new Date().toISOString();
  const item: Item = {
    ...draft,
    id: typeof draft.id === "string" && /^[A-Za-z0-9_.:-]{1,128}$/.test(draft.id) ? draft.id : newId(key),
    createdAt: now, createdBy: user.id, updatedAt: now, updatedBy: user.id, archived: false,
  };
  return mutate((s) => {
    const list = (s.data[key] ??= []);
    if (list.some((x) => x.id === item.id)) return { ok: false as const, code: "conflict" as const, error: "duplicate id" };
    if (typeof item.slug === "string" && item.slug && list.some((x) => x.slug === item.slug)) {
      item.slug = `${item.slug}-${String(item.id).slice(-4)}`;
    }
    list.unshift(item);
    s.audit.unshift(auditRow(user, "create", key, String(item.id), title(item), null, item));
    return { ok: true as const, item };
  });
}

function workflowCheck(user: SessionUser, key: string, before: Item, patch: Item): string | null {
  const { workflow } = fieldsOf(key);
  const nextStatus = typeof patch.status === "string" ? patch.status : null;
  const can = (a: Action) => demoCan(user, key, a, before);

  if (key === "evidence") {
    if (nextStatus && nextStatus !== before.status) {
      const isResp = before.responsibleId === user.id;
      const t = EVIDENCE_TRANSITIONS.find((x) => x.from === (before.status ?? "pending_submission") as EvidenceStatus && x.to === nextStatus);
      if (!t) return `invalid transition ${String(before.status)} → ${nextStatus}`;
      if (t.to === "approved" && isResp) return "You cannot approve evidence you are responsible for";
      const permitted = t.requires.every(can) && (!t.anyOf || t.anyOf.some(can));
      if (!permitted && !(t.responsibleMayDo && isResp)) return `permission_denied:evidence:${t.requires[0] ?? "edit"}`;
      if (t.noteRequired && !String(patch.reviewNote ?? "").trim()) return "A comment is required";
    }
    return null;
  }
  if (!workflow) return null;
  const from = String(before.status ?? "draft") as ContentStatus;
  if (nextStatus && nextStatus !== from) {
    const t = CONTENT_TRANSITIONS.find((x) => x.from === from && x.to === nextStatus);
    if (!t) return `invalid transition ${from} → ${nextStatus}`;
    if (!(t.requires.every(can) && (!t.anyOf || t.anyOf.some(can)))) return `permission_denied:${fieldsOf(key).module}:${t.requires[0] ?? "edit"}`;
    if (t.noteRequired && !String(patch.reviewNote ?? "").trim()) return "A comment is required";
  }
  const contentChanged = Object.keys(patch).some((k) => !["status", "reviewNote", "publishAt", "expiresAt"].includes(k));
  // Same rules as the database guard: proposed changes to published content
  // (pending revision) need only "edit"; the owner of a published profile may
  // change the self-service fields without re-approval.
  const onlyRevision = Object.keys(patch).every((k) => k === PENDING_REVISION);
  if (from === "published" && (!nextStatus || nextStatus === from)) {
    if (onlyRevision && can("edit")) return null;
    const { ownerField } = fieldsOf(key);
    if (isSelfServicePatch(key, patch) && ownerField && before[ownerField] === user.id && can("edit")) return null;
  }
  if (contentChanged) {
    const needed = contentEditPermission(nextStatus && nextStatus !== from ? from : from);
    if (!needed || !can(needed)) return `This ${from} record can only be changed with the "${needed ?? "restore"}" permission`;
  }
  return null;
}

/**
 * Account administration rules (same as the user_roles / profile guards in
 * PostgreSQL): nobody changes their own roles or status; privileged roles
 * are granted only by holders of security.manage_permissions; the system
 * administrator role only by a system administrator.
 */
function accountGuard(user: SessionUser, target: Item | null, patch: Item): string | null {
  const touchesAccess = "roles" in patch || "role" in patch || "status" in patch;
  if (!touchesAccess) return null;
  if (target && target.id === user.id) return "You cannot change your own account or roles.";
  const roles = [...((patch.roles as { role?: string }[] | undefined) ?? []).map((r) => r.role), patch.role as string | undefined].filter(Boolean) as string[];
  const before = new Set(((target?.roles as { role?: string }[] | undefined) ?? []).map((r) => r.role));
  const added = roles.filter((r) => !before.has(r));
  const privileged = new Set(ROLES.filter((r) => r.privileged).map((r) => r.key as string));
  const canSecurity = demoCan(user, "security", "manage_permissions", {});
  if (added.includes("super_admin") && user.role !== "super_admin") return "Only a system administrator can grant the system administrator role.";
  if (added.some((r) => privileged.has(r)) && !canSecurity) return "Privileged roles can only be granted by security administrators.";
  const targetPrivileged = [...before].some((r) => r && privileged.has(r));
  if ("status" in patch && targetPrivileged && !canSecurity) return "Deactivating a privileged role holder requires security administration rights.";
  return null;
}

export async function demoUpdate(user: SessionUser, key: string, id: string, patch: Item): Promise<DemoResult> {
  return mutate((s) => {
    const list = s.data[key] ?? [];
    const idx = list.findIndex((x) => x.id === id);
    if (idx < 0) return { ok: false as const, code: "not_found" as const, error: "record not found" };
    const before = list[idx];
    if (key === "users") {
      const g = accountGuard(user, before, patch);
      if (g) return { ok: false as const, code: "forbidden" as const, error: g };
    }
    // Reviewers move a request through its workflow; they never rewrite
    // what the requester submitted (as form_request_guard in live mode).
    if (key === "requests" && Object.keys(patch).some((k) => !["status", "step", "history", "reviewNote"].includes(k))) {
      return { ok: false as const, code: "forbidden" as const, error: "request_fields_locked" };
    }
    // Slugs are unique per collection (as the live unique constraints).
    if (typeof patch.slug === "string" && patch.slug && list.some((x) => x.id !== id && x.slug === patch.slug)) {
      return { ok: false as const, code: "validation" as const, error: "slug: this address is already used" };
    }
    const isTransitionOnly = Object.keys(patch).every((k) => ["status", "reviewNote"].includes(k));
    const isOwnTask = key === "tasks" && before.assigneeId === user.id && Object.keys(patch).every((k) => ["status", "progress"].includes(k));
    const isResponsibleEvidence = key === "evidence" && before.responsibleId === user.id;
    if (!demoCan(user, key, "edit", before) && !isOwnTask && !isResponsibleEvidence &&
      !(isTransitionOnly && (demoCan(user, key, "approve", before) || demoCan(user, key, "publish", before) || demoCan(user, key, "delete", before)))) {
      return { ok: false as const, code: "forbidden" as const, error: `permission_denied:${fieldsOf(key).module}:edit` };
    }
    const err = workflowCheck(user, key, before, patch);
    if (err) return { ok: false as const, code: "forbidden" as const, error: err };
    // Fields that may never be forged from the client.
    const { id: _i, createdAt: _c, createdBy: _cb, ...safe } = patch;
    const after: Item = { ...before, ...safe, updatedAt: new Date().toISOString(), updatedBy: user.id };
    if (after.status === "archived") after.archived = true;
    list[idx] = after;
    const action = typeof patch.status === "string" && patch.status !== before.status
      ? ({ published: "publish", approved: before.status === "published" ? "unpublish" : "approve", under_review: "submit", draft: "reject", archived: "archive", submitted: "submit", revision_required: "reject" } as Record<string, string>)[patch.status] ?? "update"
      : "update";
    s.audit.unshift(auditRow(user, action, key, id, title(after), before, after));
    return { ok: true as const, item: after };
  });
}

export async function demoArchive(user: SessionUser, key: string, id: string, archived: boolean): Promise<DemoResult> {
  return mutate((s) => {
    const list = s.data[key] ?? [];
    const idx = list.findIndex((x) => x.id === id);
    if (idx < 0) return { ok: false as const, code: "not_found" as const, error: "record not found" };
    const before = list[idx];
    if (!demoCan(user, key, "delete", before)) return { ok: false as const, code: "forbidden" as const, error: `permission_denied:${fieldsOf(key).module}:delete` };
    if (fieldsOf(key).workflow && archived && before.status === "published") {
      return { ok: false as const, code: "forbidden" as const, error: "Unpublish the record before archiving it" };
    }
    const after: Item = { ...before, archived, ...(fieldsOf(key).workflow ? { status: archived ? "archived" : "draft" } : {}), updatedAt: new Date().toISOString(), updatedBy: user.id };
    list[idx] = after;
    s.audit.unshift(auditRow(user, archived ? "archive" : "restore", key, id, title(after), before, after));
    return { ok: true as const, item: after };
  });
}

export async function demoDelete(user: SessionUser, key: string, id: string): Promise<DemoResult> {
  return mutate((s) => {
    const list = s.data[key] ?? [];
    const idx = list.findIndex((x) => x.id === id);
    if (idx < 0) return { ok: false as const, code: "not_found" as const, error: "record not found" };
    const before = list[idx];
    if (!demoCan(user, key, "delete", before)) return { ok: false as const, code: "forbidden" as const, error: `permission_denied:${fieldsOf(key).module}:delete` };
    if (fieldsOf(key).workflow && !["draft", "archived"].includes(String(before.status ?? "draft"))) {
      return { ok: false as const, code: "forbidden" as const, error: "Only drafts and archived records can be deleted permanently." };
    }
    list.splice(idx, 1);
    s.audit.unshift(auditRow(user, "delete", key, id, title(before), before, null));
    return { ok: true as const };
  });
}

export async function demoAudit(filters: { q?: string; action?: string; entity?: string; from?: string; to?: string; limit: number }) {
  const s = await readState();
  return s.audit.filter((r) => {
    if (filters.action && r.action !== filters.action) return false;
    if (filters.entity && r.entity !== filters.entity) return false;
    if (filters.from && r.occurred_at < filters.from) return false;
    if (filters.to && r.occurred_at > filters.to) return false;
    if (filters.q) {
      const q = filters.q.toLowerCase();
      if (![r.actor_email, r.record_id, r.entity, r.summary].some((v) => String(v ?? "").toLowerCase().includes(q))) return false;
    }
    return true;
  }).slice(0, filters.limit);
}

export async function demoLog(user: SessionUser | null, action: string, entity: string, recordId: string | null, summary: string | null) {
  await mutate((s) => { s.audit.unshift(auditRow(user, action, entity, recordId, summary, null, null)); });
}
