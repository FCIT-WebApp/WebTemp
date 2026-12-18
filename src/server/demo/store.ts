import "server-only";

import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DEMO_STORE_VERSION } from "@/lib/data/demo-store-seed";

/* ============================================================================
 * DEMO MODE data store (server side)
 * ----------------------------------------------------------------------------
 * Used ONLY when Supabase is not configured and demo mode is enabled. It is
 * the demo stand-in for the database: the same server actions, permission
 * checks and workflow rules run against it (src/server/demo/records.ts), and
 * the public pages read their published records from it — so an edit made in
 * the CMS appears on the public page once published, exactly as in live mode.
 *
 * Persistence: one JSON file (default `data/db.json`, configurable with
 * DEMO_STORE_DIR) plus uploaded files in `data/uploads/`.
 * On Vercel, the writable copy lives under /tmp; the committed `data/db.json`
 * is the seed (bundled via outputFileTracingIncludes).
 * Writes are serialised in-process. All data is sample data and is labelled
 * as such on screen. Live mode never touches this module.
 * ==========================================================================*/

export type DemoAuditRow = {
  id: string;
  occurred_at: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_role: string | null;
  action: string;
  entity: string;
  record_id: string | null;
  summary: string | null;
  changes: Record<string, { before: unknown; after: unknown }> | null;
};

export type DemoFile = {
  id: string; name: string; type: string; size: number; createdAt: string; createdBy: string | null;
  /** Private files (request attachments) are never served by /api/files/[id]. */
  private?: boolean;
};

export type DemoState = {
  version: number;
  seededAt: string;
  data: Record<string, Record<string, unknown>[]>;
  audit: DemoAuditRow[];
  files: Record<string, DemoFile>;
  /** Demo permission matrix edits (admin → permission matrix). */
  permissionIndex: Record<string, unknown> | null;
};

export const STORE_VERSION = DEMO_STORE_VERSION;

/** Committed prototype snapshot shipped with the deployment (read-only on Vercel). */
export const BUNDLE_SEED_FILE = path.join(process.cwd(), "data", "db.json");

// Local prototype DB lives in `data/`. On serverless hosts (Vercel) only /tmp
// is writable and not shared between instances: demo mutations there are temporary.
export const DEMO_DIR = process.env.DEMO_STORE_DIR || (process.env.VERCEL ? path.join("/tmp", "iu-fcit-demo-store") : path.join(process.cwd(), "data"));
const FILE = path.join(DEMO_DIR, "db.json");
export const UPLOAD_DIR = path.join(DEMO_DIR, "uploads");

let state: DemoState | null = null;
/** Modification time of the file when `state` was read or written. Next.js
 *  may load this module more than once (pages/actions vs. route handlers);
 *  each copy re-reads the file when another copy has changed it. */
let loadedMtime = 0;
let queue: Promise<unknown> = Promise.resolve();

async function fileMtime(): Promise<number> {
  try { return (await fs.stat(FILE)).mtimeMs; } catch { return 0; }
}

async function readCommittedSeed(): Promise<DemoState | null> {
  try {
    const raw = JSON.parse(await fs.readFile(BUNDLE_SEED_FILE, "utf8")) as DemoState;
    if (raw.version === STORE_VERSION && raw.data) return raw;
  } catch {
    /* missing or unreadable — fall through to TypeScript seed */
  }
  return null;
}

async function seed(): Promise<DemoState> {
  const fromBundle = await readCommittedSeed();
  if (fromBundle) {
    return {
      ...fromBundle,
      audit: Array.isArray(fromBundle.audit) ? fromBundle.audit : [],
      files: fromBundle.files && typeof fromBundle.files === "object" ? fromBundle.files : {},
      permissionIndex: fromBundle.permissionIndex ?? null,
    };
  }
  const { buildFreshDemoStoreState } = await import("@/lib/data/demo-store-seed");
  return buildFreshDemoStoreState() as DemoState;
}

async function persist(s: DemoState) {
  await fs.mkdir(DEMO_DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  await fs.writeFile(tmp, `${JSON.stringify(s, null, 2)}\n`);
  await fs.rename(tmp, FILE);
  loadedMtime = await fileMtime();
}

async function load(): Promise<DemoState> {
  const mtime = await fileMtime();
  if (state && mtime === loadedMtime) return state;
  try {
    const raw = JSON.parse(await fs.readFile(FILE, "utf8")) as DemoState;
    if (raw.version === STORE_VERSION && raw.data) {
      state = raw;
      loadedMtime = mtime;
      return state;
    }
  } catch {
    /* first start or unreadable → reseed */
  }
  state = await seed();
  await persist(state);
  return state;
}

/** Read-only snapshot (do not mutate the returned objects). */
export async function readState(): Promise<DemoState> {
  return load();
}

/** Serialised read-modify-write. */
export function mutate<T>(fn: (s: DemoState) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const s = await load();
    const result = await fn(s);
    await persist(s);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export async function resetStore(): Promise<void> {
  await mutate(async (s) => {
    const fresh = await seed();
    Object.assign(s, fresh);
  });
  await fs.rm(UPLOAD_DIR, { recursive: true, force: true });
}

export function newId(prefix: string): string {
  return `${prefix}-${randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

/* ---------- uploaded files ---------- */

export async function saveUpload(file: File, actorId: string | null, opts: { private?: boolean } = {}): Promise<DemoFile> {
  const id = randomUUID();
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const buf = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(UPLOAD_DIR, id), buf);
  const meta: DemoFile = {
    id, name: file.name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 120), type: file.type || "application/octet-stream",
    size: buf.length, createdAt: new Date().toISOString(), createdBy: actorId,
    ...(opts.private ? { private: true } : {}),
  };
  await mutate((s) => { s.files[id] = meta; });
  return meta;
}

export async function readUpload(id: string): Promise<{ meta: DemoFile; data: Buffer } | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const s = await load();
  const meta = s.files[id];
  if (!meta) return null;
  try {
    return { meta, data: await fs.readFile(path.join(UPLOAD_DIR, id)) };
  } catch {
    return null;
  }
}
