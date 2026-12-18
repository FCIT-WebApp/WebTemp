import "server-only";

import { cache } from "react";
import { getActingUser, userCan } from "@/server/auth";
import { specFor } from "@/server/data/collection-map";
import { readState } from "@/server/demo/store";
import * as INST from "@/content/institution";
import { L, type LText } from "@/lib/i18n-core";

export type Item = Record<string, any>;

const WORKFLOW_FREE = new Set(["social_links", "blog_categories", "partnership_categories", "site_settings", "committees"]);

function publiclyVisible(key: string, x: Item, now: string): boolean {
  if (x.archived || x.deleted_at) return false;
  if (key === "social_links") return x.visible !== false && !!x.url;
  if (WORKFLOW_FREE.has(key)) return x.status !== "inactive";
  if (x.status !== "published") return false;
  if (x.publishAt && String(x.publishAt) > now) return false;
  if (x.expiresAt && String(x.expiresAt) <= now) return false;
  return true;
}

export async function canPreview(key: string): Promise<boolean> {
  const user = await getActingUser();
  return !!user && userCan(user, specFor(key).module, "edit");
}

export const listPublic = cache(async (key: string, preview = false): Promise<Item[]> => {
  const allowPreview = preview && (await canPreview(key));
  const now = new Date().toISOString();
  const s = await readState();
  const items = (s.data[key] ?? []).filter((x) => (allowPreview ? !x.archived : publiclyVisible(key, x, now))) as Item[];
  return [...items].sort((a, b) => (Number(a.order ?? 999) - Number(b.order ?? 999)));
});

export async function getPublic(key: string, slugOrId: string, preview = false): Promise<Item | null> {
  const list = await listPublic(key, preview);
  return list.find((x) => x.slug === slugOrId || x.id === slugOrId) ?? null;
}

export async function getPageContent(slug: string, preview = false): Promise<Item | null> {
  return getPublic("pages", slug, preview);
}

export type SiteSettings = Record<string, { value: LText | null; verification: string }>;

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const out: SiteSettings = {};
  for (const s of INST.SITE_SETTINGS) {
    out[s.key] = { value: s.value_en || s.value_ar ? L(s.value_en ?? "", s.value_ar ?? s.value_en ?? "") : null, verification: s.verification };
  }
  const s = await readState();
  for (const r of s.data.site_settings ?? []) {
    out[String(r.id ?? r.key)] = { value: (r.value as LText) ?? null, verification: String(r.verification ?? "pending_approval") };
  }
  return out;
});

export const byId = (list: Item[]) => new Map(list.map((x) => [String(x.id), x]));
export const sortByDateDesc = (list: Item[], field = "date") => [...list].sort((a, b) => String(b[field] ?? "").localeCompare(String(a[field] ?? "")));
export const normDept = (v: unknown) => (typeof v === "string" ? v.replace(/^dept-/, "") : null);
export const sameDept = (a: unknown, b: unknown) => !!a && !!b && normDept(a) === normDept(b);