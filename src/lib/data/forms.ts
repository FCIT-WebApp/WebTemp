import { L, type LText, type StatusKey } from "../i18n-core";

/* ============ Categories & Templates ============ */

export type FormCategory = {
  id: string;
  label: LText;
  description: LText;
};

export const formCategories: FormCategory[] = [
  { id: "academic", label: L("Academic", "أكاديمية"), description: L("Registration, equivalency, graduation", "تسجيل ومعادلة وتخرج") },
  { id: "staff", label: L("Staff", "أعضاء هيئة التدريس"), description: L("Leave, travel, development", "إجازات وسفر وتطوير") },
  { id: "quality", label: L("Quality", "الجودة"), description: L("Improvement and audit requests", "طلبات التحسين والتدقيق") },
  { id: "research", label: L("Research", "البحث العلمي"), description: L("Projects, funding, ethics", "مشاريع وتمويل وأخلاقيات") },
  { id: "admin", label: L("Administrative", "إدارية"), description: L("Letters, HR, finance", "خطاب وموارد بشرية ومالية") },
  { id: "lab", label: L("Laboratory", "المعامل"), description: L("Access, equipment, maintenance", "دخول وتجهيزات وصيانة") },
  { id: "exam", label: L("Examination", "الامتحانات"), description: L("Rescheduling, re-grading, appeals", "إعادة جدولة ومراجعة درجات وتظلمات") },
];

export type FormField = {
  id: string;
  label: LText;
  type: "text" | "textarea" | "select" | "date" | "number" | "file";
  required: boolean;
  options?: LText[];
  placeholder?: LText | string;
};

export type FormTemplate = {
  id: string;
  code: string;
  title: LText;
  category: string;
  description: LText;
  fields: FormField[];
  versions: number;
  submissions: number;
  avgDays: number;
};

export const formTemplates: FormTemplate[] = [
  {
    id: "ft-01",
    code: "F-AC-03",
    title: L("Course Equivalency Request", "طلب معادلة مقررات"),
    category: "academic",
    description: L("Request transfer of credits for courses completed at another institution.", "طلب تحويل ساعات لمقررات درست بمؤسسة أخرى."),
    versions: 4,
    submissions: 128,
    avgDays: 5,
    fields: [
      { id: "f1", label: L("Student ID", "الرقم الجامعي"), type: "text", required: true, placeholder: "2023xxxxx" },
      { id: "f2", label: L("Previous institution", "المؤسسة السابقة"), type: "text", required: true },
      { id: "f3", label: L("Course to equate", "المقرر المطلوب معادلته"), type: "select", required: true, options: [L("CS 101 — Intro to Computing", "CS 101 — مدخل الحوسبة"), L("IS 201 — Systems Analysis", "IS 201 — تحليل النظم"), L("MATH 201 — Discrete Math", "MATH 201 — رياضيات متقطعة")] },
      { id: "f4", label: L("Transcript attachment", "إرفاق كشف الدرجات"), type: "file", required: true },
      { id: "f5", label: L("Additional notes", "ملاحظات إضافية"), type: "textarea", required: false },
    ],
  },
  {
    id: "ft-02",
    code: "F-ST-02",
    title: L("Conference Travel Funding", "تمويل سفر مؤتمر"),
    category: "staff",
    description: L("Request travel and registration support for a scientific conference.", "طلب دعم سفر وتسجيل لحضور مؤتمر علمي."),
    versions: 3,
    submissions: 46,
    avgDays: 7,
    fields: [
      { id: "f1", label: L("Staff member", "عضو هيئة التدريس"), type: "text", required: true },
      { id: "f2", label: L("Conference name", "اسم المؤتمر"), type: "text", required: true },
      { id: "f3", label: L("Presentation type", "نوع المشاركة"), type: "select", required: true, options: [L("Full paper", "ورقة كاملة"), L("Poster", "ملصق"), L("Attendee", "حضور")] },
      { id: "f4", label: L("Travel date", "تاريخ السفر"), type: "date", required: true },
      { id: "f5", label: L("Estimated cost (EGP)", "التكلفة التقديرية (ج.م)"), type: "number", required: true },
      { id: "f6", label: L("Acceptance letter", "خطاب القبول"), type: "file", required: true },
    ],
  },
  {
    id: "ft-03",
    code: "F-QA-01",
    title: L("Corrective Action Proposal", "مقترح إجراء تصحيحي"),
    category: "quality",
    description: L("Propose a corrective action responding to an audit or survey finding.", "اقتراح إجراء تصحيحي استجابة لنتيجة تدقيق أو استبيان."),
    versions: 2,
    submissions: 22,
    avgDays: 6,
    fields: [
      { id: "f1", label: L("Related standard", "المعيار المرتبط"), type: "select", required: true, options: [L("STD-2 Teaching & Learning", "STD-2 التعليم والتعلم"), L("STD-3 Students", "STD-3 الطلاب"), L("STD-5 Community", "STD-5 المجتمع"), L("STD-7 Quality Assurance", "STD-7 ضمان الجودة")] },
      { id: "f2", label: L("Finding / gap", "الملاحظة أو الفجوة"), type: "textarea", required: true },
      { id: "f3", label: L("Proposed action", "الإجراء المقترح"), type: "textarea", required: true },
      { id: "f4", label: L("Target date", "التاريخ المستهدف"), type: "date", required: true },
    ],
  },
  {
    id: "ft-04",
    code: "F-RS-02",
    title: L("Research Project Registration", "تسجيل مشروع بحثي"),
    category: "research",
    description: L("Register a new research project for ethics and budget approval.", "تسجيل مشروع بحثي جديد لاعتماد الأخلاقيات والموازنة."),
    versions: 5,
    submissions: 31,
    avgDays: 9,
    fields: [
      { id: "f1", label: L("Project title", "عنوان المشروع"), type: "text", required: true },
      { id: "f2", label: L("Principal investigator", "الباحث الرئيسي"), type: "text", required: true },
      { id: "f3", label: L("Funding source", "مصدر التمويل"), type: "select", required: true, options: [L("IU Research Fund", "صندوق أبحاث الجامعة"), L("National Science Fund", "صندوق العلوم القومي"), L("Industry partner", "شريك صناعي"), L("Unfunded", "غير ممول")] },
      { id: "f4", label: L("Requested budget (EGP)", "الموازنة المطلوبة (ج.م)"), type: "number", required: true },
      { id: "f5", label: L("Research proposal", "مقترح البحث"), type: "file", required: true },
    ],
  },
  {
    id: "ft-05",
    code: "F-AD-04",
    title: L("Official Document Request", "طلب مستند رسمي"),
    category: "admin",
    description: L("Request official letters: enrollment, employment, salary, to-whom-it-may-concern.", "طلب خطابات رسمية: قيد، تعيين، راتب، معتمد."),
    versions: 3,
    submissions: 214,
    avgDays: 2,
    fields: [
      { id: "f1", label: L("Requester", "مقدم الطلب"), type: "text", required: true },
      { id: "f2", label: L("Document type", "نوع المستند"), type: "select", required: true, options: [L("Enrollment letter", "خطاب قيد"), L("Employment letter", "خطاب تعيين"), L("Salary certificate", "شهادة راتب"), L("To whom it may concern", "معتمد")] },
      { id: "f3", label: L("Language", "اللغة"), type: "select", required: true, options: [L("Arabic", "العربية"), L("English", "الإنجليزية")] },
      { id: "f4", label: L("Delivery method", "طريقة التسليم"), type: "select", required: false, options: [L("Email (PDF signed)", "بريد إلكتروني (PDF موقّع)"), L("Paper copy", "نسخة ورقية")] },
    ],
  },
  {
    id: "ft-06",
    code: "F-LB-01",
    title: L("Lab Maintenance Request", "طلب صيانة معمل"),
    category: "lab",
    description: L("Report equipment failure or lab issues needing technical support.", "الإبلاغ عن عطل تجهيزات أو مشكلات معمل تحتاج دعماً فنياً."),
    versions: 2,
    submissions: 89,
    avgDays: 3,
    fields: [
      { id: "f1", label: L("Laboratory", "المعمل"), type: "select", required: true, options: [L("AI Research Lab", "معمل الذكاء الاصطناعي"), L("Cybersecurity Lab", "معمل الأمن السيبراني"), L("Networking Lab", "معمل الشبكات"), L("General Labs", "المعامل العامة")] },
      { id: "f2", label: L("Issue description", "وصف المشكلة"), type: "textarea", required: true },
      { id: "f3", label: L("Severity", "درجة الخطورة"), type: "select", required: true, options: [L("Critical — lab stopped", "حرجة — المعمل متوقف"), L("Major — partial impact", "كبيرة — تأثير جزئي"), L("Minor", "بسيطة")] },
      { id: "f4", label: L("Photo (optional)", "صورة (اختياري)"), type: "file", required: false },
    ],
  },
  {
    id: "ft-07",
    code: "F-EX-02",
    title: L("Exam Rescheduling Request", "طلب إعادة جدولة امتحان"),
    category: "exam",
    description: L("Request a make-up exam for a missed midterm or final.", "طلب امتحان بديل لامتحان فائت."),
    versions: 3,
    submissions: 67,
    avgDays: 4,
    fields: [
      { id: "f1", label: L("Student ID", "الرقم الجامعي"), type: "text", required: true },
      { id: "f2", label: L("Course", "المقرر"), type: "text", required: true, placeholder: "CS 310" },
      { id: "f3", label: L("Original exam date", "تاريخ الامتحان الأصلي"), type: "date", required: true },
      { id: "f4", label: L("Reason", "السبب"), type: "select", required: true, options: [L("Medical", "طبي"), L("Official duty", "مهمة رسمية"), L("Family emergency", "طارئ عائلي")] },
      { id: "f5", label: L("Supporting document", "المستند المؤيد"), type: "file", required: true },
    ],
  },
];

/* ============ Requests & workflow ============ */

export const workflowSteps: LText[] = [
  L("Submitted", "مُقدَّم"),
  L("Department Review", "مراجعة القسم"),
  L("Administration Review", "المراجعة الإدارية"),
  L("Dean Approval", "اعتماد العميد"),
  L("Completed", "مكتمل"),
];

export type RequestHistoryEntry = {
  step: number;
  actor: LText;
  at: string | null;
  note: LText;
};

export type RequestItem = {
  id: string;
  templateId: string;
  title: LText;
  requester: LText;
  department: LText;
  submittedAt: string;
  step: number; // 0..4, -1 rejected
  status: StatusKey;
  history: RequestHistoryEntry[];
  ref?: string;
};

export const seedRequests: RequestItem[] = [
  {
    id: "REQ-2026-0142",
    templateId: "ft-02",
    title: L("Conference Travel Funding — ICE-AI 2027", "تمويل سفر مؤتمر ICE-AI 2027"),
    requester: L("Dr. Karim Ashraf", "د. كريم أشرف"),
    department: L("Artificial Intelligence", "الذكاء الاصطناعي"),
    submittedAt: "2026-11-19",
    step: 3,
    status: "under_review",
    history: [
      { step: 0, actor: L("Dr. Karim Ashraf", "د. كريم أشرف"), at: "2026-11-19", note: L("Submitted with acceptance letter", "قُدّم مع خطاب القبول") },
      { step: 1, actor: L("Assoc. Prof. Youssef Tawfik", "أ.د. يوسف توفيق"), at: "2026-11-20", note: L("Endorsed by department", "موافقة القسم") },
      { step: 2, actor: L("Financial Affairs", "الشؤون المالية"), at: "2026-11-21", note: L("Budget available within envelope", "الموازنة متاحة ضمن الاعتماد") },
      { step: 3, actor: L("Dean's Office", "مكتب العميد"), at: null, note: L("Awaiting decision", "بانتظار القرار") },
    ],
  },
  {
    id: "REQ-2026-0139",
    templateId: "ft-05",
    title: L("Official Document — Enrollment letter (Arabic)", "مستند رسمي — خطاب قيد (عربي)"),
    requester: L("Omar Khaled Mostafa", "عمر خالد مصطفى"),
    department: L("Computer Science", "علوم الحاسب"),
    submittedAt: "2026-11-17",
    step: 4,
    status: "approved",
    history: [
      { step: 0, actor: L("Omar Khaled", "عمر خالد"), at: "2026-11-17", note: L("Submitted via portal", "قُدّم عبر البوابة") },
      { step: 1, actor: L("Student Affairs", "شؤون الطلاب"), at: "2026-11-17", note: L("Records verified", "تم التحقق من السجلات") },
      { step: 2, actor: L("Student Affairs", "شؤون الطلاب"), at: "2026-11-18", note: L("Letter generated", "تم إصدار الخطاب") },
      { step: 3, actor: L("Dean's Office", "مكتب العميد"), at: "2026-11-18", note: L("Auto-approved — standard SLA", "اعتماد تلقائي — اتفاقية خدمة قياسية") },
      { step: 4, actor: L("System", "النظام"), at: "2026-11-18", note: L("Delivered by email (PDF signed)", "سُلّم بالبريد (PDF موقّع)") },
    ],
  },
  {
    id: "REQ-2026-0137",
    templateId: "ft-01",
    title: L("Course Equivalency — 3 courses (transfer)", "معادلة مقررات — 3 مقررات (تحويل)"),
    requester: L("Mariam Adel Fouad", "مريم عادل فؤاد"),
    department: L("Information Systems", "نظم المعلومات"),
    submittedAt: "2026-11-14",
    step: 2,
    status: "under_review",
    history: [
      { step: 0, actor: L("Mariam Adel", "مريم عادل"), at: "2026-11-14", note: L("Submitted with transcript", "قُدّم مع كشف الدرجات") },
      { step: 1, actor: L("Assoc. Prof. Mona Zaki", "أ.د. منى زكي"), at: "2026-11-17", note: L("Content mapped to IS curriculum", "مطابقة المحتوى مع مناهج النظم") },
      { step: 2, actor: L("Registration Unit", "وحدة التسجيل"), at: null, note: L("Credit transfer calculation", "حساب تحويل الساعات") },
    ],
  },
  {
    id: "REQ-2026-0131",
    templateId: "ft-06",
    title: L("Lab Maintenance — Projector LAB-104", "صيانة معمل — جهاز عرض LAB-104"),
    requester: L("Eng. Salma Nabil", "م. سلمى نبيل"),
    department: L("Labs Administration", "إدارة المعامل"),
    submittedAt: "2026-11-12",
    step: 4,
    status: "completed",
    history: [
      { step: 0, actor: L("Eng. Salma Nabil", "م. سلمى نبيل"), at: "2026-11-12", note: L("Critical severity reported", "بلاغ بخطورة حرجة") },
      { step: 1, actor: L("Labs Administration", "إدارة المعامل"), at: "2026-11-12", note: L("Technician assigned", "تعيين فني") },
      { step: 2, actor: L("Technical Support", "الدعم الفني"), at: "2026-11-13", note: L("Lamp replaced, tested", "استبدال اللمبة واختبارها") },
      { step: 3, actor: L("Labs Director", "مدير المعامل"), at: "2026-11-13", note: L("Verified and closed", "تم التحقق والإغلاق") },
      { step: 4, actor: L("System", "النظام"), at: "2026-11-13", note: L("Requester notified", "تم إخطار مقدم الطلب") },
    ],
  },
  {
    id: "REQ-2026-0128",
    templateId: "ft-04",
    title: L("Research Project — Federated Learning for Hospitals", "مشروع بحثي — تعلم فيدرالي للمستشفيات"),
    requester: L("Prof. Ahmed El-Sayed", "أ.د. أحمد السيد"),
    department: L("Computer Science", "علوم الحاسب"),
    submittedAt: "2026-11-08",
    step: -1,
    status: "rejected",
    history: [
      { step: 0, actor: L("Prof. Ahmed El-Sayed", "أ.د. أحمد السيد"), at: "2026-11-08", note: L("Proposal + ethics form attached", "أُرفق المقترح ونموذج الأخلاقيات") },
      { step: 1, actor: L("Research Office", "مكتب البحوث"), at: "2026-11-10", note: L("Budget revision requested", "طُلب تعديل الموازنة") },
      { step: -1, actor: L("Research Office", "مكتب البحوث"), at: "2026-11-11", note: L("Returned — resubmit with revised budget", "أُعيد — أعد التقديم بموازنة معدلة") },
    ],
    ref: "REV-2026-0128",
  },
  {
    id: "REQ-2026-0124",
    templateId: "ft-03",
    title: L("Corrective Action — survey response rates", "إجراء تصحيحي — معدلات الاستجابة"),
    requester: L("Dr. Khaled Omar", "د. خالد عمر"),
    department: L("Quality Center", "مركز الجودة"),
    submittedAt: "2026-11-05",
    step: 1,
    status: "in_progress",
    history: [
      { step: 0, actor: L("Dr. Khaled Omar", "د. خالد عمر"), at: "2026-11-05", note: L("Linked to STD-7.2 finding", "مرتبط بملاحظة STD-7.2") },
      { step: 1, actor: L("Quality Committee", "لجنة الجودة"), at: null, note: L("Review scheduled 25 Nov", "المراجعة مقررة في 25 نوفمبر") },
    ],
  },
];

export const formsStats = {
  thisMonth: 63,
  avgApprovalDays: 4.2,
  approvalRate: 92,
  digitalAdoption: 87,
};
