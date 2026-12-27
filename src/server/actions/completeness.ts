"use server";

import { getActingUser, userCan } from "@/server/auth";
import { listRecords } from "@/server/actions/records";
import { specFor } from "@/server/data/collection-map";

export type CompletenessRow = {
  key: string; total: number; published: number; drafts: number; underReview: number; approved: number;
  missingImage: number; missingTranslation: number; missingDocument: number; brokenLinks: number; illustrative: number; pendingChanges: number;
  issues: { id: string; title: string; problems: string[] }[];
};
export type CompletenessReport = { rows: CompletenessRow[]; generatedAt: string; checkedLinks: number };

const KEYS = ["pages", "hero_slides", "news", "events", "announcements", "student_activities", "departments", "programs", "staff_members", "labs",
  "academic_documents", "research_projects", "publications", "partnerships", "units", "social_links"];
const IMAGE_REQUIRED = new Set(["hero_slides", "news", "events", "student_activities", "labs", "departments", "programs"]);
const STATIC_ROUTES = ["/", "/faculty-identity", "/dean-message", "/leadership", "/academic", "/academic/programmes", "/academic/departments", "/academic/faculty",
  "/academic/laboratories", "/academic/study-plans", "/academic/regulations", "/research", "/units-and-centres", "/partnerships", "/news", "/events", "/student-activities", "/quality-assurance", "/contact", "/login"];

const isLT = (v: unknown): v is { en?: string; ar?: string } => !!v && typeof v === "object" && !Array.isArray(v) && ("en" in (v as object) || "ar" in (v as object));
const title = (x: Record<string, unknown>) => { const v = x.title ?? x.name ?? x.label ?? x.id; return isLT(v) ? String(v.en || v.ar || x.id) : String(v); };

/**
 * Content Completeness dashboard (CMS). Read with the caller's own
 * permissions — every collection is listed through the authorised server
 * action, so a department head sees the completeness of what he may edit.
 * Internal links are checked against the site's routes and published slugs;
 * external links are not fetched (reported as unchecked).
 */
export async function contentCompleteness(): Promise<CompletenessReport | { error: string }> {
  const user = await getActingUser();
  if (!user) return { error: "auth" };
  const keys = KEYS.filter((k) => userCan(user, specFor(k).module, "edit") || userCan(user, specFor(k).module, "create"));
  const data: Record<string, Record<string, unknown>[]> = {};
  await Promise.all(keys.map(async (k) => { const r = await listRecords(k); data[k] = r.ok ? (r.items ?? []).filter((x) => !x.archived) : []; }));
  // Known internal targets.
  const known = new Set(STATIC_ROUTES);
  const slugRoutes: [string, string][] = [["news", "/news/"], ["events", "/events/"], ["departments", "/academic/departments/"], ["programs", "/academic/programmes/"],
    ["staff_members", "/academic/faculty/"], ["labs", "/academic/laboratories/"], ["partnerships", "/partnerships/"], ["units", "/units-and-centres/"]];
  for (const [k, prefix] of slugRoutes) for (const x of data[k] ?? []) if (x.slug && x.status === "published") known.add(prefix + String(x.slug));
  let checked = 0;
  const linkOk = (href: unknown) => {
    if (typeof href !== "string" || !href) return true;
    if (/^https?:\/\//.test(href) || href.startsWith("mailto:") || href.startsWith("tel:")) return true; // external: not fetched
    checked++;
    const path = href.split(/[?#]/)[0].replace(/\/$/, "") || "/";
    return known.has(path) || path.startsWith("/portal") || path.startsWith("/api/files/") || /^\/(illustrations|media|documents|campus|brand)\//.test(path);
  };
  const rows: CompletenessRow[] = keys.map((key) => {
    const list = data[key] ?? [];
    const row: CompletenessRow = { key, total: list.length, published: 0, drafts: 0, underReview: 0, approved: 0, missingImage: 0, missingTranslation: 0, missingDocument: 0, brokenLinks: 0, illustrative: 0, pendingChanges: 0, issues: [] };
    for (const x of list) {
      const problems: string[] = [];
      const st = String(x.status ?? "");
      if (st === "published" || st === "active") row.published++; else if (st === "draft") row.drafts++; else if (st === "under_review") row.underReview++; else if (st === "approved") row.approved++;
      if (IMAGE_REQUIRED.has(key) && !x.image) { row.missingImage++; problems.push("image"); }
      const untranslated = Object.entries(x).some(([f, v]) => isLT(v) && !["illustrativeNote"].includes(f) && Boolean(v.en?.trim()) !== Boolean(v.ar?.trim()));
      if (untranslated) { row.missingTranslation++; problems.push("translation"); }
      if (key === "academic_documents" && !(x.file && (x.file as { url?: string }).url)) { row.missingDocument++; problems.push("document"); }
      const arr = (v: unknown) => (Array.isArray(v) ? (v as { url?: string }[]) : []);
      const links = [x.ctaHref, x.link, x.href, ...arr(x.links).map((l) => l?.url), ...arr(x.media).map((m) => m?.url)];
      const broken = links.filter((l) => !linkOk(l)).length;
      if (broken) { row.brokenLinks += broken; problems.push("link"); }
      if (x.illustrative) row.illustrative++;
      if (x.pending_revision) { row.pendingChanges++; problems.push("pending_changes"); }
      if (st === "under_review") problems.push("awaiting_approval");
      if (problems.length) row.issues.push({ id: String(x.id), title: title(x), problems });
    }
    return row;
  });
  return { rows, generatedAt: new Date().toISOString(), checkedLinks: checked };
}
