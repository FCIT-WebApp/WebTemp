"use client";

import { useState } from "react";
import {
  CalendarDays, FileText, Globe, Image as ImageIcon, LayoutTemplate, Link2, Megaphone, Microscope, Newspaper, Settings2,
  Building2, GraduationCap, Network, Users, ExternalLink,
} from "lucide-react";
import { useLang, L, type LText } from "@/lib/i18n";
import { useCollections } from "@/lib/collections";
import { canAct, useRole } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { CrudManager, StatusBadgeCell, type EntityDef } from "@/components/platform/crud-manager";
import { announcementsEntity, programsEntity, blogCategoriesEntity } from "@/components/platform/entity-schemas";
import {
  siteDepartmentsEntity, siteStaffEntity, siteLabsEntity, siteResearchEntity, sitePublicationsEntity, sitePartnershipsEntity,
  sitePartnershipCategoriesEntity, siteDocumentsEntity, siteActivitiesEntity, siteNewsEntity, siteEventsEntity, siteSocialEntity,
  sitePagesEntity, siteUnitsEntity, programsSiteEntity,
} from "@/components/platform/site-entities";
import { isPubliclyVisible } from "@/lib/workflow";

/* ============================================================
 * Content Management hub
 * ------------------------------------------------------------
 * One place to manage every public-website content type with
 * the publishing workflow Draft → Under review → Approved →
 * Published, scheduling and preview. The public website shows
 * published content only (enforced by RLS in live mode).
 * ============================================================ */

import { pagePath } from "@/lib/page-routes";

const verificationColumn = {
  key: "verification",
  label: L("Verification", "التحقق"),
  render: (x: any, t: (v: LText | string) => string) =>
    x.verification === "verified"
      ? <span className="text-[11px] font-bold text-success">{t(L("Verified", "مُتحقق"))}</span>
      : <span className="text-[11px] font-bold text-warning">{t(L("Pending approval", "بانتظار الاعتماد"))}</span>,
};

export const heroSlidesEntity: EntityDef = {
  key: "hero_slides",
  title: L("Homepage hero", "واجهة الصفحة الرئيسية"),
  singular: L("hero slide", "شريحة واجهة"),
  icon: LayoutTemplate,
  searchKeys: ["title", "subtitle"],
  workflow: { previewPath: () => "/" },
  columns: [
    { key: "image", label: L("Image", "الصورة"), render: (x) => <img src={x.image} alt="" className="h-10 w-16 rounded-md border border-border object-cover" /> },
    { key: "title", label: L("Title", "العنوان"), render: (x, t) => <span className="block max-w-[320px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "order", label: L("Order", "الترتيب") },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "draft"} /> },
  ],
  fields: [
    { key: "title", label: L("Headline", "العنوان الرئيسي"), type: "lang", required: true },
    { key: "subtitle", label: L("Supporting text", "النص المساند"), type: "lang" },
    { key: "image", label: L("Photograph", "الصورة"), type: "image", required: true },
    { key: "imageAlt", label: L("Image description (accessibility)", "وصف الصورة (لإمكانية الوصول)"), type: "lang" },
    { key: "ctaLabel", label: L("Button label", "نص الزر"), type: "lang" },
    { key: "ctaHref", label: L("Button link (e.g. /programs)", "رابط الزر (مثال: /programs)"), type: "text" },
    { key: "order", label: L("Display order", "ترتيب العرض"), type: "number" },
  ],
  defaults: { order: 1 },
};

export const pagesEntity: EntityDef = {
  key: "pages",
  title: L("Website pages", "صفحات الموقع"),
  singular: L("page", "صفحة"),
  icon: FileText,
  searchKeys: ["title", "slug", "summary"],
  workflow: { previewPath: (x) => pagePath(x.slug) },
  columns: [
    { key: "title", label: L("Page", "الصفحة"), render: (x, t) => <span className="block max-w-[280px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "slug", label: L("Address", "العنوان"), render: (x) => <code className="text-[11.5px]" dir="ltr">{pagePath(x.slug) ?? x.slug}</code> },
    verificationColumn,
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "draft"} /> },
  ],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "slug", label: L("Page address (slug) — the page is published at /pages/<slug>", "عنوان الصفحة (slug) — تُنشر الصفحة على /pages/<slug>"), type: "slug" },
    { key: "summary", label: L("Summary", "الملخص"), type: "lang", wide: true },
    { key: "body", label: L("Body (blank line between paragraphs)", "النص (سطر فارغ بين الفقرات)"), type: "langtext", wide: true },
    { key: "heroImage", label: L("Header photograph", "صورة الترويسة"), type: "image" },
    { key: "sections", label: L("Sections", "الأقسام"), type: "sections", wide: true },
    { key: "verification", label: L("Content verification", "التحقق من المحتوى"), type: "select", required: true, options: [
      { value: "verified", label: L("Verified official content", "محتوى رسمي مُتحقق") },
      { value: "pending_approval", label: L("Placeholder — pending administrative approval", "محتوى مؤقت — بانتظار الاعتماد") },
    ] },
    { key: "sourceUrl", label: L("Official source URL", "رابط المصدر الرسمي"), type: "text" },
  ],
  defaults: { verification: "pending_approval" },
};

export const researchHighlightsEntity: EntityDef = {
  key: "research_highlights",
  title: L("Research highlights", "أبرز البحوث"),
  singular: L("research highlight", "إبراز بحثي"),
  icon: Microscope,
  searchKeys: ["title", "summary"],
  workflow: { previewPath: () => "/research" },
  columns: [
    { key: "title", label: L("Title", "العنوان"), render: (x, t) => <span className="block max-w-[320px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "draft"} /> },
  ],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "summary", label: L("Summary", "الملخص"), type: "lang", wide: true },
    { key: "image", label: L("Image", "الصورة"), type: "image" },
    { key: "link", label: L("Link", "الرابط"), type: "text" },
    { key: "departmentId", label: L("Department", "القسم"), type: "select", optionsFrom: "departments" },
    { key: "order", label: L("Display order", "ترتيب العرض"), type: "number" },
  ],
};

export const siteSettingsEntity: EntityDef = {
  key: "site_settings",
  title: L("Contact & footer settings", "إعدادات التواصل والتذييل"),
  singular: L("setting", "إعداد"),
  icon: Settings2,
  searchKeys: ["id", "value"],
  columns: [
    { key: "id", label: L("Key", "المفتاح"), render: (x) => <code className="text-[11.5px]">{x.id}</code> },
    { key: "value", label: L("Value", "القيمة"), render: (x, t) => <span className="block max-w-[340px] truncate text-[13px]">{t(x.value) || "—"}</span> },
    verificationColumn,
  ],
  fields: [
    { key: "id", label: L("Setting key", "مفتاح الإعداد"), type: "text", required: true, hint: L("e.g. contact.hotline", "مثال: contact.hotline") },
    { key: "group", label: L("Group", "المجموعة"), type: "select", required: true, options: [
      { value: "identity", label: L("Identity", "الهوية") }, { value: "contact", label: L("Contact", "التواصل") },
      { value: "social", label: L("Social media", "التواصل الاجتماعي") }, { value: "footer", label: L("Footer", "التذييل") },
      { value: "external", label: L("External systems", "الأنظمة الخارجية") },
    ] },
    { key: "value", label: L("Value", "القيمة"), type: "lang", required: true },
    { key: "verification", label: L("Verification", "التحقق"), type: "select", required: true, options: [
      { value: "verified", label: L("Verified", "مُتحقق") }, { value: "pending_approval", label: L("Pending approval", "بانتظار الاعتماد") },
    ] },
    { key: "sourceUrl", label: L("Source URL", "رابط المصدر"), type: "text" },
  ],
  defaults: { group: "contact", verification: "pending_approval" },
};

export const navigationEntity: EntityDef = {
  key: "navigation",
  title: L("Navigation menus", "قوائم التنقل"),
  singular: L("menu item", "عنصر قائمة"),
  icon: Link2,
  searchKeys: ["label", "href"],
  filters: [{ key: "menu", label: L("Menu", "القائمة"), options: [
    { value: "header", label: L("Header", "الترويسة") }, { value: "quick_links", label: L("Quick links", "روابط سريعة") }, { value: "footer", label: L("Footer", "التذييل") },
  ] }],
  columns: [
    { key: "label", label: L("Label", "النص"), render: (x, t) => <span className={cn("text-[13px]", !x.parentId && "font-semibold")}>{x.parentId ? "— " : ""}{t(x.label)}</span> },
    { key: "href", label: L("Link", "الرابط"), render: (x) => <code className="text-[11.5px]">{x.href}</code> },
    { key: "menu", label: L("Menu", "القائمة") },
    { key: "order", label: L("Order", "الترتيب") },
  ],
  fields: [
    { key: "menu", label: L("Menu", "القائمة"), type: "select", required: true, options: [
      { value: "header", label: L("Header", "الترويسة") }, { value: "quick_links", label: L("Quick links", "روابط سريعة") }, { value: "footer", label: L("Footer", "التذييل") },
    ] },
    { key: "label", label: L("Label", "النص"), type: "lang", required: true },
    { key: "href", label: L("Link (/path or https://…)", "الرابط (/مسار أو https://…)"), type: "text", required: true },
    { key: "parentId", label: L("Parent item", "العنصر الأب"), type: "select", optionsFrom: "navigation", optionLabelKey: "label" },
    { key: "external", label: L("Opens another website", "يفتح موقعاً آخر"), type: "boolean" },
    { key: "visible", label: L("Visible", "ظاهر"), type: "boolean" },
    { key: "order", label: L("Display order", "ترتيب العرض"), type: "number" },
  ],
  defaults: { menu: "header", visible: true, external: false, order: 10 },
};

const withWorkflow = (e: EntityDef, previewPath: (x: any) => string | null): EntityDef => ({ ...e, workflow: { previewPath } });

const SECTIONS: { id: string; entity: EntityDef; icon: React.ElementType; group: LText }[] = [
  { id: "hero", entity: heroSlidesEntity, icon: LayoutTemplate, group: L("Homepage", "الرئيسية") },
  { id: "announcements", entity: withWorkflow(announcementsEntity, () => "/#announcements"), icon: Megaphone, group: L("Homepage", "الرئيسية") },
  { id: "pages", entity: sitePagesEntity, icon: FileText, group: L("Pages", "الصفحات") },
  { id: "news", entity: siteNewsEntity, icon: Newspaper, group: L("News & events", "الأخبار والفعاليات") },
  { id: "events", entity: siteEventsEntity, icon: CalendarDays, group: L("News & events", "الأخبار والفعاليات") },
  { id: "news_categories", entity: blogCategoriesEntity, icon: Link2, group: L("News & events", "الأخبار والفعاليات") },
  { id: "activities", entity: siteActivitiesEntity, icon: ImageIcon, group: L("News & events", "الأخبار والفعاليات") },
  { id: "departments", entity: siteDepartmentsEntity, icon: Building2, group: L("Academic", "الأكاديمي") },
  { id: "programs", entity: programsSiteEntity(programsEntity), icon: GraduationCap, group: L("Academic", "الأكاديمي") },
  { id: "faculty", entity: siteStaffEntity, icon: Users, group: L("Academic", "الأكاديمي") },
  { id: "labs", entity: siteLabsEntity, icon: Microscope, group: L("Academic", "الأكاديمي") },
  { id: "documents", entity: siteDocumentsEntity, icon: FileText, group: L("Academic", "الأكاديمي") },
  { id: "units", entity: siteUnitsEntity, icon: Network, group: L("Units & centres", "الوحدات والمراكز") },
  { id: "research", entity: siteResearchEntity, icon: Microscope, group: L("Research & partners", "البحث والشراكات") },
  { id: "publications", entity: sitePublicationsEntity, icon: FileText, group: L("Research & partners", "البحث والشراكات") },
  { id: "partnerships", entity: sitePartnershipsEntity, icon: Globe, group: L("Research & partners", "البحث والشراكات") },
  { id: "partnership_categories", entity: sitePartnershipCategoriesEntity, icon: Link2, group: L("Research & partners", "البحث والشراكات") },
  { id: "social", entity: siteSocialEntity, icon: Globe, group: L("Site", "الموقع") },
  { id: "settings", entity: siteSettingsEntity, icon: Settings2, group: L("Site", "الموقع") },
  { id: "navigation", entity: navigationEntity, icon: Link2, group: L("Site", "الموقع") },
];

const EMPTY: any[] = [];

function useWorkflowCounts(key: string) {
  // Stable empty array: a new [] per call would re-render forever (useSyncExternalStore).
  const items = useCollections((s) => s.data[key]) ?? EMPTY;
  const live = items.filter((x: any) => !x.archived);
  return {
    review: live.filter((x: any) => x.status === "under_review").length,
    drafts: live.filter((x: any) => (x.status ?? "draft") === "draft").length,
    published: live.filter((x: any) => isPubliclyVisible(x)).length,
  };
}

function SectionButton({ s, active, onClick }: { s: (typeof SECTIONS)[number]; active: boolean; onClick: () => void }) {
  const { t } = useLang();
  const c = useWorkflowCounts(s.entity.key);
  const Icon = s.icon;
  return (
    <button type="button" onClick={onClick} aria-current={active ? "true" : undefined}
      className={cn("flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-start text-[13.5px] transition-colors",
        active ? "bg-brand text-white" : "text-ink hover:bg-brand-soft")}>
      <Icon className="size-4 shrink-0" aria-hidden />
      <span className="flex-1 truncate font-medium">{t(s.entity.title)}</span>
      {s.entity.workflow && c.review > 0 && (
        <span className={cn("rounded-full px-1.5 text-[11px] font-bold", active ? "bg-white/20" : "bg-warning/15 text-warning")}>{c.review}</span>
      )}
    </button>
  );
}

export function CmsHub({ initial, focusId }: { initial?: string; focusId?: string }) {
  const { t } = useLang();
  const role = useRole();
  const visible = SECTIONS.filter((s) => canAct(role, "edit", s.entity.key) || canAct(role, "create", s.entity.key) || canAct(role, "approve", s.entity.key));
  const [active, setActive] = useState(visible.find((s) => s.id === initial || s.entity.key === initial)?.id ?? visible[0]?.id);
  const current = visible.find((s) => s.id === active);
  const groups = [...new Set(visible.map((s) => s.group.en))];

  const totals = visible.filter((s) => s.entity.workflow).map((s) => s.entity.key);
  const data = useCollections((s) => s.data);
  const awaiting = totals.reduce((n, k) => n + (data[k] ?? []).filter((x: any) => !x.archived && x.status === "under_review").length, 0);

  if (!visible.length) {
    return <p className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">{t(L("Your role has no website content permissions.", "لا يملك دورك صلاحيات على محتوى الموقع."))}</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-5 py-4">
        <div>
          <p className="text-[15px] font-semibold text-brand-ink">{t(L("Publishing workflow", "مسار النشر"))}</p>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {t(L("Draft → Under review → Approved → Published. Only published content appears on the public website.", "مسودة ← قيد المراجعة ← معتمد ← منشور. لا يظهر على الموقع العام إلا المحتوى المنشور."))}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {awaiting > 0 && (
            <span className="rounded-full bg-warning/15 px-3 py-1 text-[12.5px] font-bold text-warning">
              {t(L(`${awaiting} awaiting review`, `${awaiting} بانتظار المراجعة`))}
            </span>
          )}
          <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-[13px] font-semibold text-brand-ink hover:bg-brand-soft">
            <Globe className="size-4" aria-hidden /> {t(L("Open public website", "فتح الموقع العام"))} <ExternalLink className="size-3" aria-hidden />
          </a>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label={t(L("Content types", "أنواع المحتوى"))} className="space-y-4 rounded-lg border border-border bg-card p-3 lg:self-start">
          {groups.map((g) => (
            <div key={g}>
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{t(visible.find((s) => s.group.en === g)!.group)}</p>
              {visible.filter((s) => s.group.en === g).map((s) => (
                <SectionButton key={s.id} s={s} active={s.id === active} onClick={() => setActive(s.id)} />
              ))}
            </div>
          ))}
        </nav>
        <div className="min-w-0">{current && <CrudManager key={current.id} entity={current.entity} autoOpen={focusId && (current.id === initial || current.entity.key === initial) ? { id: focusId } : undefined} />}</div>
      </div>
    </div>
  );
}

