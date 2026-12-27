/* ============================================================================
 * Permission matrix — SINGLE SOURCE OF TRUTH
 * ----------------------------------------------------------------------------
 * Used by:
 *   - the browser (demo mode, and to render the UI in live mode),
 *   - the server (server actions check permissions before touching the DB),
 *   - scripts/generate-rbac-seed.ts → supabase/seed/01_rbac.sql
 *     (role_permissions rows enforced by Postgres RLS).
 * A unit test fails if the generated SQL is out of date.
 *
 * This file must stay dependency-free (it is executed directly by Node).
 * ==========================================================================*/

export type Action =
  | "view" | "create" | "edit" | "delete" | "approve" | "publish" | "export" | "manage_permissions";
export type Scope = "all" | "department" | "own";

export const ACTIONS: Action[] = [
  "view", "create", "edit", "delete", "approve", "publish", "export", "manage_permissions",
];

export type ModuleDef = { key: string; en: string; ar: string; category: string };

/** Every permission-managed module. Keys match the app's collection keys. */
export const MODULES: ModuleDef[] = [
  // Public website / CMS
  { key: "pages", en: "Website pages", ar: "صفحات الموقع", category: "cms" },
  { key: "hero_slides", en: "Homepage hero", ar: "واجهة الصفحة الرئيسية", category: "cms" },
  { key: "news", en: "News", ar: "الأخبار", category: "cms" },
  { key: "events", en: "Events", ar: "الفعاليات", category: "cms" },
  { key: "announcements", en: "Announcements", ar: "الإعلانات", category: "cms" },
  { key: "research_highlights", en: "Research highlights", ar: "أبرز البحوث", category: "cms" },
  { key: "gallery", en: "Gallery", ar: "معرض الصور", category: "cms" },
  { key: "videos", en: "Videos", ar: "الفيديوهات", category: "cms" },
  { key: "testimonials", en: "Testimonials", ar: "آراء", category: "cms" },
  { key: "student_life", en: "Student life", ar: "الحياة الطلابية", category: "cms" },
  { key: "org_charts", en: "Organisation charts", ar: "الهياكل التنظيمية", category: "cms" },
  { key: "partnerships", en: "Partnerships", ar: "الشراكات", category: "cms" },
  { key: "partnership_categories", en: "Partnership categories", ar: "فئات الشراكات", category: "cms" },
  { key: "blog_categories", en: "News categories", ar: "فئات الأخبار", category: "cms" },
  { key: "about_sections", en: "About sections", ar: "أقسام صفحة عن الكلية", category: "cms" },
  { key: "about_videos", en: "About videos", ar: "فيديوهات التعريف", category: "cms" },
  { key: "social_links", en: "Social links", ar: "روابط التواصل", category: "cms" },
  { key: "academic_documents", en: "Academic documents (regulations, study plans, quality)", ar: "الوثائق الأكاديمية (اللوائح والخطط ووثائق الجودة)", category: "cms" },
  { key: "student_activities", en: "Student activities (website)", ar: "الأنشطة الطلابية (الموقع)", category: "cms" },
  { key: "units", en: "Units & centres", ar: "الوحدات والمراكز", category: "cms" },
  { key: "dean_message", en: "Dean's message", ar: "كلمة العميد", category: "cms" },
  { key: "site_settings", en: "Site settings", ar: "إعدادات الموقع", category: "cms" },
  { key: "navigation", en: "Navigation menus", ar: "قوائم التنقل", category: "cms" },
  { key: "departments", en: "Departments", ar: "الأقسام العلمية", category: "academic" },
  { key: "programs", en: "Academic programmes", ar: "البرامج الأكاديمية", category: "academic" },
  { key: "staff_members", en: "Faculty profiles", ar: "ملفات أعضاء هيئة التدريس", category: "academic" },
  // Quality
  { key: "standards", en: "Accreditation standards", ar: "معايير الاعتماد", category: "quality" },
  { key: "criteria", en: "Criteria", ar: "المؤشرات الفرعية", category: "quality" },
  { key: "evidence", en: "Evidence", ar: "الأدلة", category: "quality" },
  { key: "strategic_goals", en: "Strategic plan", ar: "الخطة الاستراتيجية", category: "quality" },
  { key: "kpis", en: "KPIs", ar: "مؤشرات الأداء", category: "quality" },
  { key: "committees", en: "Committees", ar: "اللجان", category: "quality" },
  { key: "improvement", en: "Corrective & preventive actions", ar: "الإجراءات التصحيحية والوقائية", category: "quality" },
  { key: "swot_items", en: "SWOT analysis", ar: "التحليل الرباعي", category: "quality" },
  { key: "quality_reports", en: "Quality reports", ar: "تقارير الجودة", category: "quality" },
  { key: "internal_audits", en: "Internal audits", ar: "المراجعات الداخلية", category: "quality" },
  { key: "surveys", en: "Surveys", ar: "الاستبيانات", category: "quality" },
  { key: "survey_responses", en: "Survey responses", ar: "إجابات الاستبيانات", category: "quality" },
  { key: "survey_sections", en: "Survey sections", ar: "أقسام الاستبيانات", category: "quality" },
  // Academic affairs
  { key: "courses", en: "Course catalogue", ar: "دليل المقررات", category: "academic" },
  { key: "regulation_docs", en: "Regulation documents", ar: "وثائق اللوائح", category: "academic" },
  { key: "study_plans", en: "Study plans", ar: "الخطط الدراسية", category: "academic" },
  { key: "cohorts", en: "Cohorts", ar: "الدفعات", category: "academic" },
  { key: "cohort_students", en: "Cohort assignments", ar: "توزيع الطلاب على الدفعات", category: "academic" },
  { key: "rules", en: "Academic rules", ar: "القواعد الأكاديمية", category: "academic" },
  { key: "issues", en: "Journal issues", ar: "أعداد المجلة", category: "research" },
  { key: "articles", en: "Journal articles", ar: "مقالات المجلة", category: "research" },
  { key: "research_projects", en: "Research projects", ar: "المشروعات البحثية", category: "research" },
  { key: "publications", en: "Publications", ar: "المنشورات", category: "research" },
  // Services & students
  { key: "form_templates", en: "Form templates", ar: "قوالب النماذج", category: "services" },
  { key: "form_sections", en: "Form sections", ar: "أقسام النماذج", category: "services" },
  { key: "requests", en: "Form requests", ar: "الطلبات", category: "services" },
  { key: "service_requests", en: "Student service requests", ar: "طلبات الخدمات الطلابية", category: "services" },
  { key: "internships", en: "Internships", ar: "التدريب الميداني", category: "services" },
  { key: "students", en: "Student records", ar: "سجلات الطلاب", category: "services" },
  { key: "advising", en: "Academic advising", ar: "الإرشاد الأكاديمي", category: "services" },
  { key: "activities", en: "Student activities", ar: "الأنشطة الطلابية", category: "services" },
  { key: "tickets", en: "Complaints & requests", ar: "الشكاوى والطلبات", category: "services" },
  { key: "labs", en: "Laboratories", ar: "المعامل", category: "services" },
  { key: "equipment", en: "Equipment", ar: "الأجهزة", category: "services" },
  { key: "maintenance", en: "Maintenance", ar: "الصيانة", category: "services" },
  // Operations
  { key: "tasks", en: "Tasks", ar: "المهام", category: "operations" },
  { key: "meetings", en: "Meetings", ar: "الاجتماعات", category: "operations" },
  { key: "documents", en: "Documents", ar: "الوثائق", category: "operations" },
  { key: "notifications", en: "Notifications", ar: "الإشعارات", category: "operations" },
  { key: "reports", en: "Executive reports", ar: "التقارير التنفيذية", category: "operations" },
  // System
  { key: "users", en: "Users", ar: "المستخدمون", category: "system" },
  { key: "security", en: "Roles & permissions", ar: "الأدوار والصلاحيات", category: "system" },
  { key: "audit", en: "Audit log", ar: "سجل التدقيق", category: "system" },
  { key: "settings", en: "Platform settings", ar: "إعدادات المنصة", category: "system" },
  { key: "contact_messages", en: "Contact form messages", ar: "رسائل نموذج التواصل", category: "system" },
];

export type RoleKey =
  | "super_admin" | "dean" | "vice_dean" | "faculty_admin" | "quality_manager" | "quality_member"
  | "dept_head" | "program_coordinator" | "staff" | "teaching_assistant" | "admin_staff" | "editor" | "student";

export type RoleDef = {
  key: RoleKey;
  en: string;
  ar: string;
  descEn: string;
  descAr: string;
  rank: number;
  system?: boolean;
  /** Privileged roles can only be granted by security administrators. */
  privileged?: boolean;
};

/** Default role catalogue. Roles are data in production and can be extended. */
export const ROLES: RoleDef[] = [
  { key: "super_admin", en: "System Administrator", ar: "مدير النظام", descEn: "Full technical control of the platform", descAr: "تحكم تقني كامل بالمنصة", rank: 1, system: true, privileged: true },
  { key: "dean", en: "Dean", ar: "عميد الكلية", descEn: "Executive oversight, final approvals and publishing", descAr: "الإشراف التنفيذي والاعتمادات النهائية والنشر", rank: 2, system: true, privileged: true },
  { key: "vice_dean", en: "Vice Dean", ar: "وكيل الكلية", descEn: "Academic and student affairs, approvals", descAr: "الشؤون الأكاديمية وشؤون الطلاب والاعتمادات", rank: 3, privileged: true },
  { key: "faculty_admin", en: "Faculty Administrator", ar: "مدير شؤون الكلية", descEn: "Website, documents, meetings and administration", descAr: "الموقع والوثائق والاجتماعات والشؤون الإدارية", rank: 4, privileged: true },
  { key: "quality_manager", en: "Quality Manager", ar: "مدير وحدة ضمان الجودة", descEn: "Accreditation, evidence, strategic plan, KPIs", descAr: "الاعتماد والأدلة والخطة الاستراتيجية ومؤشرات الأداء", rank: 5, privileged: true },
  { key: "quality_member", en: "Quality Committee Member", ar: "عضو لجنة الجودة", descEn: "Prepares evidence and follows corrective actions", descAr: "إعداد الأدلة ومتابعة الإجراءات التصحيحية", rank: 6 },
  { key: "dept_head", en: "Department Head", ar: "رئيس القسم", descEn: "Department staff, programmes, evidence and students", descAr: "أعضاء القسم وبرامجه وأدلته وطلابه", rank: 7 },
  { key: "program_coordinator", en: "Program Coordinator", ar: "منسق البرنامج", descEn: "Programme content, study plans and advising", descAr: "محتوى البرنامج والخطط الدراسية والإرشاد", rank: 8 },
  { key: "staff", en: "Faculty Member", ar: "عضو هيئة التدريس", descEn: "Own profile, advising, research and evidence tasks", descAr: "الملف الشخصي والإرشاد والبحث ومهام الأدلة", rank: 9 },
  { key: "teaching_assistant", en: "Teaching Assistant", ar: "معيد / مدرس مساعد", descEn: "Own profile, assigned teaching support and tasks", descAr: "الملف الشخصي ودعم التدريس المسند والمهام", rank: 10 },
  { key: "admin_staff", en: "Staff Member", ar: "موظف إداري", descEn: "Student services, labs and website content entry", descAr: "الخدمات الطلابية والمعامل وإدخال محتوى الموقع", rank: 10 },
  { key: "editor", en: "Content Editor", ar: "محرر المحتوى", descEn: "Drafts website content for review", descAr: "إعداد مسودات محتوى الموقع للمراجعة", rank: 11 },
  { key: "student", en: "Student", ar: "طالب", descEn: "Services, requests, surveys and own records", descAr: "الخدمات والطلبات والاستبيانات والسجل الشخصي", rank: 12 },
];

/** A grant: these actions on these modules with a scope. */
export type Grant = { modules: string[] | "*"; actions: Action[]; scope?: Scope };

const MANAGE: Action[] = ["view", "create", "edit", "delete", "approve", "publish"];
const EDIT_FULL: Action[] = ["view", "create", "edit", "delete"];
const EDIT: Action[] = ["view", "create", "edit"];
const APPROVER: Action[] = ["view", "edit", "approve", "publish"];
const VIEW: Action[] = ["view"];

export const CMS_MODULES = [
  "pages", "hero_slides", "news", "events", "announcements", "research_highlights", "gallery",
  "videos", "testimonials", "student_life", "org_charts", "partnerships", "partnership_categories",
  "blog_categories", "about_sections", "about_videos", "social_links", "dean_message",
  "academic_documents", "student_activities", "units",
];
const QUALITY_MODULES = [
  "standards", "criteria", "evidence", "strategic_goals", "kpis", "committees", "improvement",
  "swot_items", "quality_reports", "internal_audits", "surveys", "survey_sections",
];
const ACADEMIC_READ = [
  "courses", "regulation_docs", "study_plans", "cohorts", "rules", "issues", "articles",
  "research_projects", "publications", "staff_members", "departments", "programs",
];
/** Management read access to forms and surveys (V3.2 corrections): seeing
 *  every template/survey, drafts and analytics. Everyone else only sees the
 *  forms and surveys whose audience includes them (eligibility rules). */
const SERVICES_READ = ["form_templates", "form_sections", "survey_sections", "surveys"];
/** Any internal user may answer a survey assigned to them and see their own answers. */
const RESPOND: Grant[] = [
  { modules: ["survey_responses"], actions: ["create"] },
  { modules: ["survey_responses"], actions: ["view"], scope: "own" },
];

export const ROLE_GRANTS: Record<string, Grant[]> = {
  super_admin: [{ modules: "*", actions: [...ACTIONS] }],

  dean: [
    { modules: [...CMS_MODULES, "site_settings", "navigation", "departments", "programs"], actions: MANAGE },
    { modules: ["staff_members"], actions: APPROVER },
    { modules: QUALITY_MODULES, actions: [...APPROVER, "export"] },
    ...RESPOND,
    { modules: ["courses", "regulation_docs", "study_plans", "cohorts", "cohort_students", "rules", "issues", "articles",
                "research_projects", "publications", "form_templates", "form_sections", "requests",
                "service_requests", "internships", "activities", "labs", "equipment", "maintenance"], actions: APPROVER },
    { modules: ["students", "advising"], actions: VIEW },
    { modules: ["tickets"], actions: ["view", "edit", "approve"] },
    { modules: ["tasks", "meetings", "documents"], actions: MANAGE },
    { modules: ["notifications"], actions: ["create"] },
    { modules: ["reports"], actions: ["view", "export"] },
    { modules: ["users", "audit", "security", "contact_messages"], actions: VIEW },
  ],

  vice_dean: [
    { modules: ["staff_members", "standards", "evidence", "strategic_goals", "kpis", "committees", "improvement",
                "surveys", "courses", "rules", "regulation_docs", "study_plans"], actions: EDIT },
    { modules: ["requests", "service_requests", "internships"], actions: APPROVER },
    { modules: ["activities", "advising"], actions: EDIT_FULL },
    { modules: ["students"], actions: ["view", "edit"] },
    { modules: ["tickets"], actions: ["view", "edit"] },
    { modules: ["tasks", "meetings"], actions: EDIT },
    { modules: ["documents"], actions: VIEW },
    { modules: ["reports"], actions: ["view", "export"] },
    { modules: [...ACADEMIC_READ, ...SERVICES_READ, "criteria", "swot_items", "quality_reports"], actions: VIEW },
    ...RESPOND,
  ],

  faculty_admin: [
    { modules: [...CMS_MODULES, "site_settings", "navigation"], actions: MANAGE },
    { modules: ["departments", "programs", "staff_members"], actions: EDIT },
    { modules: ["documents"], actions: MANAGE },
    { modules: ["tasks", "meetings", "labs", "equipment", "maintenance"], actions: EDIT_FULL },
    { modules: ["tickets"], actions: ["view", "edit"] },
    { modules: ["users"], actions: ["view", "edit"] },
    { modules: ["settings"], actions: ["view", "edit"] },
    { modules: ["contact_messages"], actions: ["view", "edit"] },
    { modules: ["notifications"], actions: ["create"] },
    { modules: ["reports"], actions: ["view", "export"] },
    { modules: ["audit"], actions: VIEW },
  ],

  quality_manager: [
    { modules: QUALITY_MODULES, actions: [...MANAGE, "export"] },
    { modules: ["form_templates", "form_sections"], actions: MANAGE },
    { modules: ["requests"], actions: APPROVER },
    { modules: ["announcements", "academic_documents"], actions: EDIT },
    { modules: ["documents"], actions: EDIT },
    { modules: ["tasks", "meetings"], actions: EDIT_FULL },
    { modules: ["reports"], actions: ["view", "export"] },
    { modules: ["staff_members", "departments", "programs"], actions: VIEW },
    ...RESPOND,
  ],

  quality_member: [
    { modules: ["evidence"], actions: ["view", "create"] },
    { modules: ["evidence"], actions: ["edit"], scope: "own" },
    { modules: ["improvement"], actions: ["view"] },
    { modules: ["improvement"], actions: ["edit"], scope: "own" },
    { modules: ["standards", "criteria", "committees", "strategic_goals", "kpis", "swot_items", "surveys"], actions: VIEW },
    { modules: ["tasks"], actions: ["view"], scope: "own" },
    { modules: ["meetings", "documents"], actions: VIEW },
    { modules: ["staff_members", "departments", "programs"], actions: VIEW },
    ...RESPOND,
  ],

  dept_head: [
    // Department page management (V3.2): own department only.
    { modules: ["departments"], actions: ["view", "edit"], scope: "department" },
    { modules: ["staff_members", "programs", "courses", "regulation_docs", "study_plans", "labs", "academic_documents",
                "news", "events", "student_activities", "publications"], actions: EDIT, scope: "department" },
    { modules: ["research_projects"], actions: MANAGE, scope: "department" },
    { modules: ["internships"], actions: APPROVER, scope: "department" },
    { modules: ["evidence"], actions: [...EDIT, "approve"], scope: "department" },
    { modules: ["kpis", "improvement"], actions: EDIT, scope: "department" },
    { modules: ["students", "advising"], actions: ["view", "edit"], scope: "department" },
    { modules: ["tasks", "meetings"], actions: EDIT_FULL, scope: "department" },
    { modules: ["tickets", "documents"], actions: EDIT, scope: "department" },
    { modules: ["form_templates"], actions: EDIT },
    // Requests submitted to the head's own department.
    { modules: ["requests"], actions: APPROVER, scope: "department" },
    { modules: ["requests"], actions: ["create"] },
    { modules: [...ACADEMIC_READ, ...SERVICES_READ, "standards", "criteria", "strategic_goals", "committees", "swot_items"], actions: VIEW },
    { modules: ["reports"], actions: VIEW },
    ...RESPOND,
  ],

  program_coordinator: [
    { modules: ["programs", "courses", "study_plans", "academic_documents"], actions: EDIT, scope: "department" },
    { modules: ["evidence"], actions: ["view", "create"], scope: "department" },
    { modules: ["evidence"], actions: ["edit"], scope: "own" },
    { modules: ["students"], actions: VIEW, scope: "department" },
    // Advisors create sessions through the advisor-specific RLS policy
    // (only for their own advisees), so no generic "create" here.
    { modules: ["advising"], actions: ["view", "edit"], scope: "own" },
    { modules: ["tasks"], actions: ["view", "create"], scope: "own" },
    { modules: [...ACADEMIC_READ, ...SERVICES_READ, "standards", "criteria", "kpis"], actions: VIEW },
    { modules: ["requests"], actions: ["create"] },
    { modules: ["requests"], actions: VIEW, scope: "own" },
    ...RESPOND,
  ],

  staff: [
    { modules: ["staff_members"], actions: ["edit"], scope: "own" },
    { modules: ["requests", "articles", "research_projects", "publications"], actions: ["create"] },
    { modules: ["research_projects", "publications"], actions: ["edit"], scope: "own" },
    { modules: ["requests"], actions: VIEW, scope: "own" },
    { modules: ["evidence"], actions: ["view", "edit"], scope: "own" },
    { modules: ["students"], actions: VIEW, scope: "own" },
    { modules: ["advising"], actions: ["view", "edit"], scope: "own" },
    { modules: ["tasks"], actions: ["view"], scope: "own" },
    { modules: ["meetings", "documents"], actions: VIEW },
    { modules: ACADEMIC_READ, actions: VIEW },
    ...RESPOND,
  ],

  teaching_assistant: [
    { modules: ["staff_members"], actions: ["edit"], scope: "own" },
    { modules: ["requests"], actions: ["create"] },
    { modules: ["requests"], actions: VIEW, scope: "own" },
    { modules: ["evidence"], actions: ["view", "edit"], scope: "own" },
    { modules: ["tasks"], actions: ["view"], scope: "own" },
    { modules: ["meetings", "documents"], actions: VIEW },
    { modules: ACADEMIC_READ, actions: VIEW },
    ...RESPOND,
  ],

  admin_staff: [
    { modules: ["news", "events", "announcements", "gallery", "videos", "testimonials", "student_activities"], actions: EDIT_FULL },
    { modules: ["service_requests"], actions: APPROVER },
    { modules: ["activities", "maintenance"], actions: EDIT_FULL },
    { modules: ["internships", "labs"], actions: EDIT },
    { modules: ["equipment", "students"], actions: VIEW },
    { modules: ["tickets"], actions: ["view", "edit"] },
    { modules: ["reports", "users"], actions: VIEW },
    { modules: ["form_templates", "form_sections", "requests"], actions: VIEW },
    { modules: ["requests"], actions: ["create"] },
    ...RESPOND,
  ],

  editor: [
    { modules: CMS_MODULES, actions: EDIT_FULL },
    { modules: ["departments", "programs", "staff_members"], actions: VIEW },
  ],

  student: [
    { modules: ["requests", "service_requests"], actions: ["create"] },
    { modules: ["requests", "service_requests"], actions: VIEW, scope: "own" },
    { modules: ["students"], actions: VIEW, scope: "own" },
    // Forms and surveys: only those whose audience includes the student
    // (eligibility rules on the server and in RLS), never the management views.
    ...RESPOND,
    { modules: ["courses", "regulation_docs", "study_plans", "rules", "departments", "programs", "staff_members"], actions: VIEW },
  ],
};

export type ExpandedGrant = { role: string; module: string; action: Action; scope: Scope };

const SCOPE_RANK: Record<Scope, number> = { all: 3, department: 2, own: 1 };

/** Expand grants to (role, module, action) rows; the widest scope wins. */
export function expandGrants(grants: Record<string, Grant[]> = ROLE_GRANTS): ExpandedGrant[] {
  const out = new Map<string, ExpandedGrant>();
  for (const [role, list] of Object.entries(grants)) {
    for (const g of list) {
      const modules = g.modules === "*" ? ["*"] : g.modules;
      for (const mod of modules) {
        for (const action of g.actions) {
          const scope = g.scope ?? "all";
          const k = `${role}|${mod}|${action}`;
          const prev = out.get(k);
          if (!prev || SCOPE_RANK[scope] > SCOPE_RANK[prev.scope]) {
            out.set(k, { role, module: mod, action, scope });
          }
        }
      }
    }
  }
  return [...out.values()].sort((a, b) =>
    a.role.localeCompare(b.role) || a.module.localeCompare(b.module) || a.action.localeCompare(b.action));
}

/** role → module → action → scope (fast lookup for the app). */
export type PermissionIndex = Record<string, Record<string, Partial<Record<Action, Scope>>>>;

export function buildIndex(rows: ExpandedGrant[]): PermissionIndex {
  const idx: PermissionIndex = {};
  for (const r of rows) {
    idx[r.role] ??= {};
    idx[r.role][r.module] ??= {};
    idx[r.role][r.module][r.action] = r.scope;
  }
  return idx;
}

export const DEFAULT_PERMISSION_INDEX: PermissionIndex = buildIndex(expandGrants());

/**
 * Scope-aware permission check usable on client and server.
 * `ctx` describes the record (department / owner) and the user.
 */
export function checkPermission(
  index: PermissionIndex,
  role: string | null | undefined,
  module: string,
  action: Action,
  ctx?: { userId?: string | null; userDepartmentId?: string | null; recordDepartmentId?: string | null; recordOwnerId?: string | null },
): boolean {
  if (!role) return false;
  const byModule = index[role];
  if (!byModule) return false;
  const scope = byModule[module]?.[action] ?? byModule["*"]?.[action];
  if (!scope) return false;
  if (scope === "all" || !ctx) return true;
  if (scope === "department") {
    return !!ctx.recordDepartmentId && ctx.recordDepartmentId === ctx.userDepartmentId;
  }
  return !!ctx.recordOwnerId && ctx.recordOwnerId === ctx.userId;
}
