import "server-only";

import { cache } from "react";
import { readState } from "@/server/demo/store";
import { L, type LText } from "@/lib/i18n-core";
import * as INST from "@/content/institution";
import type { PageSection, Verification } from "@/content/institution";

export type Pub<T> = T & { isSample?: boolean };

export type PublicPage = {
  slug: string; title: LText; summary: LText | null; body: LText | null; sections: PageSection[];
  heroImage: string | null; verification: Verification; sourceUrl: string | null; status?: string;
};
export type PublicDepartment = { id: string; slug: string; code: string | null; name: LText; summary: LText | null; description: LText | null; verification: Verification; sourceUrl: string | null };
export type PublicProgram = {
  id: string; slug: string; name: LText; summary: LText | null; description: LText | null; degreeLevel: string;
  creditHours: number | null; language: string | null; tracks: LText[]; careerPaths: LText[];
  departmentId: string | null; verification: Verification; sourceUrl: string | null;
};
export type PublicPerson = {
  id: string; name: LText; position: LText | null; rank: string; departmentId: string | null;
  interests: LText | null; bio: LText | null; photo: string | null; email: string | null; isLeadership: boolean;
  verification: Verification; sourceUrl: string | null;
};
export type PublicNews = Pub<{ id: string; slug: string; title: LText; excerpt: LText | null; body: LText | null; image: string | null; date: string | null; category: LText | null; author: string | null }>;
export type PublicEvent = Pub<{ id: string; slug: string; title: LText; description: LText | null; location: LText | null; startsAt: string; endsAt: string | null; image: string | null; registrationUrl: string | null }>;
export type PublicAnnouncement = Pub<{ id: string; title: LText; body: LText | null; date: string | null; pinned: boolean; link: string | null }>;
export type HeroSlide = { id: string; title: LText; subtitle: LText | null; image: string; imageAlt: LText | null; ctaLabel: LText | null; ctaHref: string | null };
export type NavItem = { id: string; label: LText; href: string; external: boolean; children: NavItem[] };
export type Settings = Record<string, { value: LText | null; verification: Verification }>;
export type Highlight = { id: string; title: LText; summary: LText | null; image: string | null; link: string | null };

type Row = Record<string, any>;

const lt = (row: Row, col: string): LText | null =>
  row[`${col}_en`] || row[`${col}_ar`] ? L(row[`${col}_en`] ?? "", row[`${col}_ar`] ?? row[`${col}_en`] ?? "") : null;

export const getSettings = cache(async (): Promise<Settings> => {
  const out: Settings = {};
  for (const s of INST.SITE_SETTINGS) {
    out[s.key] = { value: s.value_en || s.value_ar ? L(s.value_en ?? "", s.value_ar ?? s.value_en ?? "") : null, verification: s.verification };
  }
  return out;
});

export const getNavigation = cache(async (menu: "header" | "quick_links" | "footer" = "header"): Promise<NavItem[]> => {
  const flat = INST.NAVIGATION.filter((n) => n.menu === menu)
    .map((n) => ({ id: n.id, parent: n.parent_id, label: L(n.label_en, n.label_ar), href: n.href, external: n.is_external, order: n.sort_order }));
  const byParent = (p: string | null): NavItem[] =>
    flat.filter((n) => n.parent === p).sort((a, b) => a.order - b.order)
      .map((n) => ({ id: n.id, label: n.label, href: n.href, external: n.external, children: byParent(n.id) }));
  return byParent(null);
});

function pageFromSeed(p: INST.SeedPage): PublicPage {
  return {
    slug: p.slug, title: L(p.title_en, p.title_ar),
    summary: p.summary_en ? L(p.summary_en, p.summary_ar ?? "") : null,
    body: p.body_en ? L(p.body_en, p.body_ar ?? "") : null,
    sections: p.sections, heroImage: p.hero_image_url, verification: p.verification, sourceUrl: p.source_url,
  };
}

export const getPage = cache(async (slug: string, _preview = false): Promise<PublicPage | null> => {
  const p = INST.PAGES.find((x) => x.slug === slug);
  return p ? pageFromSeed(p) : null;
});

export const getHeroSlides = cache(async (): Promise<HeroSlide[]> => {
  const map = (r: Row): HeroSlide => ({
    id: r.id, title: L(r.title_en, r.title_ar), subtitle: lt(r, "subtitle"), image: r.image_url,
    imageAlt: lt(r, "image_alt"), ctaLabel: lt(r, "cta_label"), ctaHref: r.cta_href,
  });
  return INST.HERO_SLIDES.map((h) => map(h as unknown as Row));
});

export const listDepartments = cache(async (): Promise<PublicDepartment[]> => {
  const src = INST.DEPARTMENTS as unknown as Row[];
  return src.map((r) => ({
    id: r.id, slug: r.slug, code: r.code ?? null, name: L(r.name_en, r.name_ar), summary: lt(r, "summary"),
    description: lt(r, "description"), verification: r.verification, sourceUrl: r.source_url ?? null,
  }));
});

export async function getDepartment(slug: string) {
  return (await listDepartments()).find((d) => d.slug === slug) ?? null;
}

const asLTextList = (v: unknown): LText[] =>
  Array.isArray(v) ? v.filter((x) => x && typeof x === "object").map((x: any) => L(x.en ?? "", x.ar ?? x.en ?? "")) : [];

export const listPrograms = cache(async (): Promise<PublicProgram[]> => {
  const src = INST.PROGRAMS as unknown as Row[];
  return src.map((r) => ({
    id: r.id, slug: r.slug, name: L(r.name_en, r.name_ar), summary: lt(r, "summary"), description: lt(r, "description"),
    degreeLevel: r.degree_level, creditHours: r.credit_hours ?? null, language: r.language_of_instruction ?? null,
    tracks: asLTextList(r.tracks), careerPaths: asLTextList(r.career_paths), departmentId: r.department_id ?? null,
    verification: r.verification, sourceUrl: r.source_url ?? null,
  }));
});

export async function getProgram(slug: string) {
  return (await listPrograms()).find((p) => p.slug === slug) ?? null;
}

export const listPeople = cache(async (): Promise<PublicPerson[]> => {
  const src = INST.LEADERSHIP as unknown as Row[];
  return src.map((r) => ({
    id: r.id, name: L(r.full_name_en, r.full_name_ar), position: lt(r, "position"), rank: r.academic_rank,
    departmentId: r.department_id ?? null, interests: lt(r, "research_interests"), bio: lt(r, "bio"),
    photo: r.photo_url ?? null, email: r.email ?? null, isLeadership: Boolean(r.is_leadership),
    verification: (r.verification ?? r.attributes?.verification ?? "pending_approval") as Verification,
    sourceUrl: r.source_url ?? r.attributes?.source_url ?? null,
  }));
});

const CLAIM = /accredit|ranking|اعتماد|تصنيف/i;
const noClaims = (x: { title: LText }) => !CLAIM.test(`${x.title.en} ${x.title.ar}`);

async function cmsNewsFromStore(): Promise<PublicNews[]> {
  const s = await readState();
  const cats = s.data.blog_categories ?? [];
  return (s.data.news ?? [])
    .filter((r) => r.status === "published" && !r.archived)
    .map((r) => ({
      id: String(r.id), slug: String(r.slug ?? r.id), title: r.title as LText, excerpt: (r.excerpt as LText) ?? null, body: (r.body as LText) ?? null,
      image: (r.image as string) ?? null, date: (r.date as string) ?? null,
      category: (() => { const c = cats.find((x) => x.id === r.categoryId); return c ? (c.name as LText) : null; })(),
      author: (r.author as string) ?? null, isSample: false,
    }))
    .filter(noClaims)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

async function sampleNews(): Promise<PublicNews[]> {
  const { buildPostsSeed, blogCategories } = await import("@/lib/data/v3-seeds");
  return buildPostsSeed().map((n: any) => ({
    id: n.id, slug: n.id, title: n.title, excerpt: n.excerpt ?? null, body: n.body ?? null, image: n.image ?? null,
    date: n.date ?? null, category: blogCategories.find((c: any) => c.id === n.categoryId)?.name ?? null,
    author: null, isSample: true,
  })).filter(noClaims).sort((a: PublicNews, b: PublicNews) => String(b.date).localeCompare(String(a.date)));
}

export const listNews = cache(async (preview = false): Promise<PublicNews[]> => {
  const cms = await cmsNewsFromStore();
  if (cms.length && !preview) return cms;
  return sampleNews();
});

export async function getNews(slug: string, preview = false) {
  return (await listNews(preview)).find((n) => n.slug === slug) ?? null;
}

async function sampleEvents(): Promise<PublicEvent[]> {
  const { events } = await import("@/lib/data/core");
  return events.map((e: any) => ({
    id: e.id, slug: e.id, title: e.title, description: e.kind ?? null, location: e.location ?? null,
    startsAt: `${e.date}T09:00:00+02:00`, endsAt: null, image: null, registrationUrl: null, isSample: true,
  }));
}

export const listEvents = cache(async (): Promise<PublicEvent[]> => sampleEvents());

export async function getEvent(slug: string) {
  return (await listEvents()).find((e) => e.slug === slug) ?? null;
}

export const listAnnouncements = cache(async (): Promise<PublicAnnouncement[]> => {
  const { announcements } = await import("@/lib/data/core");
  return announcements.filter(noClaims).slice(0, 3).map((a: any) => ({
    id: a.id, title: a.title, body: a.body ?? null, date: a.date ?? null, pinned: false, link: null, isSample: true,
  }));
});

export const listResearchHighlights = cache(async (): Promise<Highlight[]> => []);

export const CONTENT_MODE = "demo" as const;