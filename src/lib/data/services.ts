import { L, type LText, type StatusKey } from "../i18n-core";

/* ============ Student services ============ */

export type ServiceRequest = {
  id: string;
  title: LText;
  student: LText;
  type: LText;
  date: string;
  status: StatusKey;
  sla: LText;
};

export const serviceRequests: ServiceRequest[] = [
  { id: "SS-231", title: L("Enrollment letter for embassy", "خطاب قيد للسفارة"), student: L("Omar Khaled", "عمر خالد"), type: L("Documents", "مستندات"), date: "2026-11-17", status: "approved", sla: L("2 days", "يومان") },
  { id: "SS-228", title: L("Complaint — lab PC condition", "شكوى — حالة حواسيب المعمل"), student: L("Mariam Adel", "مريم عادل"), type: L("Complaint", "شكوى"), date: "2026-11-16", status: "in_progress", sla: L("5 days", "5 أيام") },
  { id: "SS-225", title: L("Grade appeal — CS 310 quiz 2", "تظلم درجة — CS 310 اختبار 2"), student: L("Yousef Hani", "يوسف هاني"), type: L("Appeal", "تظلم"), date: "2026-11-14", status: "under_review", sla: L("7 days", "7 أيام") },
  { id: "SS-222", title: L("Internship credit registration", "تسجيل ساعات تدريب"), student: L("Nour Ehab", "نور إيهاب"), type: L("Registration", "تسجيل"), date: "2026-11-12", status: "submitted", sla: L("3 days", "3 أيام") },
  { id: "SS-219", title: L("Transfer to AI department request", "طلب تحويل لقسم الذكاء الاصطناعي"), student: L("Ali Magdy", "علي مجدي"), type: L("Transfer", "تحويل"), date: "2026-11-10", status: "under_review", sla: L("14 days", "14 يوماً") },
  { id: "SS-215", title: L("Complaint — library e-access", "شكوى — الوصول للمكتبة الإلكترونية"), student: L("Salma Ashraf", "سلمى أشرف"), type: L("Complaint", "شكوى"), date: "2026-11-08", status: "resolved", sla: L("3 days", "3 أيام") },
];

export const complaintsStats = {
  received: 68,
  resolved: 61,
  avgResolutionDays: 3.4,
  satisfaction: 87,
};

export const advisingTopics = [
  { topic: L("Course selection & loads", "اختيار المقررات والأحمال"), sessions: 142 },
  { topic: L("Academic difficulty support", "دعم الصعوبات الأكاديمية"), sessions: 88 },
  { topic: L("Career guidance", "توجيه مهني"), sessions: 74 },
  { topic: L("Minor & transfer options", "التخصصات الفرعية والتحويل"), sessions: 61 },
  { topic: L("Personal wellbeing referrals", "إحالات الدعم النفسي"), sessions: 29 },
];

export const advisingKpis = {
  advisorRatio: "1:40",
  sessionsThisTerm: 394,
  satisfaction: 4.1,
  avgWaitDays: 1.8,
};

export const clubs = [
  { id: "cl-1", name: L("Google Developer Student Club", "نادي مطوري جوجل الطلابي"), members: 214, category: L("Technology", "تقنية"), nextEvent: L("Study jam — Flutter", "جلسة دراسية — فلاتر"), status: "active" as StatusKey },
  { id: "cl-2", name: L("ACM Student Chapter", "فرع ACM الطلابي"), members: 132, category: L("Competitive programming", "برمجة تنافسية"), nextEvent: L("ICPC local round", "التصفيات المحلية ICPC"), status: "active" as StatusKey },
  { id: "cl-3", name: L("Cyber Eagles (Security CTF)", "النسور السيبرانية (CTF)"), members: 96, category: L("Cybersecurity", "أمن سيبراني"), nextEvent: L("Weekly CTF lab", "معمل CTF أسبوعي"), status: "active" as StatusKey },
  { id: "cl-4", name: L("Robotics Club", "نادي الروبوتات"), members: 118, category: L("Robotics", "روبوتات"), nextEvent: L("Line-follower contest", "مسابقة متتبع الخط"), status: "active" as StatusKey },
  { id: "cl-5", name: L("Entrepreneurship Society", "جمعية ريادة الأعمال"), members: 154, category: L("Business", "أعمال"), nextEvent: L("Pitch practice night", "ليلة تدريب العروض"), status: "active" as StatusKey },
  { id: "cl-6", name: L("Photography & Media", "التصوير والإعلام"), members: 87, category: L("Arts", "فنون"), nextEvent: L("Campus photo walk", "جولة تصوير بالحرم"), status: "active" as StatusKey },
];

export const internships = [
  { id: "in-1", company: L("Nile Tech Group", "مجموعة نايل تك"), role: L("Software Engineer Intern", "متدرب هندسة برمجيات"), field: L("Backend / Cloud", "خلفية / سحابة"), paid: true, deadline: "2026-12-10", seats: 12, status: "open" as StatusKey },
  { id: "in-2", company: L("Delta Bank", "بنك الدلتا"), role: L("Security Analyst Intern", "متدرب تحليل أمن"), field: L("SOC / GRC", "SOC / GRC"), paid: true, deadline: "2026-12-15", seats: 6, status: "open" as StatusKey },
  { id: "in-3", company: L("Cairo Health Systems", "أنظمة القاهرة الصحية"), role: L("Data Science Intern", "متدرب علم بيانات"), field: L("Health analytics", "تحليلات صحية"), paid: true, deadline: "2026-12-20", seats: 4, status: "open" as StatusKey },
  { id: "in-4", company: L("Silicon Wadi Semiconductors", "سيليكون وادي"), role: L("Embedded Systems Intern", "متدرب أنظمة مدمجة"), field: L("Firmware / IoT", "برمجيات ثابتة / IoT"), paid: false, deadline: "2027-01-05", seats: 8, status: "open" as StatusKey },
  { id: "in-5", company: L("Ministry of Digital Economy", "وزارة الاقتصاد الرقمي"), role: L("Digital Transformation Intern", "متدرب تحول رقمي"), field: L("GovTech", "تقنية حكومية"), paid: true, deadline: "2026-12-01", seats: 10, status: "closed" as StatusKey },
  { id: "in-6", company: L("Fawry-like Fintech Startup", "شركة تقنية مالية ناشئة"), role: L("Full-stack Intern", "متدرب تطوير متكامل"), field: L("Web / Payments", "ويب / مدفوعات"), paid: true, deadline: "2026-11-30", seats: 3, status: "open" as StatusKey },
];

export const internshipsKpis = {
  placedThisYear: 312,
  partnerCompanies: 26,
  avgDurationWeeks: 8,
  conversionToJobs: 31,
};

/* ============ Labs & facilities ============ */

export type Lab = {
  id: string;
  name: LText;
  code: string;
  room: string;
  capacity: number;
  pcs: number;
  utilization: number;
  status: StatusKey;
  responsible: LText;
  dep: string;
};

export const labs: Lab[] = [
  { id: "lab-1", name: L("AI Research Lab", "معمل أبحاث الذكاء الاصطناعي"), code: "AI-LAB", room: "C4-012", capacity: 30, pcs: 28, utilization: 81, status: "operational", responsible: L("Dr. Karim Ashraf", "د. كريم أشرف"), dep: "ai" },
  { id: "lab-2", name: L("Cybersecurity Operations Lab", "معمل عمليات الأمن السيبراني"), code: "SEC-LAB", room: "C4-115", capacity: 24, pcs: 24, utilization: 68, status: "operational", responsible: L("Assoc. Prof. Nadia Rashed", "أ.د. نادية راشد"), dep: "csy" },
  { id: "lab-3", name: L("Networking & Systems Lab", "معمل الشبكات والنظم"), code: "NET-LAB", room: "C4-117", capacity: 30, pcs: 30, utilization: 72, status: "operational", responsible: L("Dr. Dina Kamel", "د. دينا كامل"), dep: "csy" },
  { id: "lab-4", name: L("Data Science Studio", "استوديو علم البيانات"), code: "DS-LAB", room: "C4-210", capacity: 20, pcs: 20, utilization: 64, status: "operational", responsible: L("Dr. Mostafa Ezzat", "د. مصطفى عزت"), dep: "ds" },
  { id: "lab-5", name: L("General Computing Lab 1", "معمل الحوسبة العام 1"), code: "GEN-1", room: "C4-001", capacity: 40, pcs: 40, utilization: 88, status: "under_maintenance", responsible: L("Eng. Salma Nabil", "م. سلمى نبيل"), dep: "gen" },
  { id: "lab-6", name: L("General Computing Lab 2", "معمل الحوسبة العام 2"), code: "GEN-2", room: "C4-002", capacity: 40, pcs: 40, utilization: 84, status: "operational", responsible: L("Eng. Salma Nabil", "م. سلمى نبيل"), dep: "gen" },
  { id: "lab-7", name: L("General Computing Lab 3", "معمل الحوسبة العام 3"), code: "GEN-3", room: "C4-003", capacity: 70, pcs: 70, utilization: 77, status: "operational", responsible: L("Eng. Salma Nabil", "م. سلمى نبيل"), dep: "gen" },
];

export type Equipment = {
  id: string;
  item: LText;
  lab: string;
  count: number;
  condition: LText;
  year: number;
  status: StatusKey;
};

export const equipmentInventory: Equipment[] = [
  { id: "eq-1", item: L("Workstation PCs (Dell OptiPlex-class)", "محطات عمل (بمستوى Dell OptiPlex)"), lab: "GEN-1/2/3", count: 150, condition: L("Good", "جيدة"), year: 2023, status: "operational" },
  { id: "eq-2", item: L("GPU servers (4× A100-class)", "خوادم رسومية (4× بمستوى A100)"), lab: "AI-LAB", count: 8, condition: L("Excellent", "ممتازة"), year: 2026, status: "operational" },
  { id: "eq-3", item: L("GPU workstations (RTX-class)", "محطات عمل رسومية (بمستوى RTX)"), lab: "AI-LAB", count: 28, condition: L("Excellent", "ممتازة"), year: 2026, status: "operational" },
  { id: "eq-4", item: L("Enterprise routers & switches", "موجهات ومبدلات مؤسسية"), lab: "NET-LAB", count: 24, condition: L("Good", "جيدة"), year: 2022, status: "operational" },
  { id: "eq-5", item: L("Forensics workstations (write-blockers)", "محطات أدلة جنائية بحاجبات كتابة"), lab: "SEC-LAB", count: 12, condition: L("Good", "جيدة"), year: 2023, status: "operational" },
  { id: "eq-6", item: L("Projectors & smart boards", "أجهزة عرض وسبورات ذكية"), lab: "ALL", count: 18, condition: L("Mixed", "متفاوتة"), year: 2019, status: "maintenance" },
  { id: "eq-7", item: L("Visualization wall (4×4)", "حائط عرض (4×4)"), lab: "DS-LAB", count: 1, condition: L("Excellent", "ممتازة"), year: 2025, status: "operational" },
  { id: "eq-8", item: L("Robot arm (education kit)", "ذراع روبوت (تعليمي)"), lab: "AI-LAB", count: 4, condition: L("Good", "جيدة"), year: 2024, status: "operational" },
  { id: "eq-9", item: L("3D printers", "طابعات ثلاثية الأبعاد"), lab: "GEN-3", count: 6, condition: L("Fair", "مقبولة"), year: 2021, status: "maintenance" },
  { id: "eq-10", item: L("Laser printers (lab clusters)", "طابعات ليزر (عناقيد المعامل"), lab: "GEN-1/2/3", count: 9, condition: L("Fair", "مقبولة"), year: 2020, status: "maintenance" },
];

export type MaintenanceRequest = {
  id: string;
  lab: string;
  issue: LText;
  reported: string;
  priority: LText;
  status: StatusKey;
  assignee: LText;
};

export const maintenanceRequests: MaintenanceRequest[] = [
  { id: "MTN-054", lab: "GEN-1", issue: L("Replace 6 failing PCs (seats 12–17)", "استبدال 6 حواسيب معطلة (مقاعد 12–17)"), reported: "2026-11-18", priority: L("High", "عالية"), status: "in_progress", assignee: L("Technical Support", "الدعم الفني") },
  { id: "MTN-053", lab: "GEN-3", issue: L("3D printer nozzle calibration", "معايرة فوهة الطابعة ثلاثية الأبعاد"), reported: "2026-11-15", priority: L("Medium", "متوسطة"), status: "open", assignee: L("—", "—") },
  { id: "MTN-052", lab: "AI-LAB", issue: L("GPU server node 3 fan noise", "ضوضاء مروحة الخادم الرسومي 3"), reported: "2026-11-10", priority: L("Low", "منخفضة"), status: "resolved", assignee: L("Vendor engineer", "مهندس المورد") },
  { id: "MTN-051", lab: "NET-LAB", issue: L("Switch firmware upgrade", "ترقية برنامج المبدل"), reported: "2026-11-08", priority: L("Medium", "متوسطة"), status: "resolved", assignee: L("Network team", "فريق الشبكات") },
  { id: "MTN-050", lab: "SEC-LAB", issue: L("UPS battery replacement", "استبدال بطارية UPS"), reported: "2026-11-05", priority: L("High", "عالية"), status: "completed", assignee: L("Technical Support", "الدعم الفني") },
];

export const networkStatus = [
  { component: L("Primary internet (2 Gbps)", "الإنترنت الرئيسي (2 جيجابت)"), uptime: 99.97, status: "operational" as StatusKey },
  { component: L("Backup link (500 Mbps)", "الخط الاحتياطي (500 ميجابت)"), uptime: 99.81, status: "operational" as StatusKey },
  { component: L("Campus Wi-Fi (labs building)", "واي فاي الحرم (مبنى المعامل)"), uptime: 98.62, status: "maintenance" as StatusKey },
  { component: L("Datacenter & servers", "مركز البيانات والخوادم"), uptime: 99.99, status: "operational" as StatusKey },
  { component: L("LMS / SIS gateways", "بوابات التعلم والسجلات"), uptime: 99.93, status: "operational" as StatusKey },
];

export const labsKpis = {
  totalLabs: 10,
  workstations: 480,
  utilization: 78,
  uptime: 99.4,
  openTickets: 2,
};
