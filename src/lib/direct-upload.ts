"use client";

import { uploadSiteFile, type UploadResult } from "@/server/actions/uploads";

/** Upload a CMS media file through the server action (demo store). */
export async function uploadFile(
  file: File,
  opts: { target: "site"; collection: string; kind: "image" | "video" | "pdf" } | { target: "request" },
): Promise<UploadResult> {
  if (opts.target === "request") return { ok: false, error: "not_live" };
  const fd = new FormData();
  fd.set("collection", opts.collection);
  fd.set("kind", opts.kind);
  fd.set("file", file);
  return uploadSiteFile(fd);
}