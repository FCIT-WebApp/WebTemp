"use server";

import { z } from "zod";
import { getActingUser, userCan } from "@/server/auth";
import { formAvailable } from "@/lib/eligibility";
import type { LText } from "@/lib/i18n-core";

/* ============================================================================
 * Forms & Requests (V3.2 corrections)
 *  - a request can only be submitted for a form the user is eligible for
 *    (published, inside its availability window, audience includes the user);
 *  - the requester, status, step and history are set by the server, never by
 *    the browser;
 *  - attachments are private: stored per user (live: private bucket
 *    request-attachments/<uid>/…) and served only to the requester and to
 *    reviewers in scope.
 * Demo mode applies the same rules to the demo store; live mode relies on
 * RLS + the form_request_guard trigger (same rules in SQL).
 * ==========================================================================*/

export type FormActionResult =
  | { ok: true; item?: Record<string, unknown>; file?: AttachmentRef }
  | { ok: false; code: "auth" | "forbidden" | "validation" | "not_found" | "config" | "db"; error: string };

export type AttachmentRef = { kind: "attachment"; id?: string; path?: string; name: string; size: number; type: string };

const submitSchema = z.object({
  templateId: z.string().min(1).max(128),
  departmentId: z.string().max(64).nullable().optional(),
  data: z.record(z.string().regex(/^[A-Za-z0-9_-]{1,40}$/), z.union([
    z.string().max(5000),
    z.object({ kind: z.literal("attachment"), id: z.string().max(64).optional(), path: z.string().max(300).optional(), name: z.string().max(160), size: z.number().int().min(1), type: z.string().max(100) }),
  ])),
});

type Field = { id: string; type: string; required?: boolean; options?: LText[]; label?: LText };

function checkFields(fields: Field[], data: Record<string, unknown>): string | null {
  const ids = new Set(fields.map((f) => f.id));
  for (const k of Object.keys(data)) if (!ids.has(k)) return `unknown field ${k}`;
  for (const f of fields) {
    const v = data[f.id];
    const empty = v === undefined || v === null || v === "";
    if (empty) { if (f.required) return `${f.label?.en ?? f.id}: required`; continue; }
    if (f.type === "file") { if (typeof v !== "object") return `${f.id}: attach a file`; continue; }
    if (typeof v !== "string") return `${f.id}: invalid value`;
    if (f.type === "number" && !/^-?\d+(\.\d+)?$/.test(v)) return `${f.label?.en ?? f.id}: enter a number`;
    if (f.type === "date" && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v)))) return `${f.label?.en ?? f.id}: enter a valid date`;
    if (f.type === "select" && !(f.options ?? []).some((o) => o.en === v)) return `${f.label?.en ?? f.id}: choose one of the options`;
  }
  return null;
}

export async function submitFormRequest(input: z.input<typeof submitSchema>): Promise<FormActionResult> {
  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) return { ok: false, code: "validation", error: "invalid input" };
  const user = await getActingUser();
  if (!user) return { ok: false, code: "auth", error: "Not signed in" };
  if (!userCan(user, "requests", "create")) return { ok: false, code: "forbidden", error: "permission_denied:requests:create" };
  const { templateId, data } = parsed.data;

  {
    const { readState, mutate } = await import("@/server/demo/store");
    const { demoEligibility, auditRow } = await import("@/server/demo/records");
    const s = await readState();
    const tpl = (s.data.form_templates ?? []).find((x) => x.id === templateId && !x.archived);
    if (!tpl) return { ok: false, code: "not_found", error: "form not found" };
    const ctx = demoEligibility(user, s);
    if (!formAvailable(tpl, ctx)) return { ok: false, code: "forbidden", error: "form_not_available_for_you" };
    const bad = checkFields((tpl.fields as Field[]) ?? [], data);
    if (bad) return { ok: false, code: "validation", error: bad };
    // Attachments must be the requester's own private uploads.
    for (const v of Object.values(data)) {
      if (typeof v === "object" && (!v.id || s.files[v.id]?.createdBy !== user.id || !(s.files[v.id] as { private?: boolean }).private)) {
        return { ok: false, code: "forbidden", error: "attachment_not_yours" };
      }
    }
    const depts = new Set((s.data.departments ?? []).map((d) => String(d.id).replace(/^dept-/, "")));
    const wanted = (parsed.data.departmentId ?? "").replace(/^dept-/, "");
    const departmentId = depts.has(wanted) ? wanted : (ctx.student?.departmentId ?? ctx.departmentId ?? null);
    const deptRow = (s.data.departments ?? []).find((d) => String(d.id).replace(/^dept-/, "") === departmentId);
    const now = new Date().toISOString();
    const requester = { en: user.nameEn, ar: user.nameAr };
    const title = tpl.title as LText;
    return mutate((st) => {
      const list = (st.data.requests ??= []);
      const year = new Date().getFullYear();
      const max = list.reduce((m, r) => Math.max(m, Number(/(\d+)$/.exec(String(r.id))?.[1] ?? 0)), 0);
      const id = `REQ-${year}-${String(max + 1).padStart(4, "0")}`;
      const item = {
        id, ref: id, templateId, title: { en: `${title.en} — ${requester.en}`, ar: `${title.ar} — ${requester.ar}` },
        requester, requesterId: user.id, departmentId, department: (deptRow?.name as LText) ?? { en: "—", ar: "—" },
        submittedAt: now.slice(0, 10), step: 0, status: "pending", data,
        history: [{ step: 0, actor: requester, at: now.slice(0, 10), note: { en: "Submitted through the portal", ar: "قُدّم عبر البوابة" } }],
        createdAt: now, createdBy: user.id, updatedAt: now, updatedBy: user.id, archived: false,
      };
      list.unshift(item);
      st.audit.unshift(auditRow(user, "create", "requests", id, item.title.en, null, item));
      return { ok: true as const, item };
    });
  }
}

const ATTACH_TYPES: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };
const ATTACH_MAX = 10 * 1024 * 1024;

/** Upload a private attachment for a request the user is about to submit. */
export async function uploadRequestAttachment(form: FormData): Promise<FormActionResult> {
  const user = await getActingUser();
  if (!user) return { ok: false, code: "auth", error: "Not signed in" };
  if (!userCan(user, "requests", "create")) return { ok: false, code: "forbidden", error: "permission_denied:requests:create" };
  const file = form.get("file");
  if (!(file instanceof File)) return { ok: false, code: "validation", error: "no file" };
  const ext = ATTACH_TYPES[file.type];
  if (!ext) return { ok: false, code: "validation", error: "file_type" };
  if (file.size <= 0 || file.size > ATTACH_MAX) return { ok: false, code: "validation", error: "file_size" };
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const sig = ext === "pdf" ? [0x25, 0x50, 0x44, 0x46] : ext === "png" ? [0x89, 0x50, 0x4e, 0x47] : [0xff, 0xd8, 0xff];
  if (!sig.every((b, i) => head[i] === b)) return { ok: false, code: "validation", error: "file_content" };

  const { saveUpload } = await import("@/server/demo/store");
  const meta = await saveUpload(file, user.id, { private: true });
  return { ok: true, file: { kind: "attachment", id: meta.id, name: meta.name, size: meta.size, type: meta.type } };
}
