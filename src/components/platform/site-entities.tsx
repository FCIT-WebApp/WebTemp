"use client";

/* CMS schemas of the unified website (V3.2). Each collection is edited with
 * the generic CrudManager, both in the CMS and in the contextual side panel
 * opened from the public page itself. Field keys match the stored items. */

import { pagePath } from "@/lib/page-routes";
import {
  Building2, CalendarDays, FileText, FlaskConical, GraduationCap, Handshake, Inbox, LayoutTemplate, Link2, Microscope, Network,
  Newspaper, PartyPopper, ScrollText, Share2, Users,
} from "lucide-react";
import { L, loc, type LText } from "@/lib/i18n";
import { NAV_MENUS } from "@/lib/nav";
import { portalPath } from "@/lib/portal-access";
import { UNIT_ACCREDITATION, UNIT_GROUPS, UNIT_KINDS, UNITS_PATH, unitPath } from "@/lib/units";
import { StatusBadgeCell, type EntityDef, type FieldDef } from "./crud-manager";
import { formatBytes } from "./field-editors";

const strong = (v: LText | string | undefined, t: (x: LText | string) => string) => <span className="block max-w-[300px] truncate text-[13px] font-semibold">{v ? t(v as LText) : "—"}</span>;
const statusCol = { key: "status", label: L("Status", "الحالة"), render: (x: any) => <StatusBadgeCell status={x.status ?? "draft"} /> };
const illustrativeCol = { key: "illustrative", label: L("Content", "المحتوى"), render: (x: any, t: (v: LText | string) => string) =>
  x.illustrative ? <span className="text-[11px] font-bold text-warning">{t(L("Illustrative example", "مثال توضيحي"))}</span>
    : x.verification === "verified" ? <span className="text-[11px] font-bold text-success">{t(L("Verified", "مُتحقق"))}</span>
    : <span className="text-[11px] text-muted-foreground">—</span> };
const deptField: FieldDef = { key: "departmentId", label: L("Department", "القسم"), type: "select", optionsFrom: "departments" };
const unitField: FieldDef = { key: "unitId", label: L("Unit or centre (also shown on its page)", "الوحدة أو المركز (يظهر أيضاً في صفحته)"), type: "select", optionsFrom: "units" };
const illustrativeField: FieldDef = { key: "illustrative", label: L("Illustrative example (not official content)", "مثال توضيحي (ليس محتوى رسمياً)"), type: "boolean" };
const orderField: FieldDef = { key: "order", label: L("Display order", "ترتيب العرض"), type: "number" };
const mediaField: FieldDef = { key: "media", label: L("Images & videos (gallery)", "الصور والفيديوهات (المعرض)"), type: "media", wide: true };

export const siteDepartmentsEntity: EntityDef = {
  key: "departments", title: L("Departments", "الأقسام العلمية"), singular: L("department", "قسم"), icon: Building2,
  searchKeys: ["name", "code"], workflow: { previewPath: (x) => `/academic/departments/${x.slug}` },
  columns: [{ key: "name", label: L("Department", "القسم"), render: (x, t) => strong(x.name, t) }, { key: "code", label: L("Code", "الرمز") }, statusCol],
  fields: [
    { key: "name", label: L("Official name", "الاسم الرسمي"), type: "lang", required: true },
    { key: "code", label: L("Code", "الرمز"), type: "text" },
    { key: "focus", label: L("Short summary", "ملخص قصير"), type: "lang", wide: true },
    { key: "description", label: L("Overview", "نظرة عامة"), type: "langtext", wide: true },
    { key: "vision", label: L("Vision", "الرؤية"), type: "langtext" },
    { key: "mission", label: L("Mission", "الرسالة"), type: "langtext" },
    { key: "researchAreas", label: L("Research areas", "مجالات البحث"), type: "langlist", wide: true },
    { key: "headId", label: L("Head of department (faculty profile)", "رئيس القسم (ملف عضو هيئة التدريس)"), type: "select", optionsFrom: "staff_members" },
    { key: "email", label: L("Contact e-mail", "البريد الإلكتروني"), type: "text" },
    { key: "image", label: L("Header image", "صورة الترويسة"), type: "image" },
    orderField,
  ],
};

export const siteStaffEntity: EntityDef = {
  key: "staff_members", title: L("Faculty profiles", "ملفات أعضاء هيئة التدريس"), singular: L("faculty profile", "ملف عضو"), icon: Users,
  searchKeys: ["name", "specialization", "email"], workflow: { previewPath: (x) => (x.slug ? `/academic/faculty/${x.slug}` : "/academic/faculty") },
  filters: [{ key: "dep", label: L("Department", "القسم"), optionsFrom: "departments" }],
  columns: [{ key: "name", label: L("Name", "الاسم"), render: (x, t) => strong(x.name, t) }, { key: "rank", label: L("Rank", "الدرجة") }, illustrativeCol, statusCol],
  fields: [
    { key: "name", label: L("Full name", "الاسم الكامل"), type: "lang", required: true },
    { key: "slug", label: L("Profile address (slug)", "عنوان الملف"), type: "text", hint: L("e.g. hany-mostafa", "مثال: hany-mostafa") },
    { key: "rank", label: L("Academic rank", "الدرجة العلمية"), type: "select", required: true, options: [
      { value: "professor", label: L("Professor", "أستاذ") }, { value: "associate", label: L("Associate Professor", "أستاذ مشارك") },
      { value: "assistant", label: L("Assistant Professor", "أستاذ مساعد") }, { value: "lecturer", label: L("Lecturer", "مدرس") },
      { value: "ta", label: L("Teaching Assistant", "معيد") }] },
    { key: "dep", label: L("Department", "القسم"), type: "select", optionsFrom: "departments" },
    { key: "position", label: L("Position", "المنصب"), type: "lang" },
    { key: "specialization", label: L("Research interests", "الاهتمامات البحثية"), type: "lang", wide: true },
    { key: "bio", label: L("Biography", "السيرة الذاتية"), type: "langtext", wide: true },
    { key: "qualifications", label: L("Qualifications", "المؤهلات"), type: "langlist", wide: true },
    { key: "courses", label: L("Courses taught", "المقررات"), type: "langlist", wide: true },
    { key: "email", label: L("E-mail", "البريد الإلكتروني"), type: "text" },
    { key: "office", label: L("Office", "المكتب"), type: "lang" },
    { key: "photo", label: L("Photo", "الصورة"), type: "image" },
    { key: "council", label: L("Faculty Council member", "عضو مجلس الكلية"), type: "boolean" },
    illustrativeField, orderField,
  ],
};

export const siteLabsEntity: EntityDef = {
  key: "labs", title: L("Laboratories", "المعامل"), singular: L("laboratory", "معمل"), icon: FlaskConical,
  searchKeys: ["name", "code", "room"], workflow: { previewPath: (x) => (x.slug ? `/academic/laboratories/${x.slug}` : "/academic/laboratories") },
  columns: [{ key: "name", label: L("Laboratory", "المعمل"), render: (x, t) => strong(x.name, t) }, { key: "room", label: L("Room", "القاعة") }, illustrativeCol, statusCol],
  fields: [
    { key: "name", label: L("Name", "الاسم"), type: "lang", required: true },
    { key: "code", label: L("Code", "الرمز"), type: "text" },
    { key: "dep", label: L("Department", "القسم"), type: "select", optionsFrom: "departments" },
    { key: "room", label: L("Room", "القاعة"), type: "text" },
    { key: "capacity", label: L("Capacity (seats)", "السعة (مقاعد)"), type: "number" },
    { key: "pcs", label: L("Workstations", "محطات العمل"), type: "number" },
    { key: "operational", label: L("Operating status", "حالة التشغيل"), type: "select", options: [
      { value: "operational", label: L("Operational", "يعمل") }, { value: "maintenance", label: L("Under maintenance", "تحت الصيانة") }] },
    { key: "overview", label: L("Overview", "نظرة عامة"), type: "langtext", wide: true },
    { key: "facilities", label: L("Facilities", "المرافق"), type: "langlist", wide: true },
    { key: "equipment", label: L("Equipment", "التجهيزات"), type: "langlist", wide: true },
    { key: "applications", label: L("Applications", "التطبيقات"), type: "langlist", wide: true },
    { key: "image", label: L("Main image", "الصورة الرئيسية"), type: "image" },
    mediaField, illustrativeField, orderField,
  ],
  defaults: { operational: "operational" },
};

export const siteResearchEntity: EntityDef = {
  key: "research_projects", title: L("Research projects", "المشروعات البحثية"), singular: L("research project", "مشروع بحثي"), icon: Microscope,
  searchKeys: ["title", "area"], workflow: { previewPath: (x) => (x.slug ? `/research/projects/${x.slug}` : "/research") },
  columns: [{ key: "title", label: L("Project", "المشروع"), render: (x, t) => strong(x.title, t) }, { key: "stage", label: L("Stage", "المرحلة") }, illustrativeCol, statusCol],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "slug", label: L("Page address (slug)", "عنوان الصفحة"), type: "slug" },
    { key: "summary", label: L("Short summary", "ملخص قصير"), type: "lang", wide: true },
    { key: "description", label: L("Full description", "الوصف الكامل"), type: "langtext", wide: true },
    { key: "area", label: L("Research area", "المجال البحثي"), type: "text" },
    deptField,
    { key: "stage", label: L("Stage", "المرحلة"), type: "select", options: [
      { value: "ongoing", label: L("Ongoing", "جارٍ") }, { value: "completed", label: L("Completed", "مكتمل") }, { value: "proposed", label: L("Proposed", "مقترح") }] },
    { key: "labId", label: L("Laboratory", "المعمل"), type: "select", optionsFrom: "labs" },
    { key: "researcherIds", label: L("Researchers (faculty profiles)", "الباحثون (ملفات الأعضاء)"), type: "multiselect", optionsFrom: "staff_members", wide: true },
    { key: "start", label: L("Start date", "تاريخ البدء"), type: "date" },
    { key: "end", label: L("End date", "تاريخ الانتهاء"), type: "date" },
    { key: "funder", label: L("Funding", "التمويل"), type: "lang" },
    { key: "image", label: L("Main image", "الصورة الرئيسية"), type: "image" },
    mediaField, illustrativeField,
  ],
  defaults: { stage: "ongoing" },
};

export const sitePublicationsEntity: EntityDef = {
  key: "publications", title: L("Publications", "المنشورات"), singular: L("publication", "منشور"), icon: ScrollText,
  searchKeys: ["title", "authors", "venue", "doi"], workflow: { previewPath: (x) => (x.slug ? `/research/publications/${x.slug}` : "/research#publications") },
  columns: [{ key: "title", label: L("Title", "العنوان"), render: (x, t) => strong(x.title, t) }, { key: "year", label: L("Year", "السنة") }, illustrativeCol, statusCol],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "slug", label: L("Page address (slug)", "عنوان الصفحة"), type: "slug" },
    { key: "authors", label: L("Authors", "المؤلفون"), type: "lang", required: true },
    { key: "venue", label: L("Journal / conference", "المجلة / المؤتمر"), type: "lang" },
    { key: "year", label: L("Publication year", "سنة النشر"), type: "number", required: true },
    { key: "kind", label: L("Type", "النوع"), type: "select", options: [
      { value: "journal", label: L("Journal article", "بحث في دورية") }, { value: "conference", label: L("Conference paper", "بحث في مؤتمر") },
      { value: "book", label: L("Book", "كتاب") }, { value: "chapter", label: L("Book chapter", "فصل في كتاب") }, { value: "thesis", label: L("Thesis", "رسالة علمية") }, { value: "other", label: L("Other", "أخرى") }] },
    { key: "abstract", label: L("Abstract", "الملخص"), type: "langtext", wide: true },
    { key: "doi", label: L("DOI (e.g. 10.3390/e23101264) — only a real, registered DOI", "معرّف DOI (مثل 10.3390/e23101264) — حقيقي ومسجل فقط"), type: "text" },
    { key: "url", label: L("Publisher / publication page (https://…)", "صفحة الناشر أو المنشور (https://…)"), type: "text" },
    { key: "scholarUrl", label: L("Google Scholar link (https://scholar.google.com/…)", "رابط Google Scholar"), type: "text" },
    { key: "pdf", label: L("PDF file (upload)", "ملف PDF (رفع)"), type: "document", wide: true },
    { key: "pdfUrl", label: L("…or external PDF link (https://…)", "…أو رابط PDF خارجي (https://…)"), type: "text" },
    { key: "staffIds", label: L("Related faculty members", "أعضاء هيئة التدريس المرتبطون"), type: "multiselect", optionsFrom: "staff_members", wide: true },
    deptField,
    { key: "projectId", label: L("Research project", "المشروع البحثي"), type: "select", optionsFrom: "research_projects", optionLabelKey: "title" },
    illustrativeField,
  ],
  defaults: { kind: "journal", illustrative: false },
};

export const sitePartnershipsEntity: EntityDef = {
  key: "partnerships", title: L("Partnerships", "الشراكات"), singular: L("partnership", "شراكة"), icon: Handshake,
  searchKeys: ["name"], workflow: { previewPath: (x) => (x.slug ? `/partnerships/${x.slug}` : "/partnerships") },
  filters: [{ key: "categoryId", label: L("Category", "الفئة"), optionsFrom: "partnership_categories" }],
  columns: [{ key: "name", label: L("Partner", "الشريك"), render: (x, t) => strong(x.name, t) }, { key: "partnerStatus", label: L("Agreement", "الاتفاقية") }, illustrativeCol, statusCol],
  fields: [
    { key: "name", label: L("Partner name", "اسم الشريك"), type: "lang", required: true },
    { key: "categoryId", label: L("Category", "الفئة"), type: "select", optionsFrom: "partnership_categories", required: true },
    { key: "description", label: L("Description", "الوصف"), type: "langtext", wide: true },
    { key: "areas", label: L("Areas of cooperation", "مجالات التعاون"), type: "langlist", wide: true },
    { key: "activities", label: L("Joint activities", "الأنشطة المشتركة"), type: "langlist", wide: true },
    { key: "partnerStatus", label: L("Agreement status", "حالة الاتفاقية"), type: "select", options: [
      { value: "active", label: L("Active", "سارية") }, { value: "under_renewal", label: L("Under renewal", "قيد التجديد") },
      { value: "completed", label: L("Completed", "منتهية") }, { value: "proposed", label: L("Proposed", "مقترحة") }] },
    { key: "startDate", label: L("Start date", "تاريخ البدء"), type: "date" },
    { key: "endDate", label: L("End date", "تاريخ الانتهاء"), type: "date" },
    { key: "logo", label: L("Logo (only with the partner's permission)", "الشعار (بإذن الشريك فقط)"), type: "image" },
    { key: "website", label: L("Website (https://…)", "الموقع الإلكتروني"), type: "text" },
    mediaField, illustrativeField, orderField,
  ],
  defaults: { partnerStatus: "active", illustrative: false },
};

export const sitePartnershipCategoriesEntity: EntityDef = {
  key: "partnership_categories", title: L("Partnership categories", "فئات الشراكات"), singular: L("category", "فئة"), icon: Link2,
  searchKeys: ["name"], columns: [{ key: "name", label: L("Category", "الفئة"), render: (x, t) => strong(x.name, t) }, { key: "order", label: L("Order", "الترتيب") }],
  fields: [{ key: "name", label: L("Name", "الاسم"), type: "lang", required: true }, orderField],
};

/** Online tools a unit may point to: the "My workspace" entries, addressed by their URL. */
const TOOL_OPTIONS = NAV_MENUS.filter((m) => m.id !== "college").flatMap((m) => (m.children ?? []).map((c) => ({ value: portalPath(c.target.portal, c.target.page ?? ""), label: c.label })));

export const siteUnitsEntity: EntityDef = {
  key: "units", title: L("Units & centres", "الوحدات والمراكز"), singular: L("unit or centre", "وحدة أو مركز"), icon: Network,
  searchKeys: ["name", "summary", "slug"], workflow: { previewPath: (x) => unitPath(x.slug) },
  filters: [{ key: "group", label: L("Group", "المجموعة"), options: UNIT_GROUPS.map((g) => ({ value: g.id, label: g.label })) }],
  columns: [
    { key: "name", label: L("Unit or centre", "الوحدة أو المركز"), render: (x, t) => strong(x.name, t) },
    { key: "group", label: L("Group", "المجموعة"), render: (x, t) => { const g = UNIT_GROUPS.find((y) => y.id === x.group); return <span className="text-[12.5px]">{g ? t(g.label) : "—"}</span>; } },
    illustrativeCol, statusCol,
  ],
  fields: [
    { key: "name", label: L("Official name", "الاسم الرسمي"), type: "lang", required: true },
    { key: "slug", label: L("Page address (slug)", "عنوان الصفحة"), type: "slug" },
    { key: "group", label: L("Group", "المجموعة"), type: "select", required: true, options: UNIT_GROUPS.map((g) => ({ value: g.id, label: g.label })) },
    { key: "kind", label: L("Type", "النوع"), type: "select", required: true, options: Object.entries(UNIT_KINDS).map(([value, label]) => ({ value, label })) },
    { key: "summary", label: L("Short summary (shown in the directory)", "ملخص قصير (يظهر في الدليل)"), type: "lang", required: true, wide: true },
    { key: "overview", label: L("About the unit", "نبذة عن الوحدة"), type: "langtext", wide: true },
    { key: "vision", label: L("Vision", "الرؤية"), type: "langtext" },
    { key: "mission", label: L("Mission", "الرسالة"), type: "langtext" },
    { key: "goals", label: L("Goals", "الأهداف"), type: "langlist", wide: true },
    { key: "services", label: L("Services and tasks", "الخدمات والمهام"), type: "langlist", wide: true },
    { key: "audience", label: L("Who it serves", "الفئات المستفيدة"), type: "langlist", wide: true },
    { key: "committees", label: L("Committees and sub-units (heading = name, one task per line)", "اللجان والوحدات الفرعية (العنوان = الاسم، وكل مهمة في سطر)"), type: "sections", wide: true },
    { key: "structure", label: L("Organisational chart (one post per line; dashes give the level: Board, - Director, -- Deputy)", "الهيكل التنظيمي (منصب في كل سطر، والشرطات تحدد المستوى: مجلس الإدارة، - المدير، -- النائب)"), type: "langlist", wide: true },
    { key: "board", label: L("Members of the board (by post)", "تشكيل مجلس الإدارة (بالمناصب)"), type: "langlist", wide: true },
    { key: "accreditationStatus", label: L("Accreditation status (only when officially confirmed)", "حالة الاعتماد (بعد تأكيدها رسمياً فقط)"), type: "select", options: Object.entries(UNIT_ACCREDITATION).map(([value, label]) => ({ value, label })) },
    { key: "accreditationNote", label: L("About the accreditation", "تفاصيل الاعتماد"), type: "langtext", wide: true },
    { key: "guideUrl", label: L("Link to the unit's guide or regulations (https://…)", "رابط دليل الوحدة أو لائحتها (https://…)"), type: "text" },
    { key: "guideLabel", label: L("Name of the guide", "اسم الدليل"), type: "lang" },
    { key: "guideNote", label: L("Note under the guide (e.g. date of approval)", "ملاحظة أسفل الدليل (مثال: تاريخ الاعتماد)"), type: "lang", wide: true },
    { key: "headId", label: L("Head (faculty profile)", "المدير (ملف عضو هيئة التدريس)"), type: "select", optionsFrom: "staff_members" },
    { key: "memberIds", label: L("Team (faculty profiles)", "فريق العمل (ملفات الأعضاء)"), type: "multiselect", optionsFrom: "staff_members", wide: true },
    { key: "location", label: L("Place", "المكان"), type: "lang" },
    { key: "hours", label: L("Working hours", "مواعيد العمل"), type: "lang" },
    { key: "email", label: L("E-mail", "البريد الإلكتروني"), type: "text" },
    { key: "phone", label: L("Phone", "الهاتف"), type: "text" },
    { key: "website", label: L("Own website (https://…)", "موقع إلكتروني خاص (https://…)"), type: "text" },
    { key: "link", label: L("Related page on this site (e.g. /quality-assurance)", "صفحة مرتبطة في الموقع (مثال: /quality-assurance)"), type: "text" },
    { key: "linkLabel", label: L("Name of the related page", "اسم الصفحة المرتبطة"), type: "lang" },
    { key: "tools", label: L("Online services (each person sees only those their role may open)", "الخدمات الإلكترونية (يرى كل مستخدم ما يسمح به دوره فقط)"), type: "multiselect", options: TOOL_OPTIONS, wide: true },
    { key: "image", label: L("Header image", "صورة الترويسة"), type: "image" },
    mediaField, illustrativeField, orderField,
  ],
  defaults: { kind: "unit", illustrative: false },
};

export const siteDocumentsEntity: EntityDef = {
  key: "academic_documents", title: L("Academic documents", "الوثائق الأكاديمية"), singular: L("document", "وثيقة"), icon: FileText,
  searchKeys: ["title", "academicYear", "version"], workflow: { previewPath: (x) => (x.category === "study_plan" ? "/academic/study-plans" : x.category === "regulations" ? "/academic/regulations" : x.category === "unit" ? UNITS_PATH : "/quality-assurance") },
  filters: [{ key: "category", label: L("Category", "الفئة"), options: [
    { value: "regulations", label: L("Regulations", "اللوائح") }, { value: "study_plan", label: L("Study plans", "الخطط الدراسية") },
    { value: "quality", label: L("Quality", "الجودة") }, { value: "programme", label: L("Programme", "البرنامج") },
    { value: "unit", label: L("Units & centres", "الوحدات والمراكز") }] }],
  columns: [
    { key: "title", label: L("Document", "الوثيقة"), render: (x, t) => strong(x.title, t) },
    { key: "academicYear", label: L("Year · version", "السنة · الإصدار"), render: (x) => <span className="text-[12.5px]">{x.academicYear ?? "—"} · v{x.version ?? "—"}</span> },
    { key: "file", label: L("File", "الملف"), render: (x) => <span className="text-[12px]">{x.file ? `PDF · ${formatBytes(x.file.size)}` : "—"}</span> },
    statusCol,
  ],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "category", label: L("Category", "الفئة"), type: "select", required: true, options: [
      { value: "regulations", label: L("Academic regulations", "اللوائح الأكاديمية") }, { value: "study_plan", label: L("Study plan", "خطة دراسية") },
      { value: "quality", label: L("Quality document", "وثيقة جودة") }, { value: "programme", label: L("Programme document", "وثيقة برنامج") },
      { value: "unit", label: L("Unit or centre document", "وثيقة وحدة أو مركز") }] },
    { key: "description", label: L("Description", "الوصف"), type: "lang", wide: true },
    { key: "academicYear", label: L("Academic year (e.g. 2026/2027)", "العام الأكاديمي (مثال 2026/2027)"), type: "text" },
    { key: "version", label: L("Version (e.g. 1.0)", "الإصدار (مثال 1.0)"), type: "text" },
    deptField, unitField,
    { key: "file", label: L("PDF file", "ملف PDF"), type: "document", wide: true },
    illustrativeField, orderField,
  ],
  defaults: { category: "regulations", version: "1.0" },
};

export const siteActivitiesEntity: EntityDef = {
  key: "student_activities", title: L("Student activities", "الأنشطة الطلابية"), singular: L("activity", "نشاط"), icon: PartyPopper,
  searchKeys: ["title", "slug"], workflow: { previewPath: (x) => (x.slug ? `/student-activities/${x.slug}` : "/student-activities") },
  columns: [{ key: "title", label: L("Activity", "النشاط"), render: (x, t) => strong(x.title, t) }, { key: "date", label: L("Date", "التاريخ") }, illustrativeCol, statusCol],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "slug", label: L("Page address (slug)", "عنوان الصفحة"), type: "slug" },
    { key: "category", label: L("Category", "الفئة"), type: "select", options: [
      { value: "club", label: L("Clubs", "الأندية") }, { value: "competition", label: L("Competitions & hackathons", "المسابقات والهاكاثونات") },
      { value: "workshop", label: L("Workshops", "ورش العمل") }, { value: "volunteering", label: L("Volunteering & community", "التطوع وخدمة المجتمع") },
      { value: "sports", label: L("Sports & culture", "الرياضة والثقافة") }, { value: "career", label: L("Career & projects", "التطوير المهني والمشروعات") }] },
    { key: "date", label: L("Date", "التاريخ"), type: "date" },
    { key: "location", label: L("Place", "المكان"), type: "lang" },
    { key: "summary", label: L("Summary", "الملخص"), type: "lang", wide: true },
    { key: "body", label: L("Description", "الوصف"), type: "langtext", wide: true },
    deptField, { key: "image", label: L("Cover image", "صورة الغلاف"), type: "image" }, mediaField, illustrativeField,
  ],
};

export const siteNewsEntity: EntityDef = {
  key: "news", title: L("News", "الأخبار"), singular: L("news item", "خبر"), icon: Newspaper,
  searchKeys: ["title", "tags"], workflow: { previewPath: (x) => (x.slug ? `/news/${x.slug}` : "/news") },
  filters: [{ key: "categoryId", label: L("Category", "الفئة"), optionsFrom: "blog_categories" }],
  columns: [{ key: "title", label: L("Title", "العنوان"), render: (x, t) => strong(x.title, t) }, { key: "date", label: L("Date", "التاريخ") }, illustrativeCol, statusCol],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "excerpt", label: L("Summary", "الملخص"), type: "lang", wide: true },
    { key: "body", label: L("Article", "نص الخبر"), type: "langtext", wide: true },
    { key: "date", label: L("Date", "التاريخ"), type: "date", required: true },
    { key: "categoryId", label: L("Category", "الفئة"), type: "select", optionsFrom: "blog_categories" },
    { key: "tags", label: L("Tags", "الوسوم"), type: "tags" },
    deptField, unitField,
    { key: "eventId", label: L("Related event", "الفعالية المرتبطة"), type: "select", optionsFrom: "events", optionLabelKey: "title" },
    { key: "image", label: L("Cover image", "صورة الغلاف"), type: "image" },
    mediaField,
    { key: "author", label: L("Author", "الكاتب"), type: "text" },
    { key: "featured", label: L("Featured on the homepage", "مميز في الرئيسية"), type: "boolean" },
    illustrativeField,
  ],
};

export const siteEventsEntity: EntityDef = {
  key: "events", title: L("Events", "الفعاليات"), singular: L("event", "فعالية"), icon: CalendarDays,
  searchKeys: ["title"], workflow: { previewPath: (x) => (x.slug ? `/events/${x.slug}` : "/events") },
  columns: [{ key: "title", label: L("Event", "الفعالية"), render: (x, t) => strong(x.title, t) }, { key: "date", label: L("Date", "التاريخ") }, illustrativeCol, statusCol],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "description", label: L("Description", "الوصف"), type: "langtext", wide: true },
    { key: "startsAt", label: L("Starts", "يبدأ"), type: "datetime", required: true },
    { key: "endsAt", label: L("Ends", "ينتهي"), type: "datetime" },
    { key: "location", label: L("Location", "المكان"), type: "lang" },
    deptField, unitField,
    { key: "registrationUrl", label: L("Registration link (https://…)", "رابط التسجيل"), type: "text" },
    { key: "image", label: L("Cover image", "صورة الغلاف"), type: "image" },
    mediaField, illustrativeField,
  ],
};

export const siteSocialEntity: EntityDef = {
  key: "social_links", title: L("Social media links", "روابط التواصل الاجتماعي"), singular: L("social link", "رابط"), icon: Share2,
  searchKeys: ["platform", "url"],
  columns: [{ key: "platform", label: L("Platform", "المنصة") }, { key: "url", label: L("Link", "الرابط"), render: (x) => <code className="text-[11.5px]">{x.url || "—"}</code> },
    { key: "visible", label: L("Shown", "ظاهر"), render: (x, t) => <span className="text-[12px]">{x.visible ? t(L("Yes", "نعم")) : t(L("No", "لا"))}</span> }],
  fields: [
    { key: "platform", label: L("Platform", "المنصة"), type: "select", required: true, options: ["facebook", "instagram", "youtube", "tiktok", "linkedin", "x", "website"].map((p) => ({ value: p, label: p })) },
    { key: "label", label: L("Label", "الاسم"), type: "lang", required: true },
    { key: "url", label: L("Official URL (https://…)", "الرابط الرسمي"), type: "text" },
    { key: "visible", label: L("Show in the header and footer", "إظهار في الترويسة والتذييل"), type: "boolean" },
    orderField,
  ],
  defaults: { visible: false },
};

export const contactMessagesEntity: EntityDef = {
  key: "contact_messages", title: L("Contact messages", "رسائل التواصل"), singular: L("message", "رسالة"), icon: Inbox,
  searchKeys: ["name", "email", "subject"],
  filters: [{ key: "status", label: L("Status", "الحالة"), options: [{ value: "new", label: L("New", "جديدة") }, { value: "in_progress", label: L("In progress", "قيد المعالجة") }, { value: "closed", label: L("Closed", "مغلقة") }] }],
  columns: [
    { key: "subject", label: L("Subject", "الموضوع"), render: (x) => <span className="block max-w-[280px] truncate text-[13px] font-semibold">{x.subject}</span> },
    { key: "name", label: L("From", "المرسل") }, { key: "receivedAt", label: L("Received", "الاستلام"), render: (x) => <span className="text-[12px]">{String(x.receivedAt ?? "").slice(0, 16).replace("T", " ")}</span> },
    { key: "status", label: L("Status", "الحالة") },
  ],
  fields: [
    { key: "status", label: L("Status", "الحالة"), type: "select", options: [{ value: "new", label: L("New", "جديدة") }, { value: "in_progress", label: L("In progress", "قيد المعالجة") }, { value: "closed", label: L("Closed", "مغلقة") }] },
    { key: "note", label: L("Internal note", "ملاحظة داخلية"), type: "textarea", wide: true },
  ],
};

export const sitePagesEntity: EntityDef = {
  key: "pages", title: L("Website pages", "صفحات الموقع"), singular: L("page", "صفحة"), icon: LayoutTemplate,
  searchKeys: ["title", "slug"], workflow: { previewPath: (x) => pagePath(x.slug) },
  columns: [{ key: "title", label: L("Page", "الصفحة"), render: (x, t) => strong(x.title, t) }, { key: "slug", label: L("Address", "العنوان"), render: (x) => <code className="text-[11.5px]" dir="ltr">{pagePath(x.slug) ?? x.slug}</code> }, statusCol],
  fields: [
    { key: "title", label: L("Title", "العنوان"), type: "lang", required: true },
    { key: "slug", label: L("Page address (slug)", "عنوان الصفحة (slug)"), type: "slug" },
    { key: "summary", label: L("Summary", "الملخص"), type: "lang", wide: true },
    { key: "body", label: L("Body", "النص"), type: "langtext", wide: true },
    { key: "heroImage", label: L("Header image", "صورة الترويسة"), type: "image" },
    { key: "sections", label: L("Sections", "الأقسام"), type: "sections", wide: true },
  ],
};

export { SYSTEM_PAGE_ROUTES as PAGE_ROUTES } from "@/lib/page-routes";

export const programsSiteEntity = (base: EntityDef): EntityDef => ({ ...base, icon: GraduationCap, workflow: { previewPath: (x) => (x.slug ? `/academic/programmes/${x.slug}` : "/academic/programmes") } });

export function itemTitle(x: any, lang: "en" | "ar"): string {
  return loc(x?.title ?? x?.name ?? x?.subject ?? x?.id, lang);
}
