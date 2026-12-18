/* ============================================================================
 * i18n core — framework-agnostic helpers usable in Server and Client
 * Components. React hooks live in ./i18n.ts (client).
 * ==========================================================================*/

export type Lang = "en" | "ar";

export type LText = { en: string; ar: string };

export const L = (en: string, ar: string): LText => ({ en, ar });

/**
 * Safe localization helper — NEVER render a bilingual object directly.
 * Accepts `string | LText | null | undefined | number` and always returns a string.
 * If the value is an object, resolves lang → en → ar → "".
 */
export function loc(value: unknown, lang: Lang): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (typeof value === "object") {
    const v = value as Record<string, unknown>;
    const lv = v[lang] ?? v.en ?? v.ar;
    if (typeof lv === "string") return lv;
    if (typeof lv === "number") return String(lv);
    return "";
  }
  return String(value);
}

/* ---------- Dates & numbers ----------
 * Intl-based, locale-aware formatting. Arabic uses Latin digits ("nu-latn"),
 * the common convention on Egyptian university websites and the most legible
 * choice when Arabic text mixes with technical codes and course numbers. */

const LOCALES: Record<Lang, string> = { en: "en-GB", ar: "ar-EG-u-nu-latn" };

function toDate(value: string | Date): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (!value) return null;
  // Plain dates are interpreted in UTC to avoid off-by-one-day shifts.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`) : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function fmtDate(value: string | Date, lang: Lang, style: "short" | "long" = "short"): string {
  const d = toDate(value);
  if (!d) return typeof value === "string" ? value : "";
  return new Intl.DateTimeFormat(LOCALES[lang], {
    day: "numeric", month: style === "long" ? "long" : "short", year: "numeric", timeZone: "Africa/Cairo",
  }).format(d);
}

export function fmtDateTime(value: string | Date, lang: Lang): string {
  const d = toDate(value);
  if (!d) return typeof value === "string" ? value : "";
  return new Intl.DateTimeFormat(LOCALES[lang], {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Cairo",
  }).format(d);
}

export function fmtNum(n: number, lang: Lang = "en"): string {
  return new Intl.NumberFormat(LOCALES[lang]).format(n);
}

export function fmtPercent(n: number, lang: Lang = "en"): string {
  return new Intl.NumberFormat(LOCALES[lang], { style: "percent", maximumFractionDigits: 0 }).format(n / 100);
}

export function fmtM(n: number, lang: Lang): string {
  const v = (n / 1_000_000).toFixed(1);
  return lang === "ar" ? `${v} مليون ج.م` : `${v}M EGP`;
}

/* ---------- Status system ---------- */

export type StatusKey =
  | "approved" | "pending" | "under_review" | "rejected" | "in_progress"
  | "completed" | "overdue" | "draft" | "active" | "inactive" | "submitted"
  | "closed" | "operational" | "maintenance" | "open" | "resolved"
  | "under_maintenance" | "scheduled" | "archived" | "review" | "graded"
  | "published" | "pending_submission" | "revision_required";

export const statusMeta: Record<StatusKey, { label: LText; tone: "success" | "warning" | "danger" | "info" | "neutral" }> = {
  approved: { label: L("Approved", "معتمد"), tone: "success" },
  pending: { label: L("Pending", "قيد الانتظار"), tone: "warning" },
  under_review: { label: L("Under Review", "قيد المراجعة"), tone: "warning" },
  rejected: { label: L("Rejected", "مرفوض"), tone: "danger" },
  in_progress: { label: L("In Progress", "جارٍ التنفيذ"), tone: "info" },
  completed: { label: L("Completed", "مكتمل"), tone: "success" },
  overdue: { label: L("Overdue", "متأخر"), tone: "danger" },
  draft: { label: L("Draft", "مسودة"), tone: "neutral" },
  active: { label: L("Active", "نشط"), tone: "success" },
  inactive: { label: L("Inactive", "غير نشط"), tone: "neutral" },
  submitted: { label: L("Submitted", "مُقدَّم"), tone: "info" },
  closed: { label: L("Closed", "مُغلق"), tone: "neutral" },
  operational: { label: L("Operational", "يعمل"), tone: "success" },
  maintenance: { label: L("Maintenance", "صيانة"), tone: "warning" },
  under_maintenance: { label: L("Under Maintenance", "تحت الصيانة"), tone: "warning" },
  open: { label: L("Open", "مفتوح"), tone: "info" },
  resolved: { label: L("Resolved", "تم الحل"), tone: "success" },
  scheduled: { label: L("Scheduled", "مجدول"), tone: "info" },
  archived: { label: L("Archived", "مؤرشف"), tone: "neutral" },
  graded: { label: L("Graded", "مُقيَّم"), tone: "success" },
  review: { label: L("In Review", "قيد التقييم"), tone: "warning" },
  published: { label: L("Published", "منشور"), tone: "success" },
  pending_submission: { label: L("Pending submission", "بانتظار التقديم"), tone: "neutral" },
  revision_required: { label: L("Revision required", "يتطلب تعديلاً"), tone: "danger" },
};

/* ---------- Common bilingual labels ---------- */

export const common = {
  search: L("Search", "بحث"),
  searchEllipsis: L("Search…", "بحث…"),
  all: L("All", "الكل"),
  allDepartments: L("All departments", "كل الأقسام"),
  allCategories: L("All categories", "كل الفئات"),
  allStatuses: L("All statuses", "كل الحالات"),
  status: L("Status", "الحالة"),
  actions: L("Actions", "إجراءات"),
  view: L("View", "عرض"),
  viewAll: L("View all", "عرض الكل"),
  open: L("Open", "فتح"),
  download: L("Download", "تنزيل"),
  upload: L("Upload", "رفع"),
  submit: L("Submit", "إرسال"),
  cancel: L("Cancel", "إلغاء"),
  save: L("Save", "حفظ"),
  close: L("Close", "إغلاق"),
  details: L("Details", "التفاصيل"),
  name: L("Name", "الاسم"),
  code: L("Code", "الرمز"),
  department: L("Department", "القسم"),
  rank: L("Academic Rank", "الدرجة الأكاديمية"),
  specialization: L("Specialization", "التخصص"),
  email: L("Email", "البريد الإلكتروني"),
  phone: L("Phone", "الهاتف"),
  date: L("Date", "التاريخ"),
  deadline: L("Deadline", "الموعد النهائي"),
  progress: L("Progress", "التقدم"),
  completion: L("Completion", "نسبة الإنجاز"),
  total: L("Total", "الإجمالي"),
  overview: L("Overview", "نظرة عامة"),
  responsible: L("Responsible", "المسؤول"),
  version: L("Version", "الإصدار"),
  lastUpdate: L("Last update", "آخر تحديث"),
  type: L("Type", "النوع"),
  category: L("Category", "الفئة"),
  title: L("Title", "العنوان"),
  description: L("Description", "الوصف"),
  owner: L("Owner", "المسؤول"),
  priority: L("Priority", "الأولوية"),
  semester: L("Semester", "الفصل الدراسي"),
  credits: L("Credits", "ساعات معتمدة"),
  level: L("Level", "المستوى"),
  results: L("results", "نتيجة"),
  noResults: L("No matching results", "لا توجد نتائج مطابقة"),
  demoData: L(
    "Demonstration data — no external system is connected.",
    "بيانات تجريبية — لا يوجد اتصال بأنظمة خارجية."
  ),
  required: L("Required", "مطلوب"),
  optional: L("Optional", "اختياري"),
  yes: L("Yes", "نعم"),
  no: L("No", "لا"),
  language: L("Language", "اللغة"),
  arabic: L("العربية", "العربية"),
  english: L("English", "English"),
  more: L("More", "المزيد"),
  export: L("Export report", "تصدير التقرير"),
  print: L("Print", "طباعة"),
  notes: L("Notes", "ملاحظات"),
  filter: L("Filter", "تصفية"),
  clear: L("Clear", "مسح"),
  facultyName: L(
    "Faculty of Computers and Information Technology",
    "كلية الحاسبات وتقنية المعلومات"
  ),
  universityName: L("Innovation University", "جامعة الإبتكار"),
  academicYear: L("Academic Year 2026/2027", "العام الجامعي 2026/2027"),
  fallSemester: L("Fall 2026", "خريف 2026"),
};
