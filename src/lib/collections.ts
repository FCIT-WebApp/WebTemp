"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { L, type LText } from "./i18n-core";
import { canAct, useSession, findDemoUser, type CrudAction } from "./rbac";
import { DATA_MODE } from "./config";
import { toast } from "@/hooks/use-toast";
import {
  listRecords, createRecord, updateRecord, archiveRecord, deleteRecord, logClientEvent, resetDemoData, type RecordResult,
} from "@/server/actions/records";

/* ============================================================================
 * Data layer of the website's management features — one API, one adapter
 * ----------------------------------------------------------------------------
 *   useCollection(key) → { items, archived, all, create, update, setArchived,
 *                          hardDelete, status }
 *
 * Records are always loaded and changed through server actions
 * (src/server/actions/records.ts):
 *   LIVE → with the user's Supabase session: RLS, workflow triggers, audit.
 *   DEMO → against the server-side demo store with the same permission,
 *          scope and workflow rules (src/server/demo/records.ts).
 * Mutations are applied optimistically and rolled back (with an error toast)
 * if the server rejects them. Nothing is kept in browser storage.
 * ==========================================================================*/

export type AuditAction =
  | "create" | "edit" | "archive" | "restore" | "delete"
  | "approve" | "reject" | "publish" | "unpublish" | "submit" | "login" | "logout" | "reset"
  | "permission_change" | "password_reset";

export type AuditEntry = {
  id: string;
  time: string;
  actor: string;
  action: AuditAction;
  entity: string;
  target: string;
  summary: LText;
  /** Demo mode: changed values for the audit report. */
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
};

export type MutationResult = { ok: boolean; id?: string; error?: LText };

export type LoadStatus = "idle" | "loading" | "ready" | "error";

/** JSON store is always loaded through server actions. */
const isLive = true;
void DATA_MODE;

type CollectionsState = {
  data: Record<string, any[]>;
  status: Record<string, LoadStatus>;
  audit: AuditEntry[];
  ensureLoaded: (key: string) => void;
  reload: (key: string) => Promise<void>;
  create: (key: string, values: Record<string, any>, summary: LText) => MutationResult;
  update: (key: string, id: string, patch: Record<string, any>, summary: LText, auditAction?: AuditAction) => MutationResult;
  setArchived: (key: string, id: string, archived: boolean) => MutationResult;
  hardDelete: (key: string, id: string) => MutationResult;
  logAudit: (action: AuditAction, entity: string, target: string, summary: LText, before?: any, after?: any) => void;
  resetAll: () => void;
};

function nowIso() {
  return new Date().toISOString();
}

function newId(key: string) {
  const rnd = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
    : Math.random().toString(36).slice(2, 14);
  return `${key}-${rnd}`;
}

function currentActor() {
  const s = useSession.getState();
  const user = s.liveUser ?? findDemoUser(s.userId);
  return { id: user?.id ?? null, role: user?.role, label: user ? `${user.name.en} (${user.email})` : "Guest" };
}

const DENIED: Record<string, LText> = {
  create: L("You do not have permission to add records here.", "لا تملك صلاحية إضافة سجلات هنا."),
  edit: L("You do not have permission to edit this record.", "لا تملك صلاحية تعديل هذا السجل."),
  delete: L("You do not have permission to delete or archive this record.", "لا تملك صلاحية حذف أو أرشفة هذا السجل."),
};

function serverErrorText(res: RecordResult): LText {
  if (res.ok) return L("", "");
  switch (res.code) {
    case "forbidden":
      return L(`The server refused this change: ${res.error}`, `رفض الخادم هذا التغيير: ${res.error}`);
    case "auth":
      return L("Your session has expired. Please sign in again.", "انتهت الجلسة. يرجى تسجيل الدخول مجدداً.");
    case "validation":
    case "conflict":
      return L(`The data was rejected: ${res.error}`, `تم رفض البيانات: ${res.error}`);
    default:
      return L(`Could not save: ${res.error}`, `تعذّر الحفظ: ${res.error}`);
  }
}

function notifyServerFailure(res: RecordResult) {
  const msg = serverErrorText(res);
  const lang = typeof document !== "undefined" && document.documentElement.lang === "ar" ? "ar" : "en";
  toast({ variant: "destructive", title: lang === "ar" ? "لم يُحفظ التغيير" : "Change not saved", description: msg[lang] });
}

/* In-flight server writes. Contextual editors wait for them before the page
 * re-renders, and an update of a just-created record waits for its id. */
const inflight = new Set<Promise<unknown>>();
const createdIds = new Map<string, Promise<string>>();
function track<T>(p: Promise<T>): Promise<T> {
  inflight.add(p);
  void p.finally(() => inflight.delete(p));
  return p;
}
/** Resolves once every pending server write has finished. */
export async function whenIdle(): Promise<void> {
  while (inflight.size) await Promise.allSettled([...inflight]);
}

export const useCollections = create<CollectionsState>()(
    (set, get) => {
      /** Replace one item (by id) in a collection. */
      const replaceItem = (key: string, id: string, item: any | null) =>
        set((s) => ({
          data: {
            ...s.data,
            [key]: item === null
              ? (s.data[key] ?? []).filter((x) => x.id !== id)
              : (s.data[key] ?? []).map((x) => (x.id === id ? item : x)),
          },
        }));

      return {
        data: {},
        status: {},
        audit: [],

        ensureLoaded: (key) => {
          if (!isLive) return;
          const st = get().status[key];
          if (st === "loading" || st === "ready") return;
          void get().reload(key);
        },

        reload: async (key) => {
          if (!isLive) return;
          set((s) => ({ status: { ...s.status, [key]: "loading" } }));
          const res = await listRecords(key);
          if (res.ok) {
            set((s) => ({ data: { ...s.data, [key]: res.items ?? [] }, status: { ...s.status, [key]: "ready" } }));
          } else {
            set((s) => ({ status: { ...s.status, [key]: "error" } }));
            if (res.code !== "forbidden") notifyServerFailure(res);
          }
        },

        create: (key, values, summary) => {
          const actor = currentActor();
          if (!canAct(actor.role, "create", key)) return { ok: false, error: DENIED.create };
          const id = values.id ?? newId(key);
          const item = { ...values, id, createdAt: nowIso(), createdBy: actor.id ?? "guest" };
          set((s) => ({ data: { ...s.data, [key]: [item, ...(s.data[key] ?? [])] } }));
          if (isLive) {
            const p = track(createRecord(key, { ...values, id }).then((res) => {
              if (res.ok && res.item) { replaceItem(key, id, res.item); return String(res.item.id ?? id); }
              if (!res.ok) { replaceItem(key, id, null); notifyServerFailure(res); }
              return id;
            }));
            createdIds.set(id, p);
          }
          void summary;
          return { ok: true, id };
        },

        update: (key, id, patch, summary, auditAction = "edit") => {
          const actor = currentActor();
          const workflowAction = ["approve", "reject", "publish", "unpublish", "submit"].includes(auditAction);
          const needed: CrudAction = auditAction === "approve" || auditAction === "reject" ? "approve"
            : auditAction === "publish" || auditAction === "unpublish" ? "publish" : "edit";
          if (!canAct(actor.role, needed, key) && !(workflowAction && canAct(actor.role, "edit", key) && auditAction === "submit")) {
            return { ok: false, error: DENIED.edit };
          }
          const before = (get().data[key] ?? []).find((x) => x.id === id);
          if (!before) return { ok: false, error: L("Record not found.", "السجل غير موجود.") };
          const optimistic = { ...before, ...patch, updatedAt: nowIso(), updatedBy: actor.id ?? "guest" };
          replaceItem(key, id, optimistic);
          if (isLive) {
            void track((async () => {
              const realId = createdIds.has(id) ? await createdIds.get(id)! : id;
              const res = await updateRecord(key, realId, patch);
              if (res.ok && res.item) replaceItem(key, realId, res.item);
              else if (!res.ok) { replaceItem(key, realId, before.id === realId ? before : { ...before, id: realId }); notifyServerFailure(res); }
            })());
          }
          return { ok: true, id };
        },

        setArchived: (key, id, archived) => {
          const actor = currentActor();
          if (!canAct(actor.role, "delete", key)) return { ok: false, error: DENIED.delete };
          const before = (get().data[key] ?? []).find((x) => x.id === id);
          if (!before) return { ok: false, error: L("Record not found.", "السجل غير موجود.") };
          replaceItem(key, id, { ...before, archived: !!archived });
          if (isLive) {
            void track(archiveRecord(key, id, archived)).then((res) => {
              if (res.ok && res.item) replaceItem(key, id, res.item);
              else if (!res.ok) { replaceItem(key, id, before); notifyServerFailure(res); }
            });
          }
          return { ok: true };
        },

        hardDelete: (key, id) => {
          const actor = currentActor();
          if (!canAct(actor.role, "delete", key)) return { ok: false, error: DENIED.delete };
          const before = (get().data[key] ?? []).find((x) => x.id === id);
          replaceItem(key, id, null);
          if (isLive) {
            void track(deleteRecord(key, id)).then((res) => {
              if (!res.ok) {
                if (before) set((s) => ({ data: { ...s.data, [key]: [before, ...(s.data[key] ?? [])] } }));
                notifyServerFailure(res);
              }
            });
          }
          return { ok: true };
        },

        logAudit: (action, entity, target, summary) => {
          // The server writes the authoritative audit trail (DB triggers / demo store).
          void logClientEvent(action, entity, target, summary.en);
        },

        resetAll: () => {
          void resetDemoData().then((res) => {
            if (res.ok) set({ data: {}, status: {}, audit: [] });
            else notifyServerFailure(res);
          });
        },
      };
    },
);

/* ---------- Read helpers ---------- */

export function useCollection<T = any>(key: string) {
  const items = useCollections((s) => (s.data[key] ?? EMPTY) as T[]);
  const status = useCollections((s) => s.status[key] ?? "idle");
  const ensureLoaded = useCollections((s) => s.ensureLoaded);
  const create = useCollections((s) => s.create);
  const update = useCollections((s) => s.update);
  const setArchived = useCollections((s) => s.setArchived);
  const hardDelete = useCollections((s) => s.hardDelete);
  useEffect(() => {
    ensureLoaded(key);
  }, [key, ensureLoaded]);
  const live = items.filter((x: any) => !x.archived) as T[];
  const archived = items.filter((x: any) => x.archived) as T[];
  return { items: live, archived, all: items, status, create, update, setArchived, hardDelete };
}

const EMPTY: any[] = [];

export function getCollection(key: string): any[] {
  return useCollections.getState().data[key] ?? [];
}
