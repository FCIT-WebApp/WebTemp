"use client";

import {
  Newspaper, CalendarDays, Megaphone, Users, ShieldCheck, FolderCheck, Target,
  UsersRound, TrendingUp, FileText, Inbox, ClipboardList, BookOpen, Scale,
  BookMarked, FileBadge, FlaskConical, Award, LifeBuoy, Briefcase, Monitor,
  Keyboard, Building2, GraduationCap, Handshake, Video, Camera, Quote,
  Sparkles, FileSpreadsheet, UserCog, Share2,
} from "lucide-react";
import { L, type LText, statusMeta } from "@/lib/i18n";
import { rankLabels, type RankKey } from "@/lib/data/staff";
import { getCollection } from "@/lib/collections";
import type { EntityDef } from "./crud-manager";
import { StatusBadgeCell } from "./crud-manager";

/* ============================================================
 * Entity registry — one schema per managed collection.
 * Each drives the generic CrudManager admin interface.
 * ============================================================ */

const rankOptions = (Object.keys(rankLabels) as RankKey[]).map((r) => ({
  value: r,
  label: rankLabels[r],
}));

const statusOptions = (keys: string[]) =>
  keys.map((k) => ({ value: k, label: (statusMeta as any)[k]?.label ?? L(k, k) }));

const kindSelect = (opts: { value: string; label: LText }[]) => ({
  type: "select" as const,
  options: opts,
});

/* ---------- College Portal content ---------- */

/** Resolve a record from another collection for column rendering. */
const refName = (key: string, id: unknown, labelKey = "name"): LText => {
  const row = getCollection(key).find((x: any) => String(x.id) === String(id));
  return (row?.[labelKey] ?? row?.name ?? row?.title ?? L("—", "—")) as LText;
};

export const newsEntity: EntityDef = {
  key: "news",
  title: L("News & Blog Posts", "الأخبار والمقالات"),
  singular: L("post", "مقال"),
  icon: Newspaper,
  searchKeys: ["title", "excerpt", "tags", "author"],
  filters: [
    { key: "categoryId", label: L("Category", "الفئة"), optionsFrom: "blog_categories" },
    { key: "status", label: L("Status", "الحالة"), options: [
      { value: "published", label: L("Published", "منشور") },
      { value: "draft", label: L("Draft", "مسودة") },
    ] },
  ],
  columns: [
    { key: "image", label: L("Image", "الصورة"), render: (x) => <img src={x.image} alt="" className="h-10 w-16 rounded-md border border-border object-cover" /> },
    { key: "title", label: L("Title", "العنوان"), render: (x, t) => <span className="block max-w-[320px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "categoryId", label: L("Category", "الفئة"), render: (x, t) => <span className="text-xs font-medium text-secondary">{t(refName("blog_categories", x.categoryId))}</span> },
    { key: "author", label: L("Author", "الكاتب"), render: (x) => <span className="text-xs">{x.author ?? "—"}</span> },
    { key: "date", label: L("Date", "التاريخ"), render: (x) => <span className="text-xs">{x.date}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "published"} /> },
  ],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "categoryId", label: L("Category", "الفئة"), type: "select", required: true, optionsFrom: "blog_categories" },
    { key: "excerpt", label: L("Short description", "وصف مختصر"), type: "lang", required: true },
    { key: "body", label: L("Full article (blank line between paragraphs)", "النص الكامل (سطر فارغ بين الفقرات)"), type: "langtext", required: true, wide: true },
    { key: "image", label: L("Featured image", "الصورة البارزة"), type: "image" },
    { key: "date", label: L("Publication date", "تاريخ النشر"), type: "date", required: true },
    { key: "author", label: L("Author", "الكاتب"), type: "text" },
    { key: "readTime", label: L("Read time (minutes)", "مدة القراءة (دقائق)"), type: "text" },
    { key: "tags", label: L("Tags (comma-separated)", "الوسوم (مفصولة بفاصلة)"), type: "text", hint: L("e.g. AI, hackathon, FCIT", "مثال: ذكاء اصطناعي، هاكاثون") },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: [
      { value: "published", label: L("Published", "منشور") },
      { value: "draft", label: L("Draft — hidden from the public site", "مسودة — مخفية عن الموقع العلني") },
    ] },
  ],
  defaults: { status: "draft", tags: [], author: "Media Office" },
};

export const blogCategoriesEntity: EntityDef = {
  key: "blog_categories",
  title: L("Blog Categories", "فئات المدونة"),
  singular: L("category", "فئة"),
  icon: Newspaper,
  searchKeys: ["name", "description"],
  columns: [
    { key: "name", label: L("Category", "الفئة"), render: (x, t) => <span className="text-[13px] font-semibold">{t(x.name)}</span> },
    { key: "description", label: L("Description", "الوصف"), render: (x, t) => <span className="block max-w-[320px] truncate text-xs">{t(x.description)}</span> },
    { key: "order", label: L("Order", "الترتيب"), render: (x) => <span className="text-xs font-bold">{x.order ?? 0}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "active"} /> },
  ],
  fields: [
    { key: "name", label: L("Name", "الاسم"), type: "lang", required: true },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "order", label: L("Display order", "ترتيب العرض"), type: "number" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["active", "draft"]) },
  ],
  defaults: { status: "active", order: 10 },
};

export const eventsEntity: EntityDef = {
  key: "events",
  title: L("Events", "الفعاليات"),
  singular: L("event", "فعالية"),
  icon: CalendarDays,
  searchKeys: ["title", "location", "kind"],
  columns: [
    { key: "title", label: L("Event", "الفعالية"), render: (x, t) => <span className="block max-w-[300px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "date", label: L("Date", "التاريخ"), render: (x) => <span className="text-xs">{x.date}</span> },
    { key: "location", label: L("Location", "المكان"), render: (x, t) => <span className="text-xs">{t(x.location)}</span> },
    { key: "kind", label: L("Kind", "النوع"), render: (x, t) => <span className="text-xs font-medium text-secondary">{t(x.kind)}</span> },
  ],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "date", label: L("Date", "التاريخ"), type: "date", required: true },
    { key: "time", label: L("Time", "الوقت"), type: "lang" },
    { key: "location", label: L("Location", "المكان"), type: "lang", required: true },
    { key: "kind", label: L("Kind", "النوع"), type: "lang", required: true },
  ],
};

export const announcementsEntity: EntityDef = {
  key: "announcements",
  title: L("Announcements", "الإعلانات"),
  singular: L("announcement", "إعلان"),
  icon: Megaphone,
  searchKeys: ["title", "body"],
  columns: [
    { key: "title", label: L("Announcement", "الإعلان"), render: (x, t) => <span className="block max-w-[360px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "date", label: L("Date", "التاريخ"), render: (x) => <span className="text-xs">{x.date}</span> },
    { key: "pinned", label: L("Pinned", "مثبّت"), render: (x) => (x.pinned ? <span className="text-[11px] font-bold text-warning">★</span> : <span className="text-xs text-muted-foreground">—</span>) },
  ],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "body", label: L("Body", "النص"), type: "langtext", required: true, wide: true },
    { key: "date", label: L("Date", "التاريخ"), type: "date", required: true },
    { key: "pinned", label: L("Pinned to top", "تثبيت في الأعلى"), type: "boolean" },
  ],
  defaults: { pinned: false },
};

export const galleryEntity: EntityDef = {
  key: "gallery",
  title: L("Photo Gallery", "معرض الصور"),
  singular: L("photo", "صورة"),
  icon: Camera,
  searchKeys: ["title", "album"],
  filters: [{ key: "album", label: L("Album", "الألبوم"), options: [
    { value: "Campus", label: L("Campus", "الحرم الجامعي") },
    { value: "Faculty", label: L("Faculty", "الكلية") },
    { value: "Events", label: L("Events", "الفعاليات") },
    { value: "Sports", label: L("Sports", "الرياضة") },
    { value: "Research", label: L("Research", "البحث العلمي") },
  ] }],
  columns: [
    { key: "image", label: L("Photo", "الصورة"), render: (x) => <img src={x.image} alt="" className="h-10 w-16 rounded-md border border-border object-cover" /> },
    { key: "title", label: L("Title", "العنوان"), render: (x, t) => <span className="block max-w-[260px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "album", label: L("Album", "الألبوم"), render: (x, t) => <span className="text-xs font-medium text-secondary">{t(x.album)}</span> },
    { key: "date", label: L("Date", "التاريخ"), render: (x) => <span className="text-xs">{x.date}</span> },
  ],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "album", label: L("Album", "الألبوم"), type: "select", required: true, options: [
      { value: "Campus", label: L("Campus", "الحرم الجامعي") },
      { value: "Faculty", label: L("Faculty", "الكلية") },
      { value: "Events", label: L("Events", "الفعاليات") },
      { value: "Sports", label: L("Sports", "الرياضة") },
      { value: "Research", label: L("Research", "البحث العلمي") },
    ] },
    { key: "image", label: L("Photo", "الصورة"), type: "image", required: true },
    { key: "date", label: L("Date", "التاريخ"), type: "date", required: true },
  ],
};

export const videosEntity: EntityDef = {
  key: "videos",
  title: L("Videos", "الفيديوهات"),
  singular: L("video", "فيديو"),
  icon: Video,
  searchKeys: ["title", "category"],
  columns: [
    { key: "poster", label: L("Poster", "الغلاف"), render: (x) => <img src={x.poster} alt="" className="h-10 w-16 rounded-md border border-border object-cover" /> },
    { key: "title", label: L("Title", "العنوان"), render: (x, t) => <span className="block max-w-[300px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "kind", label: L("Source", "المصدر"), render: (x) => <span className="text-xs font-medium">{x.kind === "embed" ? "YouTube" : "Upload"}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "kind", label: L("Source", "المصدر"), type: "select", required: true, options: [
      { value: "embed", label: L("YouTube embed", "تضمين يوتيوب") },
      { value: "upload", label: L("Uploaded file", "ملف مرفوع") },
    ] },
    { key: "url", label: L("Video URL", "رابط الفيديو"), type: "text", required: true, hint: L("YouTube embed URL or file link", "رابط تضمين يوتيوب أو رابط ملف") },
    { key: "poster", label: L("Poster image", "صورة الغلاف"), type: "image", required: true },
    { key: "category", label: L("Category", "الفئة"), type: "lang" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["active", "draft"]) },
  ],
  defaults: { kind: "embed", status: "active" },
};

export const partnershipsEntity: EntityDef = {
  key: "partnerships",
  title: L("Partnerships", "الشراكات"),
  singular: L("partnership", "شراكة"),
  icon: Handshake,
  searchKeys: ["name", "field", "kind"],
  filters: [
    { key: "categoryId", label: L("Category", "الفئة"), optionsFrom: "partnership_categories" },
    { key: "status", label: L("Status", "الحالة"), options: [
      { value: "published", label: L("Published", "منشورة") },
      { value: "draft", label: L("Draft", "مسودة") },
    ] },
  ],
  columns: [
    { key: "logo", label: L("Logo", "الشعار"), render: (x) => x.logo
      ? <img src={x.logo} alt="" className="h-10 w-16 rounded-md border border-border object-contain p-0.5" />
      : <span className="text-xs text-muted-foreground">—</span> },
    { key: "name", label: L("Organization", "الجهة"), render: (x, t) => <span className="block max-w-[240px] truncate text-[13px] font-semibold">{t(x.name)}</span> },
    { key: "categoryId", label: L("Category", "الفئة"), render: (x, t) => <span className="text-xs">{t(refName("partnership_categories", x.categoryId))}</span> },
    { key: "field", label: L("Field", "المجال"), render: (x, t) => <span className="text-xs">{t(x.field)}</span> },
    { key: "since", label: L("Since", "منذ"), render: (x) => <span className="text-xs">{x.since}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "published"} /> },
  ],
  fields: [
    { key: "name", label: L("Organization name", "اسم الجهة"), type: "lang", required: true },
    { key: "categoryId", label: L("Category", "الفئة"), type: "select", required: true, optionsFrom: "partnership_categories" },
    { key: "field", label: L("Field", "المجال"), type: "lang", required: true },
    { key: "kind", label: L("Partnership type", "نوع الشراكة"), type: "lang", required: true },
    { key: "since", label: L("Start year", "سنة البدء"), type: "number" },
    { key: "website", label: L("Official website", "الموقع الرسمي"), type: "text" },
    { key: "logo", label: L("Partner logo", "شعار الجهة"), type: "image" },
    { key: "agreement", label: L("Agreement document", "وثيقة الاتفاق"), type: "file" },
    { key: "description", label: L("About the partnership", "عن الشراكة"), type: "lang", wide: true, required: true },
    { key: "objectives", label: L("Partnership objectives", "أهداف الشراكة"), type: "lang", wide: true },
    { key: "benefits", label: L("Benefits & activities", "المزايا والأنشطة"), type: "lang", wide: true },
    { key: "collaboration", label: L("Collaboration areas", "مجالات التعاون"), type: "lang", wide: true },
    { key: "applyInfo", label: L("Application / contact info", "بيانات التقديم والتواصل"), type: "lang", wide: true },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: [
      { value: "published", label: L("Published", "منشورة") },
      { value: "draft", label: L("Draft — hidden from the public site", "مسودة — مخفية عن الموقع العلني") },
    ] },
  ],
  defaults: { status: "published" },
};

export const partnershipCategoriesEntity: EntityDef = {
  key: "partnership_categories",
  title: L("Partnership Categories", "فئات الشراكات"),
  singular: L("category", "فئة"),
  icon: Handshake,
  searchKeys: ["name", "description"],
  columns: [
    { key: "name", label: L("Category", "الفئة"), render: (x, t) => <span className="text-[13px] font-semibold">{t(x.name)}</span> },
    { key: "description", label: L("Description", "الوصف"), render: (x, t) => <span className="block max-w-[320px] truncate text-xs">{t(x.description)}</span> },
    { key: "order", label: L("Order", "الترتيب"), render: (x) => <span className="text-xs font-bold">{x.order ?? 0}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "active"} /> },
  ],
  fields: [
    { key: "name", label: L("Name", "الاسم"), type: "lang", required: true },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "order", label: L("Display order", "ترتيب العرض"), type: "number" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["active", "draft"]) },
  ],
  defaults: { status: "active", order: 10 },
};

export const testimonialsEntity: EntityDef = {
  key: "testimonials",
  title: L("Testimonials", "آراء وشهادات"),
  singular: L("testimonial", "رأي"),
  icon: Quote,
  searchKeys: ["name", "role"],
  columns: [
    { key: "name", label: L("Name", "الاسم"), render: (x, t) => <span className="text-[13px] font-semibold">{t(x.name)}</span> },
    { key: "role", label: L("Role", "الصفة"), render: (x, t) => <span className="text-xs">{t(x.role)}</span> },
    { key: "rating", label: L("Rating", "التقييم"), render: (x) => <span className="text-xs font-bold text-warning">{"★".repeat(x.rating ?? 5)}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "name", label: L("Name", "الاسم"), type: "lang", required: true },
    { key: "role", label: L("Role / class", "الصفة / الدفعة"), type: "lang", required: true },
    { key: "quote", label: L("Quote", "الرأي"), type: "langtext", required: true, wide: true },
    { key: "rating", label: L("Rating (1-5)", "التقييم (1-5)"), type: "number" },
    { key: "status", label: L("Moderation status", "حالة الاعتماد"), type: "status", options: statusOptions(["approved", "pending"]) },
  ],
  defaults: { status: "pending", rating: 5 },
};

export const studentLifeEntity: EntityDef = {
  key: "student_life",
  title: L("Student Life", "الحياة الطلابية"),
  singular: L("item", "عنصر"),
  icon: Sparkles,
  searchKeys: ["title", "description"],
  filters: [{ key: "category", label: L("Category", "الفئة"), options: [
    { value: "hubs", label: L("Hubs", "المساحات") },
    { value: "living", label: L("Living", "الإقامة") },
    { value: "sports", label: L("Sports & Fitness", "الرياضة واللياقة") },
    { value: "library", label: L("Library", "المكتبة") },
    { value: "cafeterias", label: L("Cafeterias", "الكافتيريات") },
    { value: "clubs", label: L("Clubs", "الأندية") },
  ] }],
  columns: [
    { key: "image", label: L("Image", "الصورة"), render: (x) => <img src={x.image} alt="" className="h-10 w-16 rounded-md border border-border object-cover" /> },
    { key: "title", label: L("Title", "العنوان"), render: (x, t) => <span className="block max-w-[260px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "category", label: L("Category", "الفئة"), render: (x, t) => {
      const map: Record<string, LText> = { hubs: L("Hubs", "المساحات"), living: L("Living", "الإقامة"), sports: L("Sports & Fitness", "الرياضة واللياقة"), library: L("Library", "المكتبة"), cafeterias: L("Cafeterias", "الكافتيريات"), clubs: L("Clubs", "الأندية"), testimonials: L("Testimonials", "آراء") };
      return <span className="text-xs font-medium text-secondary">{t(map[x.category] ?? L(x.category, x.category))}</span>;
    } },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "category", label: L("Category", "الفئة"), type: "select", required: true, options: [
      { value: "hubs", label: L("Hubs", "المساحات") },
      { value: "living", label: L("Living", "الإقامة") },
      { value: "sports", label: L("Sports & Fitness", "الرياضة واللياقة") },
      { value: "library", label: L("Library", "المكتبة") },
      { value: "cafeterias", label: L("Cafeterias", "الكافتيريات") },
      { value: "clubs", label: L("Clubs", "الأندية") },
      { value: "testimonials", label: L("Testimonials", "آراء الطلاب") },
    ] },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "image", label: L("Image", "الصورة"), type: "image", required: true },
    { key: "link", label: L("External link (optional)", "رابط خارجي (اختياري)"), type: "text", hint: L("https://… — opens in a new tab", "https://… — يُفتح في تبويب جديد") },
    { key: "hours", label: L("Opening hours / details", "ساعات العمل / تفاصيل"), type: "lang" },
    { key: "order", label: L("Display order", "ترتيب العرض"), type: "number" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["active", "draft"]) },
  ],
  defaults: { status: "active", order: 10 },
};

export const orgChartsEntity: EntityDef = {
  key: "org_charts",
  title: L("Organizational Charts", "الهياكل التنظيمية"),
  singular: L("chart", "هيكل"),
  icon: Building2,
  searchKeys: ["title", "description"],
  columns: [
    { key: "title", label: L("Chart", "الهيكل"), render: (x, t) => <span className="block max-w-[320px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "format", label: L("Format", "الصيغة"), render: (x) => <span className="text-xs font-bold uppercase text-secondary">{x.format}</span> },
    { key: "uploadedAt", label: L("Uploaded", "تاريخ الرفع"), render: (x) => <span className="text-xs">{x.uploadedAt}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "title", label: L("Chart title", "عنوان الهيكل"), type: "lang", required: true },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "file", label: L("Chart file (PDF / image)", "ملف الهيكل (PDF / صورة)"), type: "file", required: true },
    { key: "format", label: L("Format", "الصيغة"), type: "select", required: true, options: [
      { value: "pdf", label: "PDF" },
      { value: "image", label: L("Image", "صورة") },
    ] },
    { key: "uploadedAt", label: L("Upload date", "تاريخ الرفع"), type: "date", required: true },
    { key: "status", label: L("Approval status", "حالة الاعتماد"), type: "status", options: statusOptions(["approved", "pending", "draft"]) },
  ],
  defaults: { format: "pdf", status: "pending" },
};

/* ---------- Staff ---------- */

export const staffEntity: EntityDef = {
  key: "staff_members",
  title: L("Academic Staff", "هيئة التدريس"),
  singular: L("staff member", "عضو هيئة"),
  icon: Users,
  searchKeys: ["name", "specialization", "email"],
  filters: [
    { key: "rank", label: L("Rank", "الدرجة"), options: rankOptions },
    { key: "dep", label: L("Department", "القسم"), optionsFrom: "departments", optionLabelKey: "name" },
  ],
  columns: [
    { key: "name", label: L("Name", "الاسم"), render: (x, t) => (
      <span className="flex items-center gap-2">
        <span className="text-[13px] font-semibold">{t(x.name)}</span>
        {x.approved === false && <span className="rounded-full bg-warning/15 px-1.5 py-0.5 text-[9.5px] font-bold text-warning">{t(L("PENDING APPROVAL", "بانتظار الاعتماد"))}</span>}
      </span>
    ) },
    { key: "rank", label: L("Rank", "الدرجة"), render: (x, t) => <span className="text-xs font-medium">{t(rankLabels[x.rank as RankKey] ?? L("—", "—"))}</span> },
    { key: "dep", label: L("Department", "القسم"), render: (x, t) => <span className="text-xs font-semibold">{t(refName("departments", x.dep))}</span> },
    { key: "specialization", label: L("Specialization", "التخصص"), render: (x, t) => <span className="block max-w-[200px] truncate text-xs">{t(x.specialization)}</span> },
    { key: "email", label: L("Email", "البريد"), render: (x) => <span dir="ltr" className="text-xs">{x.email}</span> },
  ],
  fields: [
    { key: "name", label: L("Full name", "الاسم الكامل"), type: "lang", required: true },
    { key: "rank", label: L("Academic rank", "الدرجة الأكاديمية"), type: "select", required: true, options: rankOptions },
    { key: "dep", label: L("Department", "القسم العلمي"), type: "select", required: true, optionsFrom: "departments", optionLabelKey: "name" },
    { key: "specialization", label: L("Specialization", "التخصص"), type: "lang", required: true },
    { key: "email", label: L("Official email", "البريد الرسمي"), type: "text", required: true },
    { key: "office", label: L("Office / extension", "المكتب / التحويلة"), type: "text" },
    { key: "scholar", label: L("Google Scholar link", "رابط Google Scholar"), type: "text" },
    { key: "scopus", label: L("Scopus link", "رابط Scopus"), type: "text" },
    { key: "orcid", label: L("ORCID", "ORCID"), type: "text" },
    { key: "hIndex", label: L("h-index", "معامل h"), type: "number" },
    { key: "publications", label: L("Publications", "الأبحاث"), type: "number" },
    { key: "since", label: L("At IU since", "بالجامعة منذ"), type: "number" },
    { key: "photo", label: L("Profile photo", "الصورة الشخصية"), type: "image" },
    { key: "cv", label: L("CV (PDF)", "السيرة الذاتية (PDF)"), type: "file" },
  ],
};

/* ---------- Quality ---------- */

export const standardsEntity: EntityDef = {
  key: "standards",
  title: L("Accreditation Standards", "معايير الاعتماد"),
  singular: L("standard", "معيار"),
  icon: ShieldCheck,
  searchKeys: ["code", "title", "description"],
  filters: [
    { key: "track", label: L("Track", "المسار"), options: [
      { value: "institutional", label: L("Institutional", "مؤسسي") },
      { value: "program", label: L("Programmatic", "برنامجي") },
    ] },
  ],
  columns: [
    { key: "code", label: L("Code", "الرمز"), render: (x) => <span className="text-[13px] font-bold text-primary">{x.code}</span> },
    { key: "title", label: L("Standard", "المعيار"), render: (x, t) => <span className="block max-w-[320px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "track", label: L("Track", "المسار"), render: (x, t) => <span className={x.track === "program" ? "text-xs font-bold text-secondary" : "text-xs font-bold text-primary"}>{t(x.track === "program" ? L("Programmatic", "برنامجي") : L("Institutional", "مؤسسي"))}</span> },
    { key: "subs", label: L("Sub-standards", "المعايير الفرعية"), render: (x) => <span className="text-xs">{x.subs?.length ?? 0}</span> },
    { key: "completion", label: L("Completion", "الإنجاز"), render: (x) => (
      <span className="flex items-center gap-2">
        <span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
          <span className="block h-full rounded-full bg-primary" style={{ width: `${x.completion}%` }} />
        </span>
        <span className="text-[11px] font-bold">{x.completion}%</span>
      </span>
    ) },
  ],
  fields: [
    { key: "code", label: L("Standard code", "رمز المعيار"), type: "text", required: true },
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "track", label: L("Accreditation track", "مسار الاعتماد"), type: "select", required: true, options: [
      { value: "institutional", label: L("Institutional accreditation", "اعتماد مؤسسي") },
      { value: "program", label: L("Programmatic accreditation", "اعتماد برنامجي") },
    ] },
    { key: "completion", label: L("Completion %", "نسبة الإنجاز %"), type: "number", required: true },
  ],
  defaults: { completion: 0, subs: [], track: "institutional" },
};

export const evidenceEntity: EntityDef = {
  key: "evidence",
  title: L("Evidence Documents", "الأدلة والوثائق"),
  singular: L("evidence", "دليل"),
  icon: FolderCheck,
  searchKeys: ["title", "committee", "criterion"],
  filters: [
    { key: "track", label: L("Repository", "المستودع"), options: [
      { value: "institutional", label: L("Institutional evidence", "أدلة مؤسسية") },
      { value: "program", label: L("Program evidence", "أدلة برنامجية") },
    ] },
    { key: "status", label: L("Status", "الحالة"), options: statusOptions(["approved", "under_review", "pending", "rejected"]) },
    { key: "kind", label: L("File type", "نوع الملف"), options: [
      { value: "PDF", label: "PDF" }, { value: "DOCX", label: "DOCX" },
      { value: "XLSX", label: "XLSX" }, { value: "PPTX", label: "PPTX" }, { value: "ZIP", label: "ZIP" },
    ] },
  ],
  columns: [
    { key: "title", label: L("Evidence", "الدليل"), render: (x, t) => <span className="block max-w-[300px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "standardId", label: L("Standard", "المعيار"), render: (x, t) => <span className="text-xs font-bold text-primary">{t(refName("standards", x.standardId, "code"))}</span> },
    { key: "criterion", label: L("Criterion", "البند"), render: (x) => <span className="text-xs font-semibold">{x.criterion ?? x.standard ?? "—"}</span> },
    { key: "track", label: L("Track", "المسار"), render: (x, t) => <span className="text-xs">{t(x.track === "program" ? L("Program", "برنامجي") : L("Institutional", "مؤسسي"))}</span> },
    { key: "updated", label: L("Updated", "آخر تحديث"), render: (x) => <span className="text-xs">{x.updated}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "title", label: L("Evidence title", "عنوان الدليل"), type: "lang", required: true },
    { key: "track", label: L("Repository", "المستودع"), type: "select", required: true, options: [
      { value: "institutional", label: L("Institutional evidence", "أدلة مؤسسية") },
      { value: "program", label: L("Program evidence", "أدلة برنامجية") },
    ] },
    { key: "standardId", label: L("Accreditation standard", "المعيار المرتبط"), type: "select", required: true, optionsFrom: "standards", optionLabelKey: "code" },
    { key: "criterion", label: L("Criterion / sub-standard", "البند / المعيار الفرعي"), type: "select", required: true, optionsFrom: "criteria", optionLabelKey: "name" },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "file", label: L("Evidence file (PDF, Word, Excel, PowerPoint, image)", "ملف الدليل (PDF أو وورد أو إكسل أو بوربوينت أو صورة)"), type: "file" },
    { key: "kind", label: L("File type", "نوع الملف"), type: "select", required: true, options: [
      { value: "PDF", label: "PDF" }, { value: "DOCX", label: "DOCX" },
      { value: "XLSX", label: "XLSX" }, { value: "PPTX", label: "PPTX" }, { value: "ZIP", label: "ZIP" },
    ] },
    { key: "version", label: L("Version", "الإصدار"), type: "text" },
    { key: "size", label: L("Size", "الحجم"), type: "text" },
    { key: "committee", label: L("Responsible committee", "اللجنة المسؤولة"), type: "lang" },
    { key: "updated", label: L("Document date", "تاريخ الوثيقة"), type: "date" },
    { key: "status", label: L("Review status", "حالة المراجعة"), type: "status", required: true, options: statusOptions(["approved", "under_review", "pending", "rejected"]) },
  ],
  defaults: { status: "pending", kind: "PDF", version: "v1.0", track: "institutional" },
};

export const strategicEntity: EntityDef = {
  key: "strategic_goals",
  title: L("Strategic Goals", "الأهداف الاستراتيجية"),
  singular: L("goal", "هدف"),
  icon: Target,
  searchKeys: ["title", "description"],
  columns: [
    { key: "title", label: L("Goal", "الهدف"), render: (x, t) => <span className="block max-w-[340px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "objectives", label: L("Objectives", "المرامي"), render: (x) => <span className="text-xs">{x.objectives?.length ?? 0}</span> },
    { key: "kpis", label: L("KPIs", "مؤشرات"), render: (x) => <span className="text-xs">{x.kpis?.length ?? 0}</span> },
    { key: "completion", label: L("Completion", "الإنجاز"), render: (x) => (
      <span className="flex items-center gap-2">
        <span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
          <span className="block h-full rounded-full bg-primary" style={{ width: `${x.completion}%` }} />
        </span>
        <span className="text-[11px] font-bold">{x.completion}%</span>
      </span>
    ) },
  ],
  fields: [
    { key: "title", label: L("Goal title", "عنوان الهدف"), type: "lang", required: true },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "completion", label: L("Completion %", "نسبة الإنجاز %"), type: "number", required: true },
    { key: "owner", label: L("Responsible unit", "الوحدة المسؤولة"), type: "lang" },
  ],
  defaults: { completion: 0, objectives: [], kpis: [], initiatives: [] },
};

export const committeesEntity: EntityDef = {
  key: "committees",
  title: L("Committees", "اللجان"),
  singular: L("committee", "لجنة"),
  icon: UsersRound,
  searchKeys: ["name", "mandate"],
  columns: [
    { key: "name", label: L("Committee", "اللجنة"), render: (x, t) => <span className="block max-w-[300px] truncate text-[13px] font-semibold">{t(x.name)}</span> },
    { key: "members", label: L("Members", "الأعضاء"), render: (x) => <span className="text-xs">{x.memberRefs?.length ?? x.members?.length ?? 0}</span> },
    { key: "startDate", label: L("Start", "البدء"), render: (x) => <span className="text-xs">{x.startDate ?? "—"}</span> },
    { key: "endDate", label: L("End", "الانتهاء"), render: (x) => <span className="text-xs">{x.endDate ?? "—"}</span> },
    { key: "tasks", label: L("Tasks", "المهام"), render: (x) => <span className="text-xs">{x.tasks?.length ?? 0}</span> },
    { key: "progress", label: L("Progress", "التقدم"), render: (x) => (
      <span className="flex items-center gap-2">
        <span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
          <span className="block h-full rounded-full bg-primary" style={{ width: `${x.progress ?? 0}%` }} />
        </span>
        <span className="text-[11px] font-bold">{x.progress ?? 0}%</span>
      </span>
    ) },
  ],
  fields: [
    { key: "name", label: L("Committee name", "اسم اللجنة"), type: "lang", required: true },
    { key: "mandate", label: L("Responsibilities", "المهام والمسؤوليات"), type: "lang", wide: true },
    { key: "startDate", label: L("Start date", "تاريخ البدء"), type: "date" },
    { key: "endDate", label: L("End date", "تاريخ الانتهاء"), type: "date" },
    { key: "progress", label: L("Progress %", "نسبة التقدم %"), type: "number" },
  ],
  defaults: { memberRefs: [], members: [], tasks: [], meetings: [], progress: 0 },
};

export const improvementEntity: EntityDef = {
  key: "improvement",
  title: L("Improvement Actions", "إجراءات التحسين"),
  singular: L("action", "إجراء"),
  icon: TrendingUp,
  searchKeys: ["action", "owner"],
  filters: [{ key: "status", label: L("Status", "الحالة"), options: statusOptions(["in_progress", "completed", "pending"]) }],
  columns: [
    { key: "action", label: L("Corrective / preventive action", "الإجراء التصحيحي / الوقائي"), render: (x, t) => <span className="block max-w-[340px] truncate text-[13px] font-semibold">{t(x.action)}</span> },
    { key: "owner", label: L("Owner", "المسؤول"), render: (x, t) => <span className="text-xs">{t(x.owner)}</span> },
    { key: "due", label: L("Deadline", "الموعد"), render: (x) => <span className="text-xs">{x.due}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "action", label: L("Action description", "وصف الإجراء"), type: "lang", required: true },
    { key: "owner", label: L("Responsible person", "المسؤول"), type: "lang", required: true },
    { key: "due", label: L("Deadline", "الموعد النهائي"), type: "date", required: true },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["in_progress", "completed", "pending"]) },
    { key: "evidence", label: L("Supporting evidence", "الأدلة الداعمة"), type: "file" },
  ],
  defaults: { status: "in_progress" },
};

/* ---------- Forms & Requests ---------- */

export const formTemplatesEntity: EntityDef = {
  key: "form_templates",
  title: L("Form Templates", "قوالب النماذج"),
  singular: L("form", "نموذج"),
  icon: FileText,
  searchKeys: ["code", "title", "description"],
  columns: [
    { key: "code", label: L("Code", "الرمز"), render: (x) => <span className="text-[13px] font-bold text-primary">{x.code}</span> },
    { key: "title", label: L("Form", "النموذج"), render: (x, t) => <span className="block max-w-[300px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "category", label: L("Category", "الفئة"), render: (x) => <span className="text-xs font-medium text-secondary">{x.category}</span> },
    { key: "status", label: L("State", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "draft"} /> },
  ],
  fields: [
    { key: "code", label: L("Form code", "رمز النموذج"), type: "text", required: true },
    { key: "title", label: L("Form title", "عنوان النموذج"), type: "lang", required: true },
    { key: "category", label: L("Section", "القسم"), type: "select", required: true, optionsFrom: "form_sections" },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "availableFrom", label: L("Available from", "متاح من"), type: "date" },
    { key: "availableUntil", label: L("Available until", "متاح حتى"), type: "date" },
    { key: "status", label: L("State", "الحالة"), type: "status", options: statusOptions(["draft", "published", "archived"]) },
  ],
  defaults: { status: "draft", fields: [], versions: 1, avgDays: 0, audience: {} },
};

export const requestsEntity: EntityDef = {
  key: "requests",
  title: L("Submitted Requests", "الطلبات المقدمة"),
  singular: L("request", "طلب"),
  icon: Inbox,
  searchKeys: ["title", "requester", "department", "ref"],
  filters: [
    { key: "status", label: L("Status", "الحالة"), options: statusOptions(["pending", "under_review", "approved", "rejected"]) },
  ],
  columns: [
    { key: "ref", label: L("Ref", "المرجع"), render: (x) => <span className="text-xs font-bold text-primary">{x.ref ?? x.id}</span> },
    { key: "title", label: L("Request", "الطلب"), render: (x, t) => <span className="block max-w-[300px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "requester", label: L("Requester", "مقدم الطلب"), render: (x, t) => <span className="text-xs">{t(x.requester)}</span> },
    { key: "submittedAt", label: L("Submitted", "التاريخ"), render: (x) => <span className="text-xs">{x.submittedAt}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "title", label: L("Request title", "عنوان الطلب"), type: "lang", required: true },
    { key: "requester", label: L("Requester", "مقدم الطلب"), type: "lang", required: true },
    { key: "department", label: L("Department", "الجهة"), type: "lang" },
    { key: "submittedAt", label: L("Submitted at", "تاريخ التقديم"), type: "date", required: true },
    { key: "templateId", label: L("Form code", "رمز النموذج"), type: "text" },
    { key: "status", label: L("Workflow status", "حالة سير العمل"), type: "status", options: statusOptions(["pending", "under_review", "approved", "rejected"]) },
    { key: "notes", label: L("Reviewer notes", "ملاحظات المراجع"), type: "langtext", wide: true },
  ],
  defaults: { status: "pending", step: 0, history: [] },
};

/* ---------- Surveys ---------- */

export const surveysEntity: EntityDef = {
  key: "surveys",
  title: L("Surveys", "الاستبيانات"),
  singular: L("survey", "استبيان"),
  icon: ClipboardList,
  searchKeys: ["title", "category", "period"],
  filters: [
    { key: "status", label: L("Status", "الحالة"), options: statusOptions(["active", "closed", "draft"]) },
  ],
  columns: [
    { key: "title", label: L("Survey", "الاستبيان"), render: (x, t) => <span className="block max-w-[320px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "category", label: L("Category", "الفئة"), render: (x, t) => <span className="text-xs font-medium text-secondary">{t(x.category)}</span> },
    { key: "responses", label: L("Responses", "الاستجابات"), render: (x) => (
      <span className="text-xs font-bold">{x.responses ?? 0}{x.invited ? <span className="font-normal text-muted-foreground">/{x.invited}</span> : null}</span>
    ) },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
    { key: "period", label: L("Period", "الفترة"), render: (x, t) => <span className="text-xs">{t(x.period)}</span> },
  ],
  fields: [
    { key: "title", label: L("Survey title", "عنوان الاستبيان"), type: "lang", required: true },
    { key: "category", label: L("Section", "القسم"), type: "select", required: true, optionsFrom: "survey_sections" },
    { key: "period", label: L("Period", "الفترة"), type: "lang" },
    { key: "invited", label: L("Invited respondents", "عدد المدعوين"), type: "number" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["active", "closed", "draft"]) },
    { key: "anonymous", label: L("Anonymous responses", "استجابات مجهولة"), type: "boolean" },
  ],
  defaults: { status: "draft", responses: 0, anonymous: true },
};

/* ---------- Regulations ---------- */

export const coursesEntity: EntityDef = {
  key: "courses",
  title: L("Course Catalog", "دليل المقررات"),
  singular: L("course", "مقرر"),
  icon: BookOpen,
  searchKeys: ["code", "title", "description"],
  filters: [
    { key: "dep", label: L("Department", "القسم"), optionsFrom: "departments", optionLabelKey: "name" },
    { key: "level", label: L("Level", "المستوى"), options: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: String(n), label: L(`Level ${n}`, `المستوى ${n}`) })) },
  ],
  columns: [
    { key: "code", label: L("Code", "الرمز"), render: (x) => <span className="text-[13px] font-bold text-primary">{x.code}</span> },
    { key: "title", label: L("Course", "المقرر"), render: (x, t) => <span className="block max-w-[280px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "dep", label: L("Dep.", "القسم"), render: (x, t) => <span className="text-xs font-semibold">{t(refName("departments", x.dep))}</span> },
    { key: "level", label: L("Level", "المستوى"), render: (x) => <span className="text-xs">{x.level}</span> },
    { key: "credits", label: L("Credits", "ساعات"), render: (x) => <span className="text-xs font-bold">{x.credits}</span> },
  ],
  fields: [
    { key: "code", label: L("Course code", "رمز المقرر"), type: "text", required: true },
    { key: "title", label: L("Course title", "عنوان المقرر"), type: "lang", required: true },
    { key: "dep", label: L("Department", "القسم"), type: "select", required: true, optionsFrom: "departments", optionLabelKey: "name" },
    { key: "level", label: L("Level", "المستوى"), type: "number", required: true },
    { key: "credits", label: L("Credit hours", "الساعات المعتمدة"), type: "number", required: true },
    { key: "hours", label: L("Contact hours", "ساعات التدريس"), type: "number" },
    { key: "type", label: L("Course type", "نوع المقرر"), type: "lang" },
    { key: "prereqs", label: L("Prerequisites (codes, comma-separated)", "المتطلبات السابقة (رموز مفصولة بفاصلة)"), type: "text" },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "syllabus", label: L("Syllabus file (PDF)", "ملف توصيف المقرر (PDF)"), type: "file" },
  ],
  defaults: { prereqs: [], hours: 3, credits: 3 },
};

/* ---------- Journal ---------- */

export const issuesEntity: EntityDef = {
  key: "issues",
  title: L("Journal Issues", "أعداد المجلة"),
  singular: L("issue", "عدد"),
  icon: BookMarked,
  searchKeys: ["label"],
  columns: [
    { key: "volume", label: L("Volume", "المجلد"), render: (x) => <span className="text-[13px] font-bold text-primary">Vol. {x.volume}</span> },
    { key: "issue", label: L("Issue", "العدد"), render: (x) => <span className="text-[13px] font-semibold">#{x.issue}</span> },
    { key: "label", label: L("Label", "الوصف"), render: (x, t) => <span className="block max-w-[280px] truncate text-[13px]">{t(x.label)}</span> },
    { key: "date", label: L("Date", "التاريخ"), render: (x) => <span className="text-xs">{x.date}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "volume", label: L("Volume number", "رقم المجلد"), type: "number", required: true },
    { key: "issue", label: L("Issue number", "رقم العدد"), type: "number", required: true },
    { key: "label", label: L("Issue label", "وصف العدد"), type: "lang", required: true },
    { key: "date", label: L("Publication date", "تاريخ النشر"), type: "date", required: true },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["active", "closed", "draft"]) },
    { key: "doiPrefix", label: L("DOI prefix", "بادئة DOI"), type: "text", hint: L("e.g. 10.55555/iujcit", "مثال: 10.55555/iujcit") },
  ],
  defaults: { status: "draft" },
};

export const articlesEntity: EntityDef = {
  key: "articles",
  title: L("Research Articles", "المقالات البحثية"),
  singular: L("article", "مقال"),
  icon: FileBadge,
  searchKeys: ["title", "authors", "doi"],
  filters: [{ key: "issueId", label: L("Issue", "العدد"), options: [] }],
  columns: [
    { key: "title", label: L("Article", "المقال"), render: (x, t) => <span className="block max-w-[320px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "authors", label: L("Authors", "المؤلفون"), render: (x, t) => <span className="block max-w-[200px] truncate text-xs">{t(x.authors)}</span> },
    { key: "doi", label: L("DOI", "DOI"), render: (x) => <span dir="ltr" className="text-xs">{x.doi}</span> },
    { key: "citations", label: L("Citations", "استشهادات"), render: (x) => <span className="text-xs font-bold">{x.citations ?? 0}</span> },
  ],
  fields: [
    { key: "title", label: L("Article title", "عنوان المقال"), type: "lang", required: true },
    { key: "authors", label: L("Authors", "المؤلفون"), type: "lang", required: true },
    { key: "issueId", label: L("Issue", "العدد"), type: "text", required: true, hint: L("Issue id, e.g. v7i3", "رمز العدد، مثل v7i3") },
    { key: "doi", label: L("DOI", "DOI"), type: "text" },
    { key: "pages", label: L("Pages", "الصفحات"), type: "text" },
    { key: "type", label: L("Article type", "نوع المقال"), type: "lang" },
    { key: "file", label: L("Article PDF", "ملف المقال PDF"), type: "file" },
  ],
};

/* ---------- Research ---------- */

export const researchProjectsEntity: EntityDef = {
  key: "research_projects",
  title: L("Research Projects", "المشاريع البحثية"),
  singular: L("project", "مشروع"),
  icon: FlaskConical,
  searchKeys: ["title", "pi", "funder", "theme"],
  filters: [{ key: "status", label: L("Status", "الحالة"), options: statusOptions(["in_progress", "completed", "pending"]) }],
  columns: [
    { key: "title", label: L("Project", "المشروع"), render: (x, t) => <span className="block max-w-[300px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "pi", label: L("Principal Investigator", "الباحث الرئيسي"), render: (x, t) => <span className="text-xs">{t(x.pi)}</span> },
    { key: "funder", label: L("Funder", "الجهة الممولة"), render: (x, t) => <span className="text-xs">{t(x.funder)}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
    { key: "progress", label: L("Progress", "التقدم"), render: (x) => (
      <span className="flex items-center gap-2">
        <span className="h-1.5 w-14 overflow-hidden rounded-full bg-muted">
          <span className="block h-full rounded-full bg-primary" style={{ width: `${x.progress}%` }} />
        </span>
        <span className="text-[11px] font-bold">{x.progress}%</span>
      </span>
    ) },
  ],
  fields: [
    { key: "title", label: L("Project title", "عنوان المشروع"), type: "lang", required: true },
    { key: "pi", label: L("Principal Investigator", "الباحث الرئيسي"), type: "lang", required: true },
    { key: "team", label: L("Team size", "حجم الفريق"), type: "number" },
    { key: "funder", label: L("Funding source", "الجهة الممولة"), type: "lang" },
    { key: "budget", label: L("Budget (EGP)", "الميزانية (ج.م)"), type: "number" },
    { key: "start", label: L("Start date", "تاريخ البدء"), type: "date" },
    { key: "end", label: L("End date", "تاريخ الانتهاء"), type: "date" },
    { key: "theme", label: L("Research theme", "المجال البحثي"), type: "lang" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["in_progress", "completed", "pending"]) },
    { key: "progress", label: L("Progress %", "نسبة التقدم %"), type: "number" },
    { key: "document", label: L("Supporting document", "المستند الداعم"), type: "file" },
  ],
  defaults: { status: "in_progress", progress: 0, team: 1 },
};

export const publicationsEntity: EntityDef = {
  key: "publications",
  title: L("Publications", "الأبحاث المنشورة"),
  singular: L("publication", "بحث"),
  icon: Award,
  searchKeys: ["title", "authors", "venue", "doi"],
  columns: [
    { key: "title", label: L("Publication", "البحث"), render: (x, t) => <span className="block max-w-[320px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "venue", label: L("Venue", "مكان النشر"), render: (x, t) => <span className="block max-w-[200px] truncate text-xs">{t(x.venue)}</span> },
    { key: "year", label: L("Year", "السنة"), render: (x) => <span className="text-xs font-bold">{x.year}</span> },
    { key: "quartile", label: L("Quartile", "الفئة"), render: (x, t) => <span className="text-xs font-bold text-primary">{t(x.quartile)}</span> },
  ],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "authors", label: L("Authors", "المؤلفون"), type: "lang", required: true },
    { key: "venue", label: L("Journal / conference", "المجلة / المؤتمر"), type: "lang", required: true },
    { key: "year", label: L("Year", "السنة"), type: "number", required: true },
    { key: "type", label: L("Type", "النوع"), type: "lang" },
    { key: "quartile", label: L("Quartile", "الفئة"), type: "lang" },
    { key: "doi", label: L("DOI", "DOI"), type: "text" },
  ],
};

/* ---------- Student Services ---------- */

export const serviceRequestsEntity: EntityDef = {
  key: "service_requests",
  title: L("Requests & Complaints", "الطلبات والشكاوى"),
  singular: L("request", "طلب"),
  icon: LifeBuoy,
  searchKeys: ["title", "student", "type"],
  filters: [{ key: "status", label: L("Status", "الحالة"), options: statusOptions(["open", "in_progress", "resolved", "pending"]) }],
  columns: [
    { key: "id", label: L("Ref", "المرجع"), render: (x) => <span className="text-xs font-bold text-primary">{x.id}</span> },
    { key: "title", label: L("Request", "الطلب"), render: (x, t) => <span className="block max-w-[280px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "student", label: L("Student", "الطالب"), render: (x, t) => <span className="text-xs">{t(x.student)}</span> },
    { key: "type", label: L("Type", "النوع"), render: (x, t) => {
      const map: Record<string, LText> = {
        request: L("Request", "طلب"), complaint: L("Complaint", "شكوى"),
        appeal: L("Appeal", "تظلم"), suggestion: L("Suggestion", "اقتراح"),
      };
      return <span className="text-xs font-medium text-secondary">{typeof x.type === "string" ? t(map[x.type] ?? L(x.type, x.type)) : t(x.type)}</span>;
    } },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "title", label: L("Request title", "عنوان الطلب"), type: "lang", required: true },
    { key: "student", label: L("Student", "الطالب"), type: "lang", required: true },
    { key: "type", label: L("Type", "النوع"), type: "select", required: true, options: [
      { value: "request", label: L("Request", "طلب") },
      { value: "complaint", label: L("Complaint", "شكوى") },
      { value: "appeal", label: L("Appeal", "تظلم") },
      { value: "suggestion", label: L("Suggestion", "اقتراح") },
    ] },
    { key: "assignee", label: L("Assigned to", "مُسند إلى"), type: "lang" },
    { key: "date", label: L("Date", "التاريخ"), type: "date", required: true },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["open", "in_progress", "resolved", "pending"]) },
    { key: "notes", label: L("Resolution notes", "ملاحظات المعالجة"), type: "langtext", wide: true },
  ],
  defaults: { status: "open" },
};

export const internshipsEntity: EntityDef = {
  key: "internships",
  title: L("Internship Opportunities", "فرص التدريب"),
  singular: L("internship", "فرصة تدريب"),
  icon: Briefcase,
  searchKeys: ["company", "role", "field"],
  filters: [{ key: "status", label: L("Status", "الحالة"), options: statusOptions(["open", "closed"]) }],
  columns: [
    { key: "company", label: L("Company", "الشركة"), render: (x, t) => <span className="text-[13px] font-semibold">{t(x.company)}</span> },
    { key: "role", label: L("Role", "الدور"), render: (x, t) => <span className="text-xs">{t(x.role)}</span> },
    { key: "seats", label: L("Seats", "المقاعد"), render: (x) => <span className="text-xs font-bold">{x.seats ?? "—"}</span> },
    { key: "deadline", label: L("Deadline", "الموعد"), render: (x) => <span className="text-xs">{x.deadline}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "company", label: L("Company", "الشركة"), type: "lang", required: true },
    { key: "role", label: L("Role", "الدور"), type: "lang", required: true },
    { key: "field", label: L("Field", "المجال"), type: "lang" },
    { key: "paid", label: L("Paid", "مدفوع"), type: "boolean" },
    { key: "seats", label: L("Seats", "المقاعد"), type: "number" },
    { key: "deadline", label: L("Application deadline", "آخر موعد للتقديم"), type: "date", required: true },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["open", "closed"]) },
    { key: "requirements", label: L("Eligibility requirements", "متطلبات الأهلية"), type: "lang", wide: true },
  ],
  defaults: { status: "open", paid: false },
};

/* ---------- Labs ---------- */

export const labsEntity: EntityDef = {
  key: "labs",
  title: L("Laboratories", "المعامل"),
  singular: L("lab", "معمل"),
  icon: Monitor,
  searchKeys: ["name", "code", "room", "responsible"],
  filters: [
    { key: "dep", label: L("Department", "القسم"), optionsFrom: "departments", optionLabelKey: "name" },
    { key: "status", label: L("Status", "الحالة"), options: statusOptions(["operational", "maintenance", "under_maintenance"]) },
  ],
  columns: [
    { key: "code", label: L("Code", "الرمز"), render: (x) => <span className="text-[13px] font-bold text-primary">{x.code}</span> },
    { key: "name", label: L("Lab", "المعمل"), render: (x, t) => <span className="block max-w-[240px] truncate text-[13px] font-semibold">{t(x.name)}</span> },
    { key: "room", label: L("Room", "القاعة"), render: (x) => <span className="text-xs">{x.room}</span> },
    { key: "pcs", label: L("PCs", "الأجهزة"), render: (x) => <span className="text-xs font-bold">{x.pcs}</span> },
    { key: "utilization", label: L("Utilization", "الاستخدام"), render: (x) => <span className="text-xs font-bold">{x.utilization}%</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "name", label: L("Lab name", "اسم المعمل"), type: "lang", required: true },
    { key: "code", label: L("Lab code", "رمز المعمل"), type: "text", required: true },
    { key: "room", label: L("Room number", "رقم القاعة"), type: "text", required: true },
    { key: "capacity", label: L("Capacity", "السعة"), type: "number" },
    { key: "pcs", label: L("Computers", "عدد الأجهزة"), type: "number" },
    { key: "utilization", label: L("Utilization %", "نسبة الاستخدام %"), type: "number" },
    { key: "dep", label: L("Department", "القسم"), type: "select", optionsFrom: "departments", optionLabelKey: "name" },
    { key: "responsible", label: L("Supervisor", "المشرف"), type: "lang" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["operational", "maintenance", "under_maintenance"]) },
    { key: "image", label: L("Lab photo", "صورة المعمل"), type: "image" },
  ],
};

export const equipmentEntity: EntityDef = {
  key: "equipment",
  title: L("Equipment Inventory", "جرد التجهيزات"),
  singular: L("equipment item", "تجهيز"),
  icon: Keyboard,
  searchKeys: ["item", "lab"],
  filters: [{ key: "status", label: L("Status", "الحالة"), options: statusOptions(["operational", "maintenance", "under_maintenance"]) }],
  columns: [
    { key: "item", label: L("Item", "التجهيز"), render: (x, t) => <span className="block max-w-[280px] truncate text-[13px] font-semibold">{t(x.item)}</span> },
    { key: "lab", label: L("Lab", "المعمل"), render: (x) => <span className="text-xs font-bold text-primary">{x.lab}</span> },
    { key: "count", label: L("Count", "العدد"), render: (x) => <span className="text-xs font-bold">{x.count}</span> },
    { key: "year", label: L("Acquired", "سنة التوريد"), render: (x) => <span className="text-xs">{x.year}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "item", label: L("Item", "التجهيز"), type: "lang", required: true },
    { key: "lab", label: L("Lab code", "رمز المعمل"), type: "text", required: true },
    { key: "count", label: L("Count", "العدد"), type: "number", required: true },
    { key: "condition", label: L("Condition", "الحالة الفنية"), type: "lang" },
    { key: "year", label: L("Acquisition year", "سنة التوريد"), type: "number" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["operational", "maintenance", "under_maintenance"]) },
  ],
  defaults: { count: 1, status: "operational" },
};

export const maintenanceEntity: EntityDef = {
  key: "maintenance",
  title: L("Maintenance Requests", "طلبات الصيانة"),
  singular: L("maintenance request", "طلب صيانة"),
  icon: FileSpreadsheet,
  searchKeys: ["lab", "issue", "assignee"],
  filters: [{ key: "status", label: L("Status", "الحالة"), options: statusOptions(["open", "scheduled", "resolved"]) }],
  columns: [
    { key: "lab", label: L("Lab", "المعمل"), render: (x) => <span className="text-xs font-bold text-primary">{x.lab}</span> },
    { key: "issue", label: L("Issue", "المشكلة"), render: (x, t) => <span className="block max-w-[280px] truncate text-[13px] font-semibold">{t(x.issue)}</span> },
    { key: "reported", label: L("Reported", "تاريخ البلاغ"), render: (x) => <span className="text-xs">{x.reported}</span> },
    { key: "priority", label: L("Priority", "الأولوية"), render: (x, t) => {
      const map: Record<string, LText> = { high: L("High", "عالية"), medium: L("Medium", "متوسطة"), low: L("Low", "منخفضة") };
      return <span className="text-xs font-bold">{typeof x.priority === "string" ? t(map[x.priority] ?? L(x.priority, x.priority)) : t(x.priority)}</span>;
    } },
    { key: "assignee", label: L("Assignee", "الفني"), render: (x, t) => <span className="text-xs">{t(x.assignee)}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "lab", label: L("Lab code", "رمز المعمل"), type: "text", required: true },
    { key: "issue", label: L("Issue description", "وصف المشكلة"), type: "lang", required: true },
    { key: "reported", label: L("Reported on", "تاريخ البلاغ"), type: "date", required: true },
    { key: "priority", label: L("Priority", "الأولوية"), type: "select", options: [
      { value: "high", label: L("High", "عالية") },
      { value: "medium", label: L("Medium", "متوسطة") },
      { value: "low", label: L("Low", "منخفضة") },
    ] },
    { key: "assignee", label: L("Assigned technician", "الفني المسؤول"), type: "lang" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["open", "scheduled", "resolved"]) },
  ],
  defaults: { status: "open", priority: "medium" },
};

/* ---------- Academics ---------- */

export const departmentsEntity: EntityDef = {
  key: "departments",
  title: L("Academic Departments", "الأقسام العلمية"),
  singular: L("department", "قسم"),
  icon: Building2,
  searchKeys: ["code", "name", "nameFull", "chair"],
  columns: [
    { key: "code", label: L("Code", "الرمز"), render: (x) => <span className="text-[13px] font-bold text-primary">{x.code}</span> },
    { key: "name", label: L("Department", "القسم"), render: (x, t) => <span className="text-[13px] font-semibold">{t(x.name)}</span> },
    { key: "chair", label: L("Head", "رئيس القسم"), render: (x, t) => <span className="text-xs">{t(x.chair)}</span> },
    { key: "staff", label: L("Staff", "الأعضاء"), render: (x) => <span className="text-xs font-bold">{x.staff}</span> },
    { key: "students", label: L("Students", "الطلاب"), render: (x) => <span className="text-xs font-bold">{x.students}</span> },
  ],
  fields: [
    { key: "code", label: L("Department code", "رمز القسم"), type: "text", required: true },
    { key: "name", label: L("Name", "الاسم"), type: "lang", required: true },
    { key: "nameFull", label: L("Full name", "الاسم الكامل"), type: "lang" },
    { key: "chair", label: L("Head of department", "رئيس القسم"), type: "lang", required: true },
    { key: "focus", label: L("Focus areas", "مجالات التركيز"), type: "lang", wide: true },
    { key: "color", label: L("Brand color", "اللون المميز"), type: "text", hint: L("Hex color, e.g. #17365D", "لون بالنظام الست عشري، مثال: #17365D") },
    { key: "staff", label: L("Staff count", "عدد الأعضاء"), type: "number" },
    { key: "students", label: L("Students count", "عدد الطلاب"), type: "number" },
    { key: "programs", label: L("Programs", "البرامج"), type: "number" },
    { key: "labs", label: L("Labs", "المعامل"), type: "number" },
  ],
};

export const programsEntity: EntityDef = {
  key: "programs",
  title: L("Academic Programs", "البرامج الأكاديمية"),
  singular: L("program", "برنامج"),
  icon: GraduationCap,
  searchKeys: ["name", "degree", "dep"],
  columns: [
    { key: "name", label: L("Program", "البرنامج"), render: (x, t) => <span className="block max-w-[280px] truncate text-[13px] font-semibold">{t(x.name)}</span> },
    { key: "degree", label: L("Degree", "الدرجة"), render: (x, t) => <span className="text-xs font-medium text-secondary">{t(x.degree)}</span> },
    { key: "dep", label: L("Dep.", "القسم"), render: (x, t) => <span className="text-xs font-semibold">{t(refName("departments", x.dep))}</span> },
    { key: "credits", label: L("Credits", "ساعات"), render: (x) => <span className="text-xs font-bold">{x.credits ?? "—"}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.accreditation ?? "active"} /> },
  ],
  fields: [
    { key: "name", label: L("Program name", "اسم البرنامج"), type: "lang", required: true },
    { key: "degree", label: L("Degree type", "نوع الدرجة"), type: "lang", required: true },
    { key: "dep", label: L("Department", "القسم"), type: "select", required: true, optionsFrom: "departments", optionLabelKey: "name" },
    { key: "credits", label: L("Credit hours", "الساعات المعتمدة"), type: "number" },
    { key: "duration", label: L("Duration (years)", "المدة (سنوات)"), type: "number" },
    { key: "language", label: L("Teaching language", "لغة الدراسة"), type: "text" },
    { key: "coordinator", label: L("Program coordinator", "منسق البرنامج"), type: "lang" },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "spec", label: L("Program specification (PDF)", "توثيق البرنامج (PDF)"), type: "file" },
    { key: "plan", label: L("Study plan (PDF)", "الخطة الدراسية (PDF)"), type: "file" },
  ],
};

/* ---------- V3: About & Identity, SWOT, sections, regulations ---------- */

export const aboutSectionsEntity: EntityDef = {
  key: "about_sections",
  title: L("About & Identity Sections", "أقسام عن الكلية"),
  singular: L("section", "قسماً"),
  icon: Building2,
  searchKeys: ["title", "body"],
  filters: [{ key: "type", label: L("Type", "النوع"), options: [
    { value: "intro", label: L("Overview", "نبذة") },
    { value: "vision", label: L("Vision", "الرؤية") },
    { value: "mission", label: L("Mission", "الرسالة") },
    { value: "values", label: L("Core values", "القيم") },
    { value: "objectives", label: L("Strategic objectives", "الأهداف الاستراتيجية") },
    { value: "history", label: L("History", "التاريخ") },
    { value: "identity", label: L("Identity & symbols", "الهوية والرموز") },
  ] }],
  columns: [
    { key: "order", label: L("#", "#"), render: (x) => <span className="text-xs font-bold">{x.order ?? 0}</span> },
    { key: "title", label: L("Section", "القسم"), render: (x, t) => <span className="block max-w-[280px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "type", label: L("Type", "النوع"), render: (x, t) => <span className="text-xs font-medium text-secondary">{t(x.type)}</span> },
    { key: "body", label: L("Content", "المحتوى"), render: (x, t) => <span className="block max-w-[320px] truncate text-xs text-muted-foreground">{t(x.body)}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "active"} /> },
  ],
  fields: [
    { key: "title", label: L("Section title", "عنوان القسم"), type: "lang", required: true },
    { key: "type", label: L("Section type", "نوع القسم"), type: "select", required: true, options: [
      { value: "intro", label: L("Faculty overview", "نبذة عن الكلية") },
      { value: "vision", label: L("Vision", "الرؤية") },
      { value: "mission", label: L("Mission", "الرسالة") },
      { value: "values", label: L("Core values (one per line)", "القيم (قيمة في كل سطر)") },
      { value: "objectives", label: L("Strategic objectives (one per line)", "الأهداف الاستراتيجية (هدف في كل سطر)") },
      { value: "history", label: L("History & milestones", "التاريخ والمحطات") },
      { value: "identity", label: L("Identity & symbols", "الهوية والرموز") },
    ] },
    { key: "body", label: L("Content (AR & EN)", "المحتوى (عربي وإنجليزي)"), type: "langtext", required: true, wide: true },
    { key: "image", label: L("Section image / video poster", "صورة القسم / غلاف الفيديو"), type: "image" },
    { key: "video", label: L("Video URL (optional)", "رابط الفيديو (اختياري)"), type: "text" },
    { key: "order", label: L("Display order", "ترتيب العرض"), type: "number", required: true },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: [
      { value: "active", label: L("Published", "منشور") },
      { value: "draft", label: L("Unpublished (draft)", "غير منشور (مسودة)") },
    ] },
  ],
  defaults: { status: "active", order: 10 },
};

export const aboutVideosEntity: EntityDef = {
  key: "about_videos",
  title: L("About Page Videos", "فيديوهات صفحة عن الكلية"),
  singular: L("video", "فيديو"),
  icon: Video,
  searchKeys: ["title", "description"],
  columns: [
    { key: "poster", label: L("Poster", "الغلاف"), render: (x) => <img src={x.poster} alt="" className="h-10 w-16 rounded-md border border-border object-cover" /> },
    { key: "title", label: L("Title", "العنوان"), render: (x, t) => <span className="block max-w-[300px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "url", label: L("Link", "الرابط"), render: (x) => <span dir="ltr" className="block max-w-[220px] truncate text-xs text-muted-foreground">{x.url}</span> },
    { key: "order", label: L("Order", "الترتيب"), render: (x) => <span className="text-xs font-bold">{x.order ?? 0}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "active"} /> },
  ],
  fields: [
    { key: "title", label: L("Video title", "عنوان الفيديو"), type: "lang", required: true },
    { key: "description", label: L("Short description", "وصف مختصر"), type: "lang", wide: true },
    { key: "url", label: L("Video URL", "رابط الفيديو"), type: "text", required: true, hint: L("YouTube watch/embed link or uploaded .mp4", "رابط يوتيوب أو ملف .mp4 مرفوع") },
    { key: "poster", label: L("Poster image", "صورة الغلاف"), type: "image" },
    { key: "order", label: L("Display order", "ترتيب العرض"), type: "number" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["active", "draft"]) },
  ],
  defaults: { status: "active", order: 10 },
};

export const SOCIAL_PLATFORM_LABEL: Record<string, LText> = {
  facebook: L("Facebook", "فيسبوك"),
  instagram: L("Instagram", "إنستجرام"),
  linkedin: L("LinkedIn", "لينكدإن"),
  youtube: L("YouTube", "يوتيوب"),
  x: L("X (Twitter)", "إكس (تويتر)"),
  tiktok: L("TikTok", "تيك توك"),
  whatsapp: L("WhatsApp", "واتساب"),
  website: L("Website", "الموقع الإلكتروني"),
  other: L("Social network", "شبكة تواصل"),
};

export const socialLinksEntity: EntityDef = {
  key: "social_links",
  title: L("Social Media Links", "حسابات التواصل الاجتماعي"),
  singular: L("social link", "حساباً"),
  icon: Share2,
  searchKeys: ["platform", "label", "url"],
  columns: [
    { key: "platform", label: L("Platform", "المنصة"), render: (x, t) => <span className="text-[13px] font-semibold">{t(SOCIAL_PLATFORM_LABEL[x.platform] ?? L(String(x.platform), String(x.platform)))}</span> },
    { key: "label", label: L("Display label", "الاسم المعروض"), render: (x, t) => <span className="text-xs">{t(x.label) || "—"}</span> },
    { key: "url", label: L("URL", "الرابط"), render: (x) => <a href={x.url} target="_blank" rel="noreferrer" dir="ltr" className="block max-w-[260px] truncate text-xs text-secondary hover:underline">{x.url}</a> },
    { key: "order", label: L("Order", "الترتيب"), render: (x) => <span className="text-xs font-bold">{x.order ?? 0}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "active"} /> },
  ],
  fields: [
    { key: "platform", label: L("Platform", "المنصة"), type: "select", required: true, options: [
      { value: "facebook", label: L("Facebook", "فيسبوك") },
      { value: "instagram", label: L("Instagram", "إنستجرام") },
      { value: "linkedin", label: L("LinkedIn", "لينكدإن") },
      { value: "youtube", label: L("YouTube", "يوتيوب") },
      { value: "x", label: L("X (Twitter)", "إكس (تويتر)") },
      { value: "tiktok", label: L("TikTok", "تيك توك") },
      { value: "whatsapp", label: L("WhatsApp", "واتساب") },
      { value: "website", label: L("Website", "الموقع الإلكتروني") },
      { value: "other", label: L("Other", "أخرى") },
    ] },
    { key: "label", label: L("Display label (optional)", "الاسم المعروض (اختياري)"), type: "lang" },
    { key: "url", label: L("URL", "الرابط"), type: "text", required: true, hint: L("Full https:// link", "رابط كامل يبدأ بـ https://") },
    { key: "order", label: L("Display order", "ترتيب العرض"), type: "number" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["active", "draft"]) },
  ],
  defaults: { status: "active", order: 10 },
};

export const swotEntity: EntityDef = {
  key: "swot_items",
  title: L("SWOT Items", "عناصر التحليل الرباعي"),
  singular: L("SWOT item", "عنصراً"),
  icon: TrendingUp,
  searchKeys: ["title", "notes", "owner"],
  filters: [
    { key: "category", label: L("Category", "الفئة"), options: [
      { value: "strengths", label: L("Strengths", "نقاط القوة") },
      { value: "weaknesses", label: L("Weaknesses", "نقاط الضعف") },
      { value: "opportunities", label: L("Opportunities", "الفرص") },
      { value: "threats", label: L("Threats", "المخاطر") },
    ] },
    { key: "status", label: L("Status", "الحالة"), options: statusOptions(["pending", "in_progress", "completed", "overdue"]) },
  ],
  columns: [
    { key: "category", label: L("Category", "الفئة"), render: (x, t) => {
      const map: Record<string, LText> = { strengths: L("Strengths", "نقاط القوة"), weaknesses: L("Weaknesses", "نقاط الضعف"), opportunities: L("Opportunities", "الفرص"), threats: L("Threats", "المخاطر") };
      return <span className="text-xs font-bold text-secondary">{t(map[x.category] ?? L(x.category, x.category))}</span>;
    } },
    { key: "title", label: L("Item", "العنصر"), render: (x, t) => <span className="block max-w-[280px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "cycle", label: L("Cycle", "الدورة"), render: (x) => <span className="text-xs">{x.cycle ?? "—"}</span> },
    { key: "objectiveId", label: L("Strategic goal", "الهدف الاستراتيجي"), render: (x, t) => <span className="text-xs">{x.objectiveId ? t(refName("strategic_goals", x.objectiveId, "title")) : "—"}</span> },
    { key: "owner", label: L("Responsible", "المسؤول"), render: (x, t) => <span className="block max-w-[160px] truncate text-xs">{x.owner ? t(x.owner) : "—"}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "pending"} /> },
  ],
  fields: [
    { key: "category", label: L("SWOT category", "فئة التحليل"), type: "select", required: true, options: [
      { value: "strengths", label: L("Strengths", "نقاط القوة") },
      { value: "weaknesses", label: L("Weaknesses", "نقاط الضعف") },
      { value: "opportunities", label: L("Opportunities", "الفرص") },
      { value: "threats", label: L("Threats", "المخاطر") },
    ] },
    { key: "title", label: L("Item title", "عنصر التحليل"), type: "lang", required: true },
    { key: "notes", label: L("Description & supporting notes", "الوصف والملاحظات الداعمة"), type: "lang", wide: true, required: true },
    { key: "cycle", label: L("Academic year / planning cycle", "العام الجامعي / دورة التخطيط"), type: "text", required: true, hint: L("e.g. 2026/2027", "مثال: 2026/2027") },
    { key: "objectiveId", label: L("Linked strategic goal", "الهدف الاستراتيجي المرتبط"), type: "select", optionsFrom: "strategic_goals", optionLabelKey: "title" },
    { key: "action", label: L("Proposed improvement action", "إجراء التحسين المقترح"), type: "lang", wide: true },
    { key: "owner", label: L("Responsible person / committee", "الشخص أو اللجنة المسؤولة"), type: "lang" },
    { key: "status", label: L("Implementation status", "حالة التنفيذ"), type: "status", options: statusOptions(["pending", "in_progress", "completed", "overdue"]) },
    { key: "progress", label: L("Progress %", "نسبة التقدم %"), type: "number" },
    { key: "completedAt", label: L("Completion date", "تاريخ الإتمام"), type: "date" },
    { key: "order", label: L("Display order", "ترتيب العرض"), type: "number" },
  ],
  defaults: { status: "pending", progress: 0, order: 10 },
};

export const formSectionsEntity: EntityDef = {
  key: "form_sections",
  title: L("Form Sections", "أقسام النماذج"),
  singular: L("section", "قسماً"),
  icon: FileText,
  searchKeys: ["name", "description"],
  columns: [
    { key: "name", label: L("Section", "القسم"), render: (x, t) => <span className="text-[13px] font-semibold">{t(x.name)}</span> },
    { key: "description", label: L("Description", "الوصف"), render: (x, t) => <span className="block max-w-[320px] truncate text-xs">{t(x.description)}</span> },
    { key: "order", label: L("Order", "الترتيب"), render: (x) => <span className="text-xs font-bold">{x.order ?? 0}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "active"} /> },
  ],
  fields: [
    { key: "name", label: L("Name (AR & EN)", "الاسم (عربي وإنجليزي)"), type: "lang", required: true },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "order", label: L("Display order", "ترتيب العرض"), type: "number" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["active", "draft"]) },
  ],
  defaults: { status: "active", order: 10 },
};

export const surveySectionsEntity: EntityDef = {
  key: "survey_sections",
  title: L("Survey Sections", "أقسام الاستبيانات"),
  singular: L("section", "قسماً"),
  icon: ClipboardList,
  searchKeys: ["name", "description"],
  columns: [
    { key: "name", label: L("Section", "القسم"), render: (x, t) => <span className="text-[13px] font-semibold">{t(x.name)}</span> },
    { key: "description", label: L("Description", "الوصف"), render: (x, t) => <span className="block max-w-[320px] truncate text-xs">{t(x.description)}</span> },
    { key: "order", label: L("Order", "الترتيب"), render: (x) => <span className="text-xs font-bold">{x.order ?? 0}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "active"} /> },
  ],
  fields: [
    { key: "name", label: L("Name (AR & EN)", "الاسم (عربي وإنجليزي)"), type: "lang", required: true },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "order", label: L("Display order", "ترتيب العرض"), type: "number" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["active", "draft"]) },
  ],
  defaults: { status: "active", order: 10 },
};

export const regulationDocsEntity: EntityDef = {
  key: "regulation_docs",
  title: L("Regulation Documents", "وثائق اللوائح"),
  singular: L("regulation", "لائحة"),
  icon: Scale,
  searchKeys: ["title", "description"],
  filters: [
    { key: "category", label: L("Category", "الفئة"), options: [
      { value: "bylaw", label: L("Bylaw", "لائحة أساسية") },
      { value: "executive", label: L("Executive rules", "قواعد تنفيذية") },
      { value: "grading", label: L("Grading", "التقديرات") },
      { value: "transfer", label: L("Transfer & equivalency", "التحويل والمعادلة") },
      { value: "graduation", label: L("Graduation", "التخرج") },
    ] },
    { key: "editionId", label: L("Edition", "الإصدار"), options: [
      { value: "2020", label: L("2020 Edition", "إصدار 2020") },
      { value: "2023", label: L("2023 Edition", "إصدار 2023") },
      { value: "2026", label: L("2026 Edition", "إصدار 2026") },
    ] },
  ],
  columns: [
    { key: "title", label: L("Regulation", "اللائحة"), render: (x, t) => <span className="block max-w-[300px] truncate text-[13px] font-semibold">{t(x.title)}</span> },
    { key: "category", label: L("Category", "الفئة"), render: (x, t) => {
      const map: Record<string, LText> = { bylaw: L("Bylaw", "لائحة أساسية"), executive: L("Executive rules", "قواعد تنفيذية"), grading: L("Grading", "التقديرات"), transfer: L("Transfer & equivalency", "التحويل والمعادلة"), graduation: L("Graduation", "التخرج") };
      return <span className="text-xs font-medium text-secondary">{t(map[x.category] ?? L(x.category, x.category))}</span>;
    } },
    { key: "editionId", label: L("Edition", "الإصدار"), render: (x) => <span className="text-xs font-bold">{x.editionId}</span> },
    { key: "effectiveDate", label: L("Effective", "سريان"), render: (x) => <span className="text-xs">{x.effectiveDate}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "active"} /> },
  ],
  fields: [
    { key: "title", label: L("Regulation title", "عنوان اللائحة"), type: "lang", required: true },
    { key: "category", label: L("Category", "الفئة"), type: "select", required: true, options: [
      { value: "bylaw", label: L("Bylaw", "لائحة أساسية") },
      { value: "executive", label: L("Executive rules", "قواعد تنفيذية") },
      { value: "grading", label: L("Grading", "التقديرات") },
      { value: "transfer", label: L("Transfer & equivalency", "التحويل والمعادلة") },
      { value: "graduation", label: L("Graduation", "التخرج") },
    ] },
    { key: "editionId", label: L("Regulation edition", "إصدار اللائحة"), type: "select", required: true, options: [
      { value: "2020", label: L("2020 Edition", "إصدار 2020") },
      { value: "2023", label: L("2023 Edition", "إصدار 2023") },
      { value: "2026", label: L("2026 Edition", "إصدار 2026") },
    ] },
    { key: "description", label: L("Description (AR & EN)", "الوصف (عربي وإنجليزي)"), type: "lang", wide: true, required: true },
    { key: "file", label: L("Official PDF", "ملف PDF الرسمي"), type: "file" },
    { key: "effectiveDate", label: L("Effective date", "تاريخ السريان"), type: "date", required: true },
    { key: "approvedDate", label: L("Approval date", "تاريخ الاعتماد"), type: "date" },
    { key: "publishedBy", label: L("Published by", "جهة النشر"), type: "lang" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: [
      { value: "active", label: L("Published", "منشورة") },
      { value: "draft", label: L("Draft", "مسودة") },
      { value: "archived", label: L("Archived", "مؤرشفة") },
    ] },
    { key: "order", label: L("Display order", "ترتيب العرض"), type: "number" },
  ],
  defaults: { status: "active", order: 10, editionId: "2026" },
};

export const studyPlanRowsEntity: EntityDef = {
  key: "study_plans",
  title: L("Study Plan Courses", "مقررات الخطط الدراسية"),
  singular: L("plan row", "سطر خطة"),
  icon: BookOpen,
  searchKeys: ["courseCode", "courseTitle"],
  filters: [
    { key: "programId", label: L("Program", "البرنامج"), optionsFrom: "programs", optionLabelKey: "name" },
    { key: "editionId", label: L("Edition", "الإصدار"), options: [
      { value: "2020", label: L("2020 Edition", "إصدار 2020") },
      { value: "2023", label: L("2023 Edition", "إصدار 2023") },
      { value: "2026", label: L("2026 Edition", "إصدار 2026") },
    ] },
  ],
  columns: [
    { key: "programId", label: L("Program", "البرنامج"), render: (x, t) => <span className="block max-w-[180px] truncate text-xs">{t(refName("programs", x.programId))}</span> },
    { key: "semester", label: L("Sem.", "فصل"), render: (x) => <span className="text-xs font-bold">{x.semester}</span> },
    { key: "courseCode", label: L("Code", "الرمز"), render: (x) => <span className="text-[13px] font-bold text-primary">{x.courseCode}</span> },
    { key: "courseTitle", label: L("Course", "المقرر"), render: (x, t) => <span className="block max-w-[240px] truncate text-[13px] font-semibold">{t(x.courseTitle)}</span> },
    { key: "credits", label: L("Cr", "ساعة"), render: (x) => <span className="text-xs font-bold">{x.credits}</span> },
    { key: "type", label: L("Type", "النوع"), render: (x, t) => {
      const map: Record<string, LText> = { core: L("Core", "أساسي"), elective: L("Elective", "اختياري"), university: L("University", "جامعة") };
      return <span className="text-xs">{t(map[x.type] ?? L(x.type, x.type))}</span>;
    } },
  ],
  fields: [
    { key: "programId", label: L("Academic program", "البرنامج الأكاديمي"), type: "select", required: true, optionsFrom: "programs", optionLabelKey: "name" },
    { key: "editionId", label: L("Regulation edition", "إصدار اللائحة"), type: "select", required: true, options: [
      { value: "2020", label: L("2020 Edition", "إصدار 2020") },
      { value: "2023", label: L("2023 Edition", "إصدار 2023") },
      { value: "2026", label: L("2026 Edition", "إصدار 2026") },
    ] },
    { key: "level", label: L("Level (year 1-4)", "المستوى (1-4)"), type: "number", required: true },
    { key: "semester", label: L("Semester (1-8)", "الفصل (1-8)"), type: "number", required: true },
    { key: "courseCode", label: L("Course code", "رمز المقرر"), type: "text", required: true },
    { key: "courseTitle", label: L("Course title", "عنوان المقرر"), type: "lang", required: true },
    { key: "credits", label: L("Credit hours", "الساعات المعتمدة"), type: "number", required: true },
    { key: "type", label: L("Course type", "نوع المقرر"), type: "select", required: true, options: [
      { value: "core", label: L("Compulsory (core)", "أساسي (إجباري)") },
      { value: "elective", label: L("Elective", "اختياري") },
      { value: "university", label: L("University requirement", "متطلب جامعة") },
    ] },
    { key: "prereqs", label: L("Prerequisites (codes, comma-separated)", "المتطلبات السابقة (رموز مفصولة بفاصلة)"), type: "text" },
    { key: "order", label: L("Order in semester", "الترتيب داخل الفصل"), type: "number" },
  ],
  defaults: { credits: 3, level: 1, semester: 1, type: "core", order: 10, prereqs: [] },
};

export const cohortsEntity: EntityDef = {
  key: "cohorts",
  title: L("Student Cohorts", "الدفعات الطلابية"),
  singular: L("cohort", "دفعة"),
  icon: GraduationCap,
  searchKeys: ["label", "academicYear"],
  filters: [
    { key: "editionId", label: L("Regulation edition", "إصدار اللائحة"), options: [
      { value: "2020", label: L("2020 Edition", "إصدار 2020") },
      { value: "2023", label: L("2023 Edition", "إصدار 2023") },
      { value: "2026", label: L("2026 Edition", "إصدار 2026") },
    ] },
  ],
  columns: [
    { key: "label", label: L("Cohort", "الدفعة"), render: (x, t) => <span className="text-[13px] font-semibold">{t(x.label)}</span> },
    { key: "editionId", label: L("Regulation", "اللائحة"), render: (x) => <span className="text-xs font-bold text-primary">{x.editionId}</span> },
    { key: "effectiveFrom", label: L("From", "من"), render: (x) => <span className="text-xs">{x.effectiveFrom}</span> },
    { key: "effectiveTo", label: L("To", "إلى"), render: (x) => <span className="text-xs">{x.effectiveTo}</span> },
    { key: "studentCount", label: L("Students", "طلاب"), render: (x) => <span className="text-xs font-bold">{x.studentCount ?? 0}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status ?? "active"} /> },
  ],
  fields: [
    { key: "label", label: L("Cohort label", "اسم الدفعة"), type: "lang", required: true },
    { key: "editionId", label: L("Applicable regulation edition", "إصدار اللائحة المنطبق"), type: "select", required: true, options: [
      { value: "2020", label: L("2020 Edition", "إصدار 2020") },
      { value: "2023", label: L("2023 Edition", "إصدار 2023") },
      { value: "2026", label: L("2026 Edition", "إصدار 2026") },
    ] },
    { key: "academicYear", label: L("Academic year", "العام الجامعي"), type: "text", required: true },
    { key: "effectiveFrom", label: L("Edition effective from", "سريان الإصدار من"), type: "date", required: true },
    { key: "effectiveTo", label: L("Edition effective to", "سريان الإصدار إلى"), type: "date", required: true },
    { key: "studentCount", label: L("Student count", "عدد الطلاب"), type: "number" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["active", "closed"]) },
  ],
  defaults: { status: "active" },
};

/* ---------- System administration ---------- */

export const usersEntity: EntityDef = {
  key: "users",
  title: L("Platform Users", "مستخدمو المنصة"),
  singular: L("user", "مستخدم"),
  icon: UserCog,
  searchKeys: ["name", "email", "unit"],
  filters: [
    { key: "role", label: L("Role", "الدور"), options: [
      { value: "super_admin", label: L("Super Administrator", "المدير العام") },
      { value: "dean", label: L("Dean", "العميد") },
      { value: "vice_dean", label: L("Vice Dean", "وكيل الكلية") },
      { value: "quality_manager", label: L("Quality Manager", "مدير الجودة") },
      { value: "dept_head", label: L("Department Head", "رئيس قسم") },
      { value: "quality_member", label: L("Quality Member", "عضو الجودة") },
      { value: "staff", label: L("Academic Staff", "هيئة التدريس") },
      { value: "admin_staff", label: L("Administrative", "إداري") },
      { value: "student", label: L("Student", "طالب") },
      { value: "editor", label: L("Content Editor", "محرر محتوى") },
    ] },
    { key: "status", label: L("Status", "الحالة"), options: statusOptions(["active", "inactive"]) },
  ],
  columns: [
    { key: "name", label: L("User", "المستخدم"), render: (x, t) => <span className="text-[13px] font-semibold">{t(x.name)}</span> },
    { key: "email", label: L("Email", "البريد"), render: (x) => <span dir="ltr" className="text-xs">{x.email}</span> },
    { key: "role", label: L("Role", "الدور"), render: (x) => <span className="text-xs font-bold text-primary uppercase">{x.role}</span> },
    { key: "unit", label: L("Unit", "الوحدة"), render: (x, t) => <span className="text-xs">{t(x.unit)}</span> },
    { key: "status", label: L("Status", "الحالة"), render: (x) => <StatusBadgeCell status={x.status} /> },
  ],
  fields: [
    { key: "name", label: L("Full name", "الاسم"), type: "lang", required: true },
    { key: "email", label: L("Email", "البريد الإلكتروني"), type: "text", required: true },
    { key: "role", label: L("Role", "الدور"), type: "select", required: true, options: [
      { value: "super_admin", label: L("Super Administrator", "المدير العام") },
      { value: "dean", label: L("Dean", "العميد") },
      { value: "vice_dean", label: L("Vice Dean", "وكيل الكلية") },
      { value: "quality_manager", label: L("Quality Manager", "مدير الجودة") },
      { value: "dept_head", label: L("Department Head", "رئيس قسم") },
      { value: "quality_member", label: L("Quality Member", "عضو الجودة") },
      { value: "staff", label: L("Academic Staff", "هيئة التدريس") },
      { value: "admin_staff", label: L("Administrative", "إداري") },
      { value: "student", label: L("Student", "طالب") },
      { value: "editor", label: L("Content Editor", "محرر محتوى") },
    ] },
    { key: "unit", label: L("Unit", "الوحدة"), type: "lang" },
    { key: "status", label: L("Status", "الحالة"), type: "status", options: statusOptions(["active", "inactive"]) },
  ],
  defaults: { status: "active" },
};

/* ---------- Registry used by the Content Administration portal ---------- */

export const CONTENT_REGISTRY: EntityDef[] = [
  newsEntity, blogCategoriesEntity, eventsEntity, announcementsEntity, galleryEntity, videosEntity,
  partnershipsEntity, partnershipCategoriesEntity, testimonialsEntity, studentLifeEntity, orgChartsEntity,
  aboutSectionsEntity, aboutVideosEntity, socialLinksEntity,
];

export const ACADEMIC_REGISTRY: EntityDef[] = [
  departmentsEntity, programsEntity, coursesEntity, staffEntity,
  regulationDocsEntity, studyPlanRowsEntity, cohortsEntity,
];

export const QUALITY_REGISTRY: EntityDef[] = [
  standardsEntity, evidenceEntity, strategicEntity, committeesEntity, improvementEntity, swotEntity,
];

export const OPERATIONS_REGISTRY: EntityDef[] = [
  formTemplatesEntity, formSectionsEntity, requestsEntity,
  surveysEntity, surveySectionsEntity,
  researchProjectsEntity, publicationsEntity,
  serviceRequestsEntity, internshipsEntity,
  labsEntity, equipmentEntity, maintenanceEntity,
  issuesEntity, articlesEntity,
  usersEntity,
];

export const ALL_ENTITIES: EntityDef[] = [
  ...CONTENT_REGISTRY, ...ACADEMIC_REGISTRY, ...QUALITY_REGISTRY, ...OPERATIONS_REGISTRY,
];

export function findEntity(key: string): EntityDef | undefined {
  return ALL_ENTITIES.find((e) => e.key === key);
}
