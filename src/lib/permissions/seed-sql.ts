import { ACTIONS, MODULES, ROLES, expandGrants } from "./matrix.ts";

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;

/** SQL for roles, modules and role_permissions (idempotent upserts). */
export function buildRbacSeedSql(): string {
  const lines: string[] = [];
  lines.push("-- GENERATED FILE — do not edit by hand.");
  lines.push("-- Source: src/lib/permissions/matrix.ts  ·  Regenerate: npm run db:generate-seed");
  lines.push("begin;");
  lines.push("");
  lines.push("insert into public.permission_actions (key, sort_order) values");
  lines.push(ACTIONS.map((a, i) => `  (${q(a)}, ${i + 1})`).join(",\n") + "\non conflict (key) do nothing;");
  lines.push("");
  lines.push("insert into public.modules (key, name_en, name_ar, category, sort_order) values");
  const mods = [{ key: "*", en: "All modules", ar: "جميع الوحدات", category: "system" }, ...MODULES];
  lines.push(
    mods.map((m, i) => `  (${q(m.key)}, ${q(m.en)}, ${q(m.ar)}, ${q(m.category)}, ${i})`).join(",\n") +
      "\non conflict (key) do update set name_en = excluded.name_en, name_ar = excluded.name_ar,\n" +
      "  category = excluded.category, sort_order = excluded.sort_order;",
  );
  lines.push("");
  lines.push("insert into public.roles (key, name_en, name_ar, description_en, description_ar, rank, is_system, is_privileged) values");
  lines.push(
    ROLES.map((r) => `  (${q(r.key)}, ${q(r.en)}, ${q(r.ar)}, ${q(r.descEn)}, ${q(r.descAr)}, ${r.rank}, ${r.system ? "true" : "false"}, ${r.privileged ? "true" : "false"})`).join(",\n") +
      "\non conflict (key) do update set name_en = excluded.name_en, name_ar = excluded.name_ar,\n" +
      "  description_en = excluded.description_en, description_ar = excluded.description_ar,\n" +
      "  rank = excluded.rank, is_system = excluded.is_system, is_privileged = excluded.is_privileged;",
  );
  lines.push("");
  lines.push("-- Default matrix. Existing customisations made through the admin UI are kept:");
  lines.push("-- rows are only inserted when missing.");
  lines.push("insert into public.role_permissions (role_key, module_key, action, scope) values");
  lines.push(
    expandGrants().map((g) => `  (${q(g.role)}, ${q(g.module)}, ${q(g.action)}, ${q(g.scope)})`).join(",\n") +
      "\non conflict (role_key, module_key, action) do nothing;",
  );
  lines.push("");
  lines.push("commit;");
  return lines.join("\n") + "\n";
}

import {
  ACADEMIC_YEARS, DEPARTMENTS, HERO_SLIDES, LEADERSHIP, NAVIGATION, NEWS_CATEGORIES, PAGES, PROGRAMS, SITE_SETTINGS,
} from "../../content/institution.ts";

const v = (x: unknown): string => {
  if (x === null || x === undefined) return "null";
  if (typeof x === "number") return String(x);
  if (typeof x === "boolean") return x ? "true" : "false";
  if (typeof x === "object") return `${q(JSON.stringify(x))}::jsonb`;
  return q(String(x));
};

function upsert(table: string, rows: Record<string, unknown>[], conflict: string, update: string[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const values = rows.map((r) => `  (${cols.map((c) => v(r[c])).join(", ")})`).join(",\n");
  const set = update.length ? `do update set ${update.map((c) => `${c} = excluded.${c}`).join(", ")}` : "do nothing";
  return `insert into public.${table} (${cols.join(", ")}) values\n${values}\non conflict (${conflict}) ${set};\n`;
}

/**
 * Verified institutional reference content. Safe to re-run: content rows are
 * inserted only when missing, so edits made through the CMS are never
 * overwritten (production data is never replaced by seed data).
 */
const SOCIAL_LABELS: Record<string, [string, string]> = {
  facebook: ["Facebook", "فيسبوك"], instagram: ["Instagram", "إنستغرام"], youtube: ["YouTube", "يوتيوب"], tiktok: ["TikTok", "تيك توك"],
  linkedin: ["LinkedIn", "لينكدإن"], x: ["X", "إكس"],
};

export function buildInstitutionSeedSql(): string {
  const pub = { status: "published" };
  const out: string[] = [
    "-- GENERATED FILE — do not edit by hand.",
    "-- Source: src/content/institution.ts  ·  Regenerate: npm run db:generate-seed",
    "-- Verified content from iu.edu.eg + placeholders marked pending_approval.",
    "-- Rows are inserted only when missing: CMS edits are never overwritten.",
    "begin;",
    "",
    upsert("academic_years", ACADEMIC_YEARS, "id", []),
    upsert("departments", DEPARTMENTS.map((d) => ({ ...d, ...pub })), "id", []),
    upsert("academic_programs", PROGRAMS.map((p) => ({ ...p, ...pub })), "id", []),
    upsert("cms_pages", PAGES.map((p) => ({ ...p, ...pub })), "id", []),
    upsert("faculty_profiles", LEADERSHIP.map(({ verification, source_url, ...p }) => ({
      ...p, ...pub, slug: "lamiaa-elrefaei", is_council_member: true, attributes: { verification, source_url },
    })), "id", []),
    upsert("cms_site_settings", SITE_SETTINGS, "key", []),
    upsert("cms_hero_slides", HERO_SLIDES.map((h) => ({ ...h, ...pub })), "id", []),
    upsert("cms_navigation_items", NAVIGATION.filter((n) => !n.parent_id), "id", []),
    upsert("cms_navigation_items", NAVIGATION.filter((n) => n.parent_id), "id", []),
    upsert("cms_categories", NEWS_CATEGORIES, "id", []),
    // Header social links (verified URLs from the official university website).
    upsert("cms_social_links", SITE_SETTINGS.filter((x) => x.key.startsWith("social.") && x.value_en).map((x, i) => ({
      id: `social-${x.key.slice(7)}`, platform: x.key.slice(7), label_en: SOCIAL_LABELS[x.key.slice(7)]?.[0] ?? x.key.slice(7), label_ar: SOCIAL_LABELS[x.key.slice(7)]?.[1] ?? x.key.slice(7),
      url: x.value_en, is_visible: true, sort_order: i + 1, verification: x.verification,
    })), "id", []),
    // Partnership categories (structure only; partnerships themselves are entered in the CMS).
    upsert("partnership_categories", [
      { id: "pc-industry", slug: "industry", name_en: "Industry", name_ar: "الصناعة", sort_order: 1 },
      { id: "pc-academic", slug: "academic", name_en: "Academic institutions", name_ar: "المؤسسات الأكاديمية", sort_order: 2 },
      { id: "pc-research", slug: "research", name_en: "Research", name_ar: "البحث العلمي", sort_order: 3 },
      { id: "pc-technology", slug: "technology", name_en: "Technology providers", name_ar: "مزودو التقنية", sort_order: 4 },
      { id: "pc-community", slug: "community", name_en: "Community", name_ar: "المجتمع", sort_order: 5 },
    ], "id", []),
    "commit;",
  ];
  return out.join("\n") + "\n";
}
