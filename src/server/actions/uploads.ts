"use server";

import { getActingUser, userCan } from "@/server/auth";
import { specFor } from "@/server/data/collection-map";

export type UploadResult =
  | { ok: true; file: { url: string; name: string; size: number; type: string; path?: string } }
  | { ok: false; error: string };

const RULES = {
  image: { types: ["image/jpeg", "image/png", "image/webp", "image/avif"], max: 10 * 1024 * 1024 },
  video: { types: ["video/mp4", "video/webm"], max: 50 * 1024 * 1024 },
  pdf: { types: ["application/pdf"], max: 25 * 1024 * 1024 },
} as const;

function sniff(buf: Uint8Array, type: string): boolean {
  const at = (i: number, ...b: number[]) => b.every((x, j) => buf[i + j] === x);
  switch (type) {
    case "application/pdf": return at(0, 0x25, 0x50, 0x44, 0x46);
    case "image/png": return at(0, 0x89, 0x50, 0x4e, 0x47);
    case "image/jpeg": return at(0, 0xff, 0xd8, 0xff);
    case "image/webp": return at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50);
    case "image/avif": return at(4, 0x66, 0x74, 0x79, 0x70);
    case "video/mp4": return at(4, 0x66, 0x74, 0x79, 0x70);
    case "video/webm": return at(0, 0x1a, 0x45, 0xdf, 0xa3);
    default: return false;
  }
}

export async function uploadSiteFile(form: FormData): Promise<UploadResult> {
  const user = await getActingUser();
  const collection = String(form.get("collection") ?? "");
  const kind = String(form.get("kind") ?? "image") as keyof typeof RULES;
  const file = form.get("file");
  if (!user) return { ok: false, error: "auth_required" };
  if (!/^[a-z_]{2,40}$/.test(collection)) return { ok: false, error: "invalid_input" };
  const mod = specFor(collection).module;
  if (!userCan(user, mod, "edit") && !userCan(user, mod, "create")) return { ok: false, error: "permission_denied" };
  const rule = RULES[kind];
  if (!rule || !(file instanceof File)) return { ok: false, error: "invalid_input" };
  if (!(rule.types as readonly string[]).includes(file.type)) return { ok: false, error: "file_type" };
  if (file.size <= 0 || file.size > rule.max) return { ok: false, error: "file_size" };
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!sniff(head, file.type)) return { ok: false, error: "file_content" };

  const { saveUpload } = await import("@/server/demo/store");
  const meta = await saveUpload(file, user.id);
  return { ok: true, file: { url: `/api/files/${meta.id}`, name: meta.name, size: meta.size, type: meta.type } };
}

export type PrepareResult = { ok: true; bucket: string; path: string; token: string } | { ok: false; error: string };

export async function prepareDirectUpload(): Promise<PrepareResult> {
  return { ok: false, error: "not_live" };
}

export async function finishDirectUpload(): Promise<UploadResult> {
  return { ok: false, error: "not_live" };
}