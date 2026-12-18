import { L, type LText, type StatusKey } from "../i18n-core";

/* ============ Users & roles ============ */

export type RoleKey =
  | "super_admin" | "dean" | "vice_dean" | "quality_manager" | "dept_head"
  | "quality_member" | "staff" | "admin_staff" | "student" | "editor";

export const roleLabels: Record<RoleKey, LText> = {
  super_admin: L("Super Administrator", "المدير العام للنظام"),
  dean: L("Dean", "العميد"),
  vice_dean: L("Vice Dean", "وكيل الكلية"),
  quality_manager: L("Quality Manager", "مدير الجودة"),
  dept_head: L("Department Head", "رئيس قسم"),
  quality_member: L("Quality Committee Member", "عضو لجنة الجودة"),
  staff: L("Faculty Member", "عضو هيئة تدريس"),
  admin_staff: L("Administrative Staff", "موظف إداري"),
  student: L("Student", "طالب"),
  editor: L("Content Editor", "محرر محتوى"),
};

export const roleDescriptions: Record<RoleKey, LText> = {
  super_admin: L("Full system control: users, roles, settings and portals.", "تحكم كامل بالنظام: المستخدمون والأدوار والإعدادات والبوابات."),
  dean: L("Full oversight of all portals, approvals and strategic planning.", "إشراف كامل على جميع البوابات والاعتمادات والتخطيط الاستراتيجي."),
  vice_dean: L("Academic affairs, student matters and delegated approvals.", "شؤون التعليم والطلاب والاعتمادات المفوضة."),
  quality_manager: L("Standards, evidence, surveys and improvement workflows.", "المعايير والأدلة والاستبيانات ومسارات التحسين."),
  dept_head: L("Department staff, curriculum and course management.", "أعضاء القسم والمناهج وإدارة المقررات."),
  quality_member: L("Evidence upkeep, committee tasks and improvement follow-up.", "متابعة الأدلة ومهام اللجان وتتبع التحسين."),
  staff: L("Teaching, research and personal academic profile.", "التدريس والبحث والملف الأكاديمي الشخصي."),
  admin_staff: L("Requests processing, documents and front-line services.", "معالجة الطلبات والمستندات والخدمات المباشرة."),
  student: L("LMS, SIS, surveys and student services.", "التعلم والسجلات والاستبيانات وخدمات الطلاب."),
  editor: L("College portal news, media and content publishing.", "أخبار البوابة والوسائط ونشر المحتوى."),
};

export type User = {
  id: string;
  name: LText;
  email: string;
  role: RoleKey;
  unit: LText;
  status: StatusKey;
  lastLogin: string;
};

export const users: User[] = [
  { id: "u-01", name: L("Prof. Dr. Mahmoud Kamel El-Sherif", "أ.د. محمود كامل الشريف"), email: "dean.fcit@demo.invalid", role: "dean", unit: L("Dean's Office", "مكتب العميد"), status: "active", lastLogin: "2026-11-22" },
  { id: "u-02", name: L("Prof. Dr. Sarah Ibrahim Abdel-Rahman", "أ.د. سارة إبراهيم عبد الرحمن"), email: "sarah.ibrahim@demo.invalid", role: "vice_dean", unit: L("Academic Affairs", "شؤون التعليم"), status: "active", lastLogin: "2026-11-22" },
  { id: "u-03", name: L("Dr. Khaled Omar Saleh", "د. خالد عمر صالح"), email: "khaled.omar@demo.invalid", role: "quality_manager", unit: L("Quality Center", "مركز الجودة"), status: "active", lastLogin: "2026-11-22" },
  { id: "u-04", name: L("Assoc. Prof. Dr. Mona Adly Zaki", "أ.د. منى عدلي زكي"), email: "mona.zaki@demo.invalid", role: "dept_head", unit: L("Information Systems", "نظم المعلومات"), status: "active", lastLogin: "2026-11-21" },
  { id: "u-05", name: L("Prof. Dr. Ahmed El-Sayed Hassan", "أ.د. أحمد السيد حسن"), email: "ahmed.hassan@demo.invalid", role: "staff", unit: L("Computer Science", "علوم الحاسب"), status: "active", lastLogin: "2026-11-21" },
  { id: "u-06", name: L("Dr. Laila Mahmoud Saeed", "د. ليلى محمود سعيد"), email: "laila.saeed@demo.invalid", role: "staff", unit: L("Computer Science", "علوم الحاسب"), status: "active", lastLogin: "2026-11-20" },
  { id: "u-07", name: L("Hesham Ramzy", "هشام رمزي"), email: "hesham.ramzy@demo.invalid", role: "admin_staff", unit: L("Student Affairs", "شؤون الطلاب"), status: "active", lastLogin: "2026-11-22" },
  { id: "u-08", name: L("Eng. Salma Nabil", "م. سلمى نبيل"), email: "salma.nabil@demo.invalid", role: "admin_staff", unit: L("Labs Administration", "إدارة المعامل"), status: "active", lastLogin: "2026-11-22" },
  { id: "u-09", name: L("Omar Khaled Mostafa", "عمر خالد مصطفى"), email: "omar.mostafa@demo.invalid", role: "student", unit: L("Computer Science", "علوم الحاسب"), status: "active", lastLogin: "2026-11-21" },
  { id: "u-10", name: L("Ahmed Tarek Selim", "أحمد طارق سليم"), email: "ahmed.selim@demo.invalid", role: "super_admin", unit: L("IT Directorate", "مديرية تقنية المعلومات"), status: "active", lastLogin: "2026-11-22" },
  { id: "u-11", name: L("Mariam Adel Fouad", "مريم عادل فؤاد"), email: "mariam.adel@demo.invalid", role: "student", unit: L("Information Systems", "نظم المعلومات"), status: "inactive", lastLogin: "2026-10-30" },
];

/* ============ Permission matrix ============ */

export type PermLevel = "full" | "edit" | "view" | "approve" | "none";

export const permLevelMeta: Record<PermLevel, { label: LText; cls: string }> = {
  full: { label: L("Full", "كامل"), cls: "bg-primary text-white" },
  edit: { label: L("Edit", "تعديل"), cls: "bg-secondary text-white" },
  approve: { label: L("Approve", "اعتماد"), cls: "bg-gold text-primary" },
  view: { label: L("View", "عرض"), cls: "bg-accent text-primary" },
  none: { label: L("—", "—"), cls: "bg-muted text-muted-foreground" },
};

export const permModules: LText[] = [
  L("College content", "محتوى الكلية"),
  L("Staff data", "بيانات التدريس"),
  L("Quality & standards", "الجودة والمعايير"),
  L("Forms & requests", "النماذج والطلبات"),
  L("Surveys", "الاستبيانات"),
  L("Journal", "المجلة"),
  L("LMS / SIS", "التعلم والسجلات"),
  L("Research", "البحوث"),
  L("Student services", "الخدمات الطلابية"),
  L("Labs & facilities", "المعامل"),
  L("Executive reports", "التقارير التنفيذية"),
  L("Administration", "الإدارة"),
];

export const permissionMatrix: Record<RoleKey, PermLevel[]> = {
  super_admin: ["full", "full", "full", "full", "full", "full", "full", "full", "full", "full", "full", "full"],
  dean: ["full", "full", "full", "approve", "full", "full", "full", "full", "full", "full", "full", "full"],
  vice_dean: ["full", "edit", "edit", "approve", "edit", "view", "edit", "edit", "full", "edit", "view", "view"],
  quality_manager: ["edit", "view", "full", "approve", "full", "view", "view", "view", "view", "view", "edit", "view"],
  dept_head: ["edit", "edit", "edit", "approve", "view", "view", "edit", "edit", "edit", "edit", "view", "none"],
  quality_member: ["view", "view", "edit", "view", "view", "none", "view", "view", "view", "view", "none", "none"],
  staff: ["view", "edit", "view", "edit", "view", "edit", "edit", "edit", "view", "view", "none", "none"],
  admin_staff: ["edit", "view", "view", "edit", "view", "none", "edit", "view", "edit", "edit", "view", "none"],
  student: ["view", "none", "none", "edit", "edit", "view", "edit", "none", "edit", "view", "none", "none"],
  editor: ["full", "view", "view", "view", "none", "none", "view", "none", "view", "view", "none", "view"],
};

/* ============ Portal management ============ */

export const portalRegistry: { id: string; label: LText; slug: string; visits: number; status: StatusKey }[] = [
  { id: "dashboard", label: L("Executive Dashboard", "لوحة القيادة"), slug: "/dashboard", visits: 8421, status: "active" },
  { id: "college", label: L("College Portal", "بوابة الكلية"), slug: "/college", visits: 15230, status: "active" },
  { id: "staff", label: L("Staff Portal", "بوابة التدريس"), slug: "/staff", visits: 6104, status: "active" },
  { id: "quality", label: L("Quality Assurance", "ضمان الجودة"), slug: "/quality", visits: 5392, status: "active" },
  { id: "forms", label: L("Forms & Requests", "النماذج والطلبات"), slug: "/forms", visits: 9877, status: "active" },
  { id: "surveys", label: L("Surveys", "الاستبيانات"), slug: "/surveys", visits: 4210, status: "active" },
  { id: "regulations", label: L("Academic Regulations", "اللوائح"), slug: "/regulations", visits: 7712, status: "active" },
  { id: "journal", label: L("Scientific Journal", "المجلة العلمية"), slug: "/journal", visits: 3890, status: "active" },
  { id: "lms", label: L("LMS (external system)", "نظام التعلم (نظام خارجي)"), slug: "https://lms.iu.edu.eg", visits: 24311, status: "active" },
  { id: "sis", label: L("SIS (external system)", "نظام السجلات (نظام خارجي)"), slug: "https://sis.iu.edu.eg", visits: 19508, status: "active" },
  { id: "research", label: L("Research & Innovation", "البحث والابتكار"), slug: "/research", visits: 3502, status: "active" },
  { id: "students", label: L("Student Services", "الخدمات الطلابية"), slug: "/students", visits: 8114, status: "active" },
  { id: "labs", label: L("Labs & Facilities", "المعامل"), slug: "/labs", visits: 2209, status: "maintenance" },
];

/* ============ Content management ============ */

export const contentItems: { id: string; page: LText; type: LText; updated: string; by: LText; status: StatusKey }[] = [
  { id: "cm-1", page: L("College Portal — Dean's Message", "بوابة الكلية — كلمة العميد"), type: L("Rich text", "نص منسق"), updated: "2026-11-20", by: L("Dean's Office", "مكتب العميد"), status: "approved" },
  { id: "cm-2", page: L("Announcements — accreditation visit", "الإعلانات — زيارة الاعتماد"), type: L("Announcement", "إعلان"), updated: "2026-11-18", by: L("Quality Office", "مكتب الجودة"), status: "approved" },
  { id: "cm-3", page: L("Programs — BSc Data Science description", "البرامج — وصف بكالوريوس علم البيانات"), type: L("Page section", "قسم صفحة"), updated: "2026-11-16", by: L("DS Department", "قسم علم البيانات"), status: "under_review" },
  { id: "cm-4", page: L("Journal — author guidelines v4", "المجلة — دليل الباحثين v4"), type: L("Document", "مستند"), updated: "2026-11-12", by: L("Managing Editor", "المحرر الإداري"), status: "approved" },
  { id: "cm-5", page: L("Events — AI Lab inauguration", "الفعاليات — افتتاح معمل الذكاء الاصطناعي"), type: L("Event", "فعالية"), updated: "2026-11-08", by: L("AI Department", "قسم الذكاء الاصطناعي"), status: "under_review" },
];

/* ============ Notifications composer & history ============ */

export const sentNotifications: { id: string; title: LText; audience: LText; sent: string; delivered: number; opened: number }[] = [
  { id: "n-1", title: L("Midterm timetable published", "نشر جدول الامتحانات"), audience: L("All students", "جميع الطلاب"), sent: "2026-11-15", delivered: 1690, opened: 1421 },
  { id: "n-2", title: L("Course evaluation closes in 3 days", "تقييم المقررات يُغلق خلال 3 أيام"), audience: L("All students", "جميع الطلاب"), sent: "2026-11-19", delivered: 1690, opened: 987 },
  { id: "n-3", title: L("Evidence deadline — Standard 5 owners", "موعد أدلة — مسؤولو المعيار 5"), audience: L("Committee members", "أعضاء اللجان"), sent: "2026-11-18", delivered: 14, opened: 11 },
  { id: "n-4", title: L("IUJCIT Vol. 8 call for papers", "دعوة لتقديم أبحاث المجلد 8"), audience: L("Researchers", "الباحثون"), sent: "2026-11-10", delivered: 92, opened: 71 },
];

/* ============ Workflow configuration ============ */

export const workflowConfigs: { id: string; name: LText; steps: LText[]; slaDays: number; active: boolean }[] = [
  {
    id: "wf-1",
    name: L("Official document requests", "طلبات المستندات الرسمية"),
    steps: [L("Auto-verify records", "تحقق تلقائي"), L("Student Affairs review", "مراجعة شؤون الطلاب"), L("Issue & deliver", "إصدار وتسليم")],
    slaDays: 2,
    active: true,
  },
  {
    id: "wf-2",
    name: L("Conference travel funding", "تمويل سفر المؤتمرات"),
    steps: [L("Department endorsement", "موافقة القسم"), L("Financial review", "مراجعة مالية"), L("Dean approval", "اعتماد العميد")],
    slaDays: 7,
    active: true,
  },
  {
    id: "wf-3",
    name: L("Research project registration", "تسجيل المشاريع البحثية"),
    steps: [L("Research office screening", "فرز مكتب البحوث"), L("Ethics review", "مراجعة أخلاقيات"), L("Budget approval", "اعتماد الموازنة")],
    slaDays: 9,
    active: true,
  },
  {
    id: "wf-4",
    name: L("Grade appeals", "تظلمات الدرجات"),
    steps: [L("Instructor response", "رد المحاضر"), L("Department review", "مراجعة القسم"), L("Appeals committee", "لجنة التظلمات")],
    slaDays: 7,
    active: false,
  },
];

/* ============ Audit logs ============ */

export const auditLogs: { id: string; time: string; user: string; action: LText; module: string; ip: string; severity: "info" | "warning" | "critical" }[] = [
  { id: "al-01", time: "2026-11-22 09:41", user: "khaled.omar@demo.invalid", action: L("Uploaded evidence EV-05 revision v1.3", "رفع مراجعة الدليل EV-05 v1.3"), module: "quality/evidence", ip: "10.4.22.18", severity: "info" },
  { id: "al-02", time: "2026-11-22 09:12", user: "dean.fcit@demo.invalid", action: L("Approved REQ-2026-0141", "اعتماد الطلب REQ-2026-0141"), module: "forms/requests", ip: "10.4.22.7", severity: "info" },
  { id: "al-03", time: "2026-11-22 08:55", user: "ahmed.selim@demo.invalid", action: L("Changed role of user u-07", "تغيير دور المستخدم u-07"), module: "admin/users", ip: "10.4.30.2", severity: "warning" },
  { id: "al-04", time: "2026-11-21 17:22", user: "mona.zaki@demo.invalid", action: L("Updated staff profile (stf-03)", "تحديث ملف عضو هيئة التدريس (stf-03)"), module: "staff/profile", ip: "10.4.22.44", severity: "info" },
  { id: "al-05", time: "2026-11-21 15:03", user: "system", action: L("Nightly backup completed (128 GB)", "اكتمال النسخ الاحتياطي الليلي (128 جيجابايت)"), module: "system", ip: "127.0.0.1", severity: "info" },
  { id: "al-06", time: "2026-11-21 14:48", user: "unknown", action: L("Failed login attempts (5) — account locked", "محاولات دخول فاشلة (5) — قُفل الحساب"), module: "auth", ip: "197.35.8.104", severity: "critical" },
  { id: "al-07", time: "2026-11-21 11:30", user: "hesham.ramzy@demo.invalid", action: L("Generated 12 enrollment letters", "إصدار 12 خطاب قيد"), module: "forms/library", ip: "10.4.22.31", severity: "info" },
  { id: "al-08", time: "2026-11-20 16:15", user: "salma.nabil@demo.invalid", action: L("Closed maintenance MTN-050", "إغلاق تذكرة الصيانة MTN-050"), module: "labs/maintenance", ip: "10.4.22.52", severity: "info" },
];

/* ============ System settings ============ */

export const systemSettings = {
  general: {
    institutionEn: "Innovation University",
    institutionAr: "جامعة الإبتكار",
    facultyEn: "Faculty of Computers and Information Technology",
    facultyAr: "كلية الحاسبات وتقنية المعلومات",
    academicYear: "2026/2027",
    semester: L("Fall", "خريف"),
    defaultLang: L("English", "الإنجليزية"),
    timezone: "Africa/Cairo (GMT+2)",
  },
  academic: {
    minPassGpa: "2.00",
    maxLoad: "20 credits",
    probationThreshold: "2.00",
    deanListGpa: "3.70",
  },
  platform: {
    maintenanceMode: false,
    sessionsTimeout: "30 minutes",
    passwordPolicy: L("12+ chars, mixed case, symbol", "12+ حرفاً بحالات مختلطة ورمز"),
    twoFactor: true,
    auditRetention: L("7 years", "7 سنوات"),
  },
};
