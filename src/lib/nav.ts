import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard, Building2, ShieldCheck, BookOpen, HeartHandshake, LineChart,
  Users, GraduationCap, ExternalLink, MonitorCog, FlaskConical, Newspaper,
} from "lucide-react";
import { L, type LText } from "./i18n-core";

/* ============================================================
 * Horizontal top navigation (iu.edu.eg style)
 * ------------------------------------------------------------
 * The main menu groups the portals into a few top-level items
 * with dropdown panels. Each child links to /portal/<portal>/<page>.
 * Visibility is computed from the active workspace's permissions with
 * the same rules as the server route guard (src/lib/portal-access.ts);
 * hiding an item is a convenience, never the security boundary.
 * External systems (LMS / SIS) open in a new tab.
 * ============================================================ */

export type NavTarget = { portal: string; page?: string; params?: Record<string, string> };
export type NavExternal = { url: string; icon: LucideIcon };

export type NavChild = {
  id: string;
  label: LText;
  target: NavTarget;
};

export type NavMenu = {
  id: string;
  label: LText;
  icon: LucideIcon;
  /** Direct target when the menu has no dropdown. */
  target?: NavTarget;
  children?: NavChild[];
  /** External system opened in a new tab (e.g. LMS / SIS). */
  external?: NavExternal;
};

/** Official external university systems (never faked inside the platform). */
export const EXTERNAL_SYSTEMS: { id: string; label: LText; url: string; icon: LucideIcon }[] = [
  { id: "lms", label: L("LMS — E-Learning", "نظام التعلم الإلكتروني"), url: "https://lms.iu.edu.eg/", icon: GraduationCap },
  { id: "sis", label: L("SIS — Student Records", "نظام السجلات الطلابية"), url: "https://sis.iu.edu.eg/", icon: BookOpen },
];

/**
 * "My workspace" menu of the unified website (V3.2). Every entry is a tool
 * page inside the same site shell; each is listed only when the active role
 * may open it (canOpen, same rule as the server guard).
 */
export const NAV_MENUS: NavMenu[] = [
  {
    id: "dashboard",
    label: L("Overview", "نظرة عامة"),
    icon: LayoutDashboard,
    children: [
      { id: "d-executive", label: L("Executive overview", "النظرة التنفيذية"), target: { portal: "dashboard", page: "executive" } },
      { id: "d-academic", label: L("Academic affairs overview", "نظرة على الشؤون الأكاديمية"), target: { portal: "dashboard", page: "academic" } },
      { id: "d-administration", label: L("Administration overview", "نظرة على الشؤون الإدارية"), target: { portal: "dashboard", page: "administration" } },
      { id: "d-quality", label: L("Quality management overview", "نظرة على إدارة الجودة"), target: { portal: "dashboard", page: "quality" } },
      { id: "d-quality-workspace", label: L("My quality tasks", "مهامي في الجودة"), target: { portal: "dashboard", page: "quality-workspace" } },
      { id: "d-department", label: L("Department overview", "نظرة على القسم"), target: { portal: "dashboard", page: "department" } },
      { id: "d-program", label: L("Programme overview", "نظرة على البرنامج"), target: { portal: "dashboard", page: "program" } },
      { id: "d-faculty", label: L("My teaching & research", "تدريسي وأبحاثي"), target: { portal: "dashboard", page: "faculty" } },
      { id: "d-staff", label: L("My tasks & requests", "مهامي وطلباتي"), target: { portal: "dashboard", page: "staff" } },
      { id: "d-student", label: L("My studies & services", "دراستي وخدماتي"), target: { portal: "dashboard", page: "student" } },
    ],
  },
  {
    id: "college",
    label: L("Website content", "محتوى الموقع"),
    icon: Building2,
    children: [
      { id: "cms", label: L("Content management", "إدارة المحتوى"), target: { portal: "college", page: "cms" } },
      { id: "completeness", label: L("Content completeness", "اكتمال المحتوى"), target: { portal: "college", page: "completeness" } },
      { id: "messages", label: L("Contact messages", "رسائل التواصل"), target: { portal: "college", page: "messages" } },
    ],
  },
  {
    id: "quality",
    label: L("Quality & accreditation", "الجودة والاعتماد"),
    icon: ShieldCheck,
    children: [
      { id: "q-dash", label: L("Quality dashboard", "لوحة الجودة"), target: { portal: "quality", page: "dashboard" } },
      { id: "q-standards", label: L("Standards & indicators", "المعايير والمؤشرات"), target: { portal: "quality", page: "standards" } },
      { id: "q-review", label: L("Evidence management", "إدارة الأدلة"), target: { portal: "quality", page: "review" } },
      { id: "q-kpis", label: L("Strategic KPIs", "مؤشرات الأداء الاستراتيجية"), target: { portal: "quality", page: "kpis" } },
      { id: "q-strategic", label: L("Strategic plan", "الخطة الاستراتيجية"), target: { portal: "quality", page: "strategic" } },
      { id: "q-committees", label: L("Committees", "اللجان"), target: { portal: "quality", page: "committees" } },
      { id: "q-improvement", label: L("Improvement plans", "خطط التحسين"), target: { portal: "quality", page: "improvement" } },
    ],
  },
  {
    id: "academics",
    label: L("Academic tools", "الأدوات الأكاديمية"),
    icon: BookOpen,
    children: [
      { id: "reg-catalog", label: L("Course catalogue", "دليل المقررات"), target: { portal: "regulations", page: "catalog" } },
      { id: "reg-plans", label: L("Study plan builder", "إعداد الخطط الدراسية"), target: { portal: "regulations", page: "plans" } },
      { id: "reg-cohorts", label: L("Regulation versions & cohorts", "إصدارات اللوائح والدفعات"), target: { portal: "regulations", page: "cohorts" } },
      { id: "reg-rules", label: L("Academic rules", "القواعد الأكاديمية"), target: { portal: "regulations", page: "rules" } },
      { id: "research", label: L("Research portfolio", "محفظة البحث"), target: { portal: "research", page: "projects" } },
      { id: "journal", label: L("Scientific journal", "المجلة العلمية"), target: { portal: "journal", page: "overview" } },
    ],
  },
  {
    id: "services",
    label: L("Services", "الخدمات"),
    icon: HeartHandshake,
    children: [
      { id: "forms", label: L("Forms library", "مكتبة النماذج"), target: { portal: "forms", page: "library" } },
      { id: "submit-request", label: L("Submit a request", "تقديم طلب"), target: { portal: "forms", page: "submit" } },
      { id: "my-requests", label: L("Request tracking", "متابعة الطلبات"), target: { portal: "forms", page: "requests" } },
      { id: "my-surveys", label: L("My surveys", "استبياناتي"), target: { portal: "surveys", page: "my" } },
      { id: "surveys", label: L("Survey center", "مركز الاستبيانات"), target: { portal: "surveys", page: "library" } },
      { id: "students", label: L("Student services", "الخدمات الطلابية"), target: { portal: "students", page: "requests" } },
      { id: "advising", label: L("Academic advising", "الإرشاد الأكاديمي"), target: { portal: "students", page: "advising" } },
      { id: "labs", label: L("Lab bookings & maintenance", "حجز المعامل والصيانة"), target: { portal: "labs", page: "directory" } },
    ],
  },
  {
    id: "insights",
    label: L("Reports & administration", "التقارير والإدارة"),
    icon: LineChart,
    children: [
      { id: "reports", label: L("Reports", "التقارير"), target: { portal: "reports", page: "overview" } },
      { id: "admin", label: L("Users & roles", "المستخدمون والأدوار"), target: { portal: "admin", page: "users" } },
      { id: "admin-permissions", label: L("Permission matrix", "مصفوفة الصلاحيات"), target: { portal: "admin", page: "permissions" } },
      { id: "audit", label: L("Audit log", "سجل التدقيق"), target: { portal: "admin", page: "audit" } },
      { id: "admin-settings", label: L("System settings", "إعدادات النظام"), target: { portal: "admin", page: "settings" } },
    ],
  },
];

/** Flat portal index for the search palette (portal id + first page). */
export const PORTAL_INDEX: { id: string; label: LText; icon: LucideIcon; firstPage?: string }[] = [
  { id: "dashboard", label: L("My Dashboard", "لوحتي"), icon: LayoutDashboard },
  { id: "college", label: L("Website content", "محتوى الموقع"), icon: Building2, firstPage: "cms" },
  { id: "quality", label: L("Quality Assurance", "ضمان الجودة"), icon: ShieldCheck, firstPage: "dashboard" },
  { id: "forms", label: L("Forms & Requests", "النماذج والطلبات"), icon: BookOpen },
  { id: "surveys", label: L("Surveys", "الاستبيانات"), icon: MonitorCog },
  { id: "regulations", label: L("Academic Regulations", "اللوائح الأكاديمية"), icon: BookOpen, firstPage: "overview" },
  { id: "journal", label: L("Scientific Journal", "المجلة العلمية"), icon: Newspaper, firstPage: "overview" },
  { id: "research", label: L("Research & Innovation", "البحث والابتكار"), icon: FlaskConical, firstPage: "projects" },
  { id: "students", label: L("Student Services", "الخدمات الطلابية"), icon: HeartHandshake, firstPage: "requests" },
  { id: "labs", label: L("Labs & Facilities", "المعامل والتجهيزات"), icon: MonitorCog, firstPage: "directory" },
  { id: "reports", label: L("Executive Reports", "التقارير التنفيذية"), icon: LineChart, firstPage: "overview" },
  { id: "admin", label: L("System Administration", "إدارة النظام"), icon: LineChart, firstPage: "users" },
];

/** Resolve the current position for breadcrumbs and active states. */
export function findNavPosition(portal: string, page: string): { menu?: NavMenu; child?: NavChild } {
  for (const menu of NAV_MENUS) {
    if (menu.target?.portal === portal && !menu.children) return { menu };
    // Prefer an exact page match (several children may share one portal).
    const child = menu.children?.find(
      (c) => c.target.portal === portal && (!c.target.page || c.target.page === page)
    );
    if (child) return { menu, child };
  }
  return {};
}

export const ExternalLinkIcon = ExternalLink;
