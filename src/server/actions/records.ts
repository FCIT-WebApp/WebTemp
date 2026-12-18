"use server";

import { validateContent } from "@/lib/content-validation";
import { z } from "zod";
import { inviteUserAccount } from "./users";
import { getActingUser, userCan, type SessionUser } from "@/server/auth";
import { demoArchive, demoAudit, demoCreate, demoDelete, demoList, demoUpdate } from "@/server/demo/records";
import type { Action } from "@/lib/permissions/matrix";

export type RecordResult<T = Record<string, unknown>> =
  | { ok: true; item?: T; items?: T[] }
  | { ok: false; error: string; code: "auth" | "forbidden" | "validation" | "not_found" | "conflict" | "db" | "config" };

const keySchema = z.string().regex(/^[a-z][a-z0-9_]{1,48}$/);
const idSchema = z.string().min(1).max(128);
const valuesSchema = z.record(z.string(), z.unknown());

const DEDICATED_CREATE = new Set(["requests", "survey_responses"]);
const DEDICATED_WRITE = new Set(["survey_responses"]);
const dedicated = (key: string): RecordResult => ({ ok: false, code: "forbidden", error: `use_dedicated_action:${key}` });

async function demoUser(key: string): Promise<SessionUser | RecordResult> {
  if (!keySchema.safeParse(key).success) return { ok: false, code: "validation", error: "invalid collection" };
  const user = await getActingUser();
  return user ?? { ok: false, code: "auth", error: "Not signed in" };
}

export async function listRecords(key: string): Promise<RecordResult> {
  const u = await demoUser(key);
  return "ok" in u ? u : demoList(u, key);
}

export async function createRecord(key: string, rawValues: Record<string, unknown>): Promise<RecordResult> {
  if (DEDICATED_CREATE.has(key)) return dedicated(key);
  const parsed = valuesSchema.safeParse(rawValues);
  if (!parsed.success) return { ok: false, code: "validation", error: "invalid values" };
  const issues = validateContent(key, parsed.data);
  if (issues.length) return { ok: false, code: "validation", error: issues.map((i) => `${i.field}: ${i.message}`).join("; ") };
  if (key === "users") {
    const v = parsed.data;
    const name = (v.name ?? {}) as { en?: string; ar?: string };
    const res = await inviteUserAccount({
      email: String(v.email ?? ""), nameEn: name.en ?? "", nameAr: name.ar ?? "",
      departmentId: typeof v.departmentId === "string" ? v.departmentId : null,
      role: typeof v.role === "string" ? v.role : null,
    });
    return res.ok ? { ok: true } : { ok: false, code: res.code === "forbidden" ? "forbidden" : "validation", error: res.error };
  }
  const u = await demoUser(key);
  return "ok" in u ? u : demoCreate(u, key, parsed.data);
}

export async function updateRecord(key: string, id: string, rawPatch: Record<string, unknown>): Promise<RecordResult> {
  if (DEDICATED_WRITE.has(key)) return dedicated(key);
  const parsed = valuesSchema.safeParse(rawPatch);
  if (!parsed.success || !idSchema.safeParse(id).success) return { ok: false, code: "validation", error: "invalid values" };
  const issues = validateContent(key, parsed.data);
  if (issues.length) return { ok: false, code: "validation", error: issues.map((i) => `${i.field}: ${i.message}`).join("; ") };
  const u = await demoUser(key);
  return "ok" in u ? u : demoUpdate(u, key, id, parsed.data);
}

export async function archiveRecord(key: string, id: string, archived: boolean): Promise<RecordResult> {
  if (DEDICATED_WRITE.has(key)) return dedicated(key);
  if (!idSchema.safeParse(id).success) return { ok: false, code: "validation", error: "invalid id" };
  const u = await demoUser(key);
  return "ok" in u ? u : demoArchive(u, key, id, archived);
}

export async function deleteRecord(key: string, id: string): Promise<RecordResult> {
  if (DEDICATED_WRITE.has(key)) return dedicated(key);
  if (!idSchema.safeParse(id).success) return { ok: false, code: "validation", error: "invalid id" };
  const u = await demoUser(key);
  return "ok" in u ? u : demoDelete(u, key, id);
}

const auditFilter = z.object({
  q: z.string().max(100).optional(),
  action: z.string().max(40).optional(),
  entity: z.string().max(64).optional(),
  from: z.string().max(30).optional(),
  to: z.string().max(30).optional(),
  limit: z.number().int().min(1).max(500).default(200),
});

export async function listAuditLog(filters: z.input<typeof auditFilter>): Promise<RecordResult> {
  const f = auditFilter.safeParse(filters);
  if (!f.success) return { ok: false, code: "validation", error: "invalid filters" };
  const u = await getActingUser();
  if (!userCan(u, "audit", "view")) return { ok: false, code: "forbidden", error: "permission_denied:audit:view" };
  return { ok: true, items: await demoAudit(f.data) };
}

const CLIENT_EVENTS = new Set(["login", "logout", "export", "print", "view_sensitive", "password_reset", "permission_change", "reset", "edit"]);

export async function logClientEvent(action: string, entity: string, recordId: string | null, summary: string | null): Promise<void> {
  if (!CLIENT_EVENTS.has(action) || !keySchema.safeParse(entity.replace(/[^a-z0-9_]/g, "_").slice(0, 48) || "x").success) return;
  const { demoLog } = await import("@/server/demo/records");
  const u = await getActingUser();
  if (u) await demoLog(u, action, entity.slice(0, 64), recordId?.slice(0, 128) ?? null, summary?.slice(0, 500) ?? null);
}

export async function resetDemoData(): Promise<RecordResult> {
  const u = await getActingUser();
  if (u?.role !== "super_admin") return { ok: false, code: "forbidden", error: "System Administrator only" };
  const { resetStore } = await import("@/server/demo/store");
  await resetStore();
  return { ok: true };
}