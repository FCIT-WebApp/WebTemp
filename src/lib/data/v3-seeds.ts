
import { L, type LText } from "../i18n-core";
import { institution, visionMission, deansMessage, news as newsSeed, partners } from "./core";
import { committees as committeesSeed, type Committee } from "./quality";

/* ============================================================
 * V3 seeds — content-managed sections introduced by the
 * fixes round: About & Identity, Dean's Message, Blog
 * categories, Partnership categories, SWOT, form/survey
 * sections, regulation documents, study plans, cohorts.
 * ============================================================ */

/* ---------- 1. About & Identity sections ---------- */

export type AboutSection = {
  id: string;
  type: "intro" | "vision" | "mission" | "values" | "objectives" | "history" | "identity";
  title: LText;
  body: LText;
  image?: string;
  order: number;
  status: "active" | "draft";
};

/* ---------- 1b. About page video library (dedicated video section) ---------- */

export type AboutVideo = {
  id: string;
  title: LText;
  description: LText;
  url: string;
  poster?: string;
  order: number;
  status: "active" | "draft";
};

export const aboutVideos: AboutVideo[] = [
  {
    id: "av-tour",
    title: L("FCIT at a Glance — Campus Tour", "الكلية في لمحة — جولة بالحرم"),
    description: L(
      "A short walk through our laboratories, innovation hub and student spaces.",
      "جولة قصيرة داخل معاملنا ومركز الابتكار ومساحات الطلاب."
    ),
    url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    poster: "/campus/video-promo.jpg",
    order: 1,
    status: "active",
  },
  {
    id: "av-why",
    title: L("Why study at FCIT?", "لماذا تدرس بكلية الحاسبات؟"),
    description: L(
      "Students and faculty on programs, research and campus life.",
      "الطلاب وأعضاء هيئة التدريس عن البرامج والبحث والحياة الجامعية."
    ),
    url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    poster: "/campus/faculty-students.jpg",
    order: 2,
    status: "active",
  },
];

/* ---------- 1c. Official social media links (managed, seeded from IU public accounts) ---------- */

export type SocialLink = {
  id: string;
  platform:
    | "facebook" | "instagram" | "linkedin" | "youtube"
    | "x" | "tiktok" | "whatsapp" | "website" | "other";
  label: LText;
  url: string;
  order: number;
  status: "active" | "draft";
};

export const socialLinks: SocialLink[] = [
  {
    id: "soc-fb",
    platform: "facebook",
    label: L("Facebook", "فيسبوك"),
    url: "https://www.facebook.com/profile.php?id=100093019686747",
    order: 1,
    status: "active",
  },
  {
    id: "soc-ig",
    platform: "instagram",
    label: L("Instagram", "إنستجرام"),
    url: "https://www.instagram.com/innovation_university/",
    order: 2,
    status: "active",
  },
  {
    id: "soc-li",
    platform: "linkedin",
    label: L("LinkedIn", "لينكدإن"),
    url: "https://www.linkedin.com/company/innovation-university",
    order: 3,
    status: "active",
  },
  {
    id: "soc-tt",
    platform: "tiktok",
    label: L("TikTok", "تيك توك"),
    url: "https://www.tiktok.com/@innovationuni",
    order: 4,
    status: "active",
  },
  {
    id: "soc-web",
    platform: "website",
    label: L("iu.edu.eg", "iu.edu.eg"),
    url: "https://iu.edu.eg/",
    order: 5,
    status: "active",
  },
];

export const aboutSections: AboutSection[] = [
  {
    id: "ab-intro",
    type: "intro",
    title: L("Faculty Overview", "نبذة عن الكلية"),
    body: L(
      "The Faculty of Computers and Information Technology is the digital heart of Innovation University. Established in 2008, it hosts four academic departments, ten laboratories and an innovation hub, preparing more than 3,200 students to lead Egypt's technology sector.",
      "كلية الحاسبات وتكنولوجيا المعلومات هي القلب الرقمي لجامعة الإبتكار. تأسست عام 2008 وتضم أربعة أقسام علمية وعشرة معامل ومركزاً للابتكار، وتعد أكثر من 3200 طالب لقيادة قطاع التكنولوجيا في مصر."
    ),
    image: "/campus/faculty-hero.jpg",
    order: 1,
    status: "active",
  },
  {
    id: "ab-vision",
    type: "vision",
    title: L("Vision", "الرؤية"),
    body: visionMission.vision,
    image: "/campus/vision.jpg",
    order: 2,
    status: "active",
  },
  {
    id: "ab-mission",
    type: "mission",
    title: L("Mission", "الرسالة"),
    body: visionMission.mission,
    order: 3,
    status: "active",
  },
  {
    id: "ab-values",
    type: "values",
    title: L("Core Values", "القيم الأساسية"),
    body: L(
      visionMission.values.map((v) => v.en).join("\n"),
      visionMission.values.map((v) => v.ar).join("\n")
    ),
    order: 4,
    status: "active",
  },
  {
    id: "ab-objectives",
    type: "objectives",
    title: L("Strategic Objectives (2025–2030)", "الأهداف الاستراتيجية (2025–2030)"),
    body: L(
      visionMission.strategicObjectives.map((v) => v.en).join("\n"),
      visionMission.strategicObjectives.map((v) => v.ar).join("\n")
    ),
    order: 5,
    status: "active",
  },
  {
    id: "ab-history",
    type: "history",
    title: L("Our History", "تاريخ الكلية"),
    body: L(
      "2008 — Faculty founded with two programs. 2012 — First graduating class; ACS-style program reviews begin. 2016 — Artificial Intelligence and Cybersecurity departments open. 2019 — Student innovation hub opens its doors. 2023 — Regulations 2023 edition; national accreditation renewed. 2026 — Regulations 2026 edition and the FCIT Digital Platform launched.",
      "2008 — تأسيس الكلية ببرنامجين. 2012 — أول دفعة تخرج وبدء المراجعات البرنامجية. 2016 — افتتاح قسمي الذكاء الاصطناعي والأمن السيبراني. 2019 — افتتاح مركز الابتكار الطلابي. 2023 — لائحة 2023 وتجديد الاعتماد القومي. 2026 — لائحة 2026 وإطلاق المنصة الرقمية للكلية."
    ),
    image: "/campus/community.jpg",
    order: 6,
    status: "active",
  },
  {
    id: "ab-identity",
    type: "identity",
    title: L("Identity & Symbols", "الهوية والرموز"),
    body: L(
      "The faculty uses the official visual identity of Innovation University: the university logo and its official colours (primary purple #654B99 with orange #F14D20 for calls to action). Faculty-specific identity elements are awaiting approval by the university.",
      "تستخدم الكلية الهوية البصرية الرسمية لجامعة الإبتكار: شعار الجامعة وألوانها الرسمية (البنفسجي الأساسي #654B99 مع البرتقالي #F14D20 للدعوات إلى الإجراء). عناصر الهوية الخاصة بالكلية بانتظار اعتماد الجامعة."
    ),
    order: 7,
    status: "active",
  },
];

/* ---------- 2. Dean's Message (single managed record) ---------- */

export const deanMessageRecord = {
  id: "dean-message",
  name: institution.dean,
  title: institution.deanTitle,
  photo: deansMessage.photo,
  greeting: deansMessage.greeting,
  body: L(
    deansMessage.paragraphs.map((p) => p.en).join("\n\n"),
    deansMessage.paragraphs.map((p) => p.ar).join("\n\n")
  ),
  closing: deansMessage.closing,
  published: true,
  office: "C4-401 · Innovation Campus",
  email: "dean.fcit@demo.invalid",
  since: "2021",
};

/* ---------- 3. Blog categories ---------- */

export type BlogCategory = {
  id: string;
  name: LText;
  description: LText;
  order: number;
  status: "active" | "draft";
};

export const blogCategories: BlogCategory[] = [
  { id: "cat-research", name: L("Research & Innovation", "البحث والابتكار"), description: L("Projects, publications and lab discoveries.", "المشاريع والمنشورات واكتشافات المعامل."), order: 1, status: "active" },
  { id: "cat-achievements", name: L("Student Achievements", "إنجازات الطلاب"), description: L("Competition wins, scholarships and honors.", "الفوز بالمسابقات والمنح والتكريمات."), order: 2, status: "active" },
  { id: "cat-events", name: L("Events Coverage", "تغطية الفعاليات"), description: L("Seminars, hackathons and ceremonies.", "الندوات والهاكاثونات والحفلات."), order: 3, status: "active" },
  { id: "cat-faculty", name: L("Faculty News", "أخبار الكلية"), description: L("Official announcements and stories.", "إعلانات وقصص رسمية."), order: 4, status: "active" },
  { id: "cat-technology", name: L("Technology & Society", "التقنية والمجتمع"), description: L("Community programs and digital awareness.", "برامج المجتمع والتوعية الرقمية."), order: 5, status: "active" },
];

const CATEGORY_MAP: Record<string, string> = {
  "Student Life": "cat-events",
  Achievements: "cat-achievements",
  Research: "cat-research",
  Events: "cat-events",
  Announcements: "cat-faculty",
};

/** Migrated posts — full blog articles with body, tags, author, image and status. */
export function buildPostsSeed() {
  const images = ["/campus/faculty-students.jpg", "/campus/innovation-hub.jpg", "/campus/faculty-lab.jpg", "/campus/home-hero.jpg", "/campus/vision.jpg"];
  return newsSeed.map((n, i) => ({
    ...n,
    categoryId: CATEGORY_MAP[n.category?.en] ?? "cat-faculty",
    body: L(
      `The Faculty of Computers and Information Technology follows this story with a full program of activities connecting students with industry mentors, hands-on laboratories and research groups. Follow the faculty newsroom for continuous coverage, photo galleries and official statements.\n\nFor inquiries about this story, contact the faculty media office at fcit@demo.invalid.`,
      `تتابع كلية الحاسبات وتكنولوجيا المعلومات هذه القصة ببرنامج كامل من الأنشطة التي تربط الطلاب بمرشدي الصناعة والمعامل العملية والمجموعات البحثية. تابع غرفة أخبار الكلية للتغطية المستمرة ومعارض الصور والبيانات الرسمية.\n\nلاستفسارات هذه القصة، تواصلوا مع المكتب الإعلامي للكلية على fcit@demo.invalid.`
    ),
    image: images[i % images.length],
    tags: ["FCIT", "IU"],
    author: "Media Office",
    status: "published",
  }));
}

/* ---------- 4. Partnership categories ---------- */

export const partnershipCategories: BlogCategory[] = [
  { id: "pc-industry", name: L("Industry", "الصناعة"), description: L("Technology companies and employers.", "شركات التكنولوجيا وجهات التوظيف."), order: 1, status: "active" },
  { id: "pc-government", name: L("Government", "الحكومة"), description: L("Ministries and public institutions.", "الوزارات والمؤسسات العامة."), order: 2, status: "active" },
  { id: "pc-academia", name: L("Academia", "الأكاديمية"), description: L("Universities and research institutes.", "الجامعات ومعاهد البحوث."), order: 3, status: "active" },
  { id: "pc-international", name: L("International", "الدولية"), description: L("Cross-border academic agreements.", "اتفاقيات أكاديمية عابرة للحدود."), order: 4, status: "active" },
];

const PARTNER_CAT: Record<string, string> = {
  p1: "pc-industry", p2: "pc-industry", p3: "pc-government", p4: "pc-academia", p5: "pc-industry",
};

/** Migrated partnerships — full detail-page fields. */
export function buildPartnersSeed() {
  return partners.map((p) => ({
    ...p,
    categoryId: PARTNER_CAT[p.id] ?? "pc-industry",
    description: L(
      `A strategic agreement between the faculty and ${p.name.en}, focused on ${p.field.en.toLowerCase()}. The partnership runs joint activities supervised by the faculty partnerships office and reviewed each academic year.`,
      `اتفاق استراتيجي بين الكلية و${p.name.ar} يركز على ${p.field.ar}. تشرف مكتب الشراكات بالكلية على الأنشطة المشتركة ويُراجع الاتفاق كل عام جامعي.`
    ),
    objectives: L(
      "Prepare job-ready graduates through real-world exposure; co-develop applied curricula; and open internship and employment pipelines for outstanding students.",
      "إعداد خريجين جاهزين لسوق العمل عبر الخبرة العملية؛ والتطوير المشترك للمناهج التطبيقية؛ وفتح مسارات تدريب وتوظيف للطلاب المتميزين."
    ),
    collaboration: L(
      "Capstone project supervision · summer internships · guest lectures and workshops · joint research proposals · equipment and lab grants.",
      "إشراف مشاريع التخرج · التدريب الصيفي · محاضرات وورش ضيوف · مقترحات بحثية مشتركة · منح تجهيزات ومعامل."
    ),
    applyInfo: L(
      "Students apply through the faculty partnerships office (C4-105) or by e-mail to partnerships.fcit@demo.invalid with their transcript and CV.",
      "يتقدم الطلاب عبر مكتب الشراكات بالكلية (C4-105) أو بالبريد إلى partnerships.fcit@demo.invalid مع كشف الدرجات والسيرة الذاتية."
    ),
    website: p.name.en === "Nile Tech Group" ? "https://example.com" : undefined,
    status: "published",
  }));
}

/* ---------- 5. SWOT items ---------- */

export type SwotCategory = "strengths" | "weaknesses" | "opportunities" | "threats";

export type SwotItem = {
  id: string;
  category: SwotCategory;
  title: LText;
  notes: LText;
  cycle: string;
  objectiveId?: string;
  action?: LText;
  owner?: LText;
  status?: "in_progress" | "completed" | "pending" | "overdue";
  progress?: number;
  completedAt?: string;
  order: number;
};

export const swotItems: SwotItem[] = [
  { id: "sw1", category: "strengths", title: L("Accredited English-taught programs", "برامج معتمدة تُدرَّس بالإنجليزية"), notes: L("All BSc programs hold national accreditation with strong external reviews.", "جميع برامج البكالوريوس معتمدة قومياً بمراجعات خارجية قوية."), cycle: "2026/2027", objectiveId: "g1", order: 1, status: "completed", progress: 100, completedAt: "2026-10-01" },
  { id: "sw2", category: "strengths", title: L("Industry-embedded capstone pipeline", "خط مشاريع تخرج مرتبط بالصناعة"), notes: L("Every capstone is co-supervised by an industry partner since 2023.", "كل مشروع تخرج يُشرف عليه شريك صناعي منذ 2023."), cycle: "2026/2027", objectiveId: "g1", order: 2, status: "in_progress", progress: 80 },
  { id: "sw3", category: "weaknesses", title: L("Research funding concentration", "تمركز التمويل البحثي"), notes: L("External funding relies on two large grants; diversification needed.", "يعتمد التمويل الخارجي على منحتين كبيرتين؛ يلزم تنويع المصادر."), cycle: "2026/2027", objectiveId: "g2", order: 1, status: "in_progress", progress: 45, action: L("Submit 6 new proposals to national and international funds during 2026/27.", "تقديم 6 مقترحات جديدة لصناديق وطنية ودولية خلال 2026/27."), owner: L("Research Office", "مكتب البحوث") },
  { id: "sw4", category: "weaknesses", title: L("Classroom utilization in peak hours", "استغلال القاعات في ساعات الذروة"), notes: L("89% occupancy between 10:00–14:00 limits elective scheduling.", "شغل 89% بين 10:00–14:00 يحد من جدولة الاختيارية."), cycle: "2026/2027", order: 2, status: "pending", action: L("Publish a revised room-allocation plan before Spring registration.", "نشر خطة محسنة لتوزيع القاعات قبل تسجيل الربيع."), owner: L("Scheduling Committee", "لجنة الجدولة") },
  { id: "sw5", category: "opportunities", title: L("National AI strategy partnerships", "شراكات استراتيجية الذكاء الاصطناعي"), notes: L("Government strategy opens funded applied-AI collaborations.", "الاستراتيجية الوطنية تفتح تعاونات ذكاء اصطناعي تطبيقي ممولة."), cycle: "2026/2027", objectiveId: "g2", order: 1, status: "in_progress", progress: 60, action: L("Sign 2 applied-AI agreements with ministry incubators.", "توقيع اتفاقيتي ذكاء اصطناعي تطبيقي مع حاضنات الوزارة."), owner: L("Vice Dean — Research", "وكيل البحوث") },
  { id: "sw6", category: "opportunities", title: L("Growing regional demand for cybersecurity graduates", "طلب إقليمي متنامٍ لخريجي الأمن السيبراني"), notes: L("Placement requests up 34% year-over-year.", "طلبات التوظيف أعلى بنسبة 34% سنوياً."), cycle: "2026/2027", objectiveId: "g1", order: 2, status: "pending" },
  { id: "sw7", category: "threats", title: L("Regional competition for qualified faculty", "منافسة إقليمية على هيئة التدريس المؤهلة"), notes: L("Gulf packages outbid local offers for senior ranks.", "عروض الخليج تتفوق على العروض المحلية للدرجات العليا."), cycle: "2026/2027", order: 1, status: "in_progress", progress: 30, action: L("Launch a faculty retention package with research time and housing support.", "إطلاق حزمة استبقاء أعضاء هيئة التدريس بوقت بحثي ودعم سكن."), owner: L("HR Committee", "لجنة الموارد البشرية") },
  { id: "sw8", category: "threats", title: L("Rapid curriculum obsolescence in AI tooling", "تقادم سريع في أدوات الذكاء الاصطناعي"), notes: L("Toolchain half-life now under 18 months.", "عمر النصف لأدوات التخصص أقل من 18 شهراً."), cycle: "2026/2027", objectiveId: "g1", order: 2, status: "pending", action: L("Annual toolchain review built into program review cycle.", "مراجعة سنوية للأدوات ضمن دورة مراجعة البرامج."), owner: L("Departments Council", "مجلس الأقسام") },
];

/* ---------- 6. Form & Survey sections (managed categories) ---------- */

export const formSections: { id: string; name: LText; description: LText; order: number; status: "active" | "draft" }[] = [
  { id: "academic", name: L("Academic", "أكاديمي"), description: L("Registration, courses and examination requests.", "طلبات التسجيل والمقررات والامتحانات."), order: 1, status: "active" },
  { id: "staff", name: L("Faculty & Staff Affairs", "شؤون الأعضاء والعاملين"), description: L("Requests routed to faculty and staff affairs.", "طلبات شؤون أعضاء هيئة التدريس والعاملين."), order: 2, status: "active" },
  { id: "quality", name: L("Quality & Accreditation", "الجودة والاعتماد"), description: L("Quality assurance and accreditation forms.", "نماذج ضمان الجودة والاعتماد."), order: 3, status: "active" },
  { id: "research", name: L("Research", "بحثي"), description: L("Grants, ethics and travel forms.", "المنح وأخلاقيات البحث وسفر المؤتمرات."), order: 4, status: "active" },
  { id: "admin", name: L("Administrative", "إداري"), description: L("Letters, facilities and internal services.", "الخطابات والمرافق والخدمات الداخلية."), order: 5, status: "active" },
  { id: "administrative", name: L("Administrative Operations", "العمليات الإدارية"), description: L("Letters and internal operations.", "خطابات وعمليات داخلية."), order: 6, status: "active" },
  { id: "hr", name: L("HR", "موارد بشرية"), description: L("Leave, training and personnel forms.", "الإجازات والتدريب ونماذج شؤون الأعضاء."), order: 7, status: "active" },
  { id: "finance", name: L("Finance", "مالي"), description: L("Budget, reimbursement and purchase requests.", "الموازنة والاسترداد والمشتريات."), order: 8, status: "active" },
  { id: "it", name: L("IT & Facilities", "تقنية ومرافق"), description: L("Accounts, network and maintenance.", "الحسابات والشبكة والصيانة."), order: 9, status: "active" },
  { id: "student", name: L("Student Affairs", "شؤون الطلاب"), description: L("Requests routed through student affairs.", "الطلبات التي تمر عبر شؤون الطلاب."), order: 10, status: "active" },
];

export const surveySections: { id: string; name: LText; description: LText; order: number; status: "active" | "draft" }[] = [
  { id: "course", name: L("Course evaluation", "تقييم المقررات"), description: L("End-of-term course quality surveys.", "استبيانات جودة المقررات نهاية الفصل."), order: 1, status: "active" },
  { id: "faculty", name: L("Faculty evaluation", "تقييم أعضاء هيئة التدريس"), description: L("Teaching and supervision quality.", "جودة التدريس والإشراف."), order: 2, status: "active" },
  { id: "satisfaction", name: L("Student satisfaction", "رضا الطلاب"), description: L("Services and facilities experience.", "تجربة الخدمات والمرافق."), order: 3, status: "active" },
  { id: "graduates", name: L("Graduate surveys", "استبيانات الخريجين"), description: L("Alumni outcomes and feedback.", "مخرجات وآراء الخريجين."), order: 4, status: "active" },
  { id: "employers", name: L("Employer satisfaction", "رضا أصحاب العمل"), description: L("Employer satisfaction with graduates.", "رضا جهات العمل عن الخريجين."), order: 5, status: "active" },
  { id: "labs", name: L("Laboratory evaluation", "تقييم المعامل"), description: L("Lab usage and equipment surveys.", "استبيانات استخدام المعامل والتجهيزات."), order: 6, status: "active" },
  { id: "other", name: L("Custom & other", "مخصص وغيرها"), description: L("Custom surveys and pilots.", "استبيانات مخصصة وتجريبية."), order: 7, status: "active" },
];

/** Map legacy LText survey categories to managed section ids. */
export const SURVEY_CATEGORY_MAP: Record<string, string> = {
  "Course Evaluation": "course",
  "Faculty Evaluation": "faculty",
  "Student Satisfaction": "satisfaction",
  "Graduate Surveys": "graduates",
  "Employer Satisfaction": "employers",
  "Laboratory Evaluation": "labs",
  "Custom": "other",
};

/* ---------- 7. Regulation documents ---------- */

export type RegulationDoc = {
  id: string;
  title: LText;
  category: "bylaw" | "executive" | "grading" | "transfer" | "graduation";
  editionId: "2020" | "2023" | "2026";
  effectiveDate: string;
  approvedDate: string;
  publishedBy: LText;
  description: LText;
  file?: string;
  status: "active" | "draft" | "archived";
  order: number;
};

export const regulationDocs: RegulationDoc[] = [
  { id: "reg-2026", title: L("Academic Regulations — 2026 Edition", "اللائحة الأكاديمية — إصدار 2026"), category: "bylaw", editionId: "2026", effectiveDate: "2026-09-01", approvedDate: "2026-05-30", publishedBy: L("University Council", "مجلس الجامعة"), description: L("Complete undergraduate bylaw: admission, study system, exams and graduation.", "لائحة البكالوريوس كاملة: القبول ونظام الدراسة والامتحانات والتخرج."), status: "active", order: 1 },
  { id: "reg-2023", title: L("Academic Regulations — 2023 Edition", "اللائحة الأكاديمية — إصدار 2023"), category: "bylaw", editionId: "2023", effectiveDate: "2023-09-01", approvedDate: "2023-06-18", publishedBy: L("University Council", "مجلس الجامعة"), description: L("Governs cohorts admitted 2023/24 – 2025/26.", "تحكم دفعات 2023/24 – 2025/26."), status: "active", order: 2 },
  { id: "reg-2020", title: L("Academic Regulations — 2020 Edition", "اللائحة الأكاديمية — إصدار 2020"), category: "bylaw", editionId: "2020", effectiveDate: "2020-09-01", approvedDate: "2020-07-12", publishedBy: L("University Council", "مجلس الجامعة"), description: L("Governs cohorts admitted 2020/21 – 2022/23.", "تحكم دفعات 2020/21 – 2022/23."), status: "active", order: 3 },
  { id: "reg-exec", title: L("Executive Rules of the 2026 Edition", "القواعد التنفيذية لإصدار 2026"), category: "executive", editionId: "2026", effectiveDate: "2026-09-01", approvedDate: "2026-07-02", publishedBy: L("Faculty Council", "مجلس الكلية"), description: L("Detailed executive articles: loads, repeats, absence and exam rules.", "المواد التنفيذية التفصيلية: الأحمال والإعادة والغياب وقواعد الامتحانات."), status: "active", order: 4 },
  { id: "reg-transfer", title: L("Transfer & Equivalency Guide", "دليل التحويل والمعادلة"), category: "transfer", editionId: "2026", effectiveDate: "2026-09-01", approvedDate: "2026-06-20", publishedBy: L("Vice Dean — Academic", "وكيل التعليم"), description: L("Credit transfer rules between universities and programs.", "قواعد تحويل الساعات بين الجامعات والبرامج."), status: "active", order: 5 },
];

/* ---------- 8. Study plan rows ---------- */

export type PlanRow = {
  id: string;
  programId: string;
  editionId: "2020" | "2023" | "2026";
  level: number;      // 1..4
  semester: number;   // 1..8
  courseCode: string;
  courseTitle: LText;
  credits: number;
  type: "core" | "elective" | "university";
  order: number;
};

export const planRowsSeed: PlanRow[] = [
  { id: "pl1", programId: "bsc-cs", editionId: "2026", level: 1, semester: 1, courseCode: "CS 101", courseTitle: L("Introduction to Computing", "مدخل إلى الحوسبة"), credits: 3, type: "university", order: 1 },
  { id: "pl2", programId: "bsc-cs", editionId: "2026", level: 1, semester: 1, courseCode: "MTH 101", courseTitle: L("Calculus I", "التفاضل والتكامل I"), credits: 3, type: "university", order: 2 },
  { id: "pl3", programId: "bsc-cs", editionId: "2026", level: 1, semester: 1, courseCode: "ENG 101", courseTitle: L("Technical English", "الإنجليزية التقنية"), credits: 2, type: "university", order: 3 },
  { id: "pl4", programId: "bsc-cs", editionId: "2026", level: 1, semester: 2, courseCode: "CS 201", courseTitle: L("Object-Oriented Programming", "البرمجة كائنية التوجه"), credits: 4, type: "core", order: 4 },
  { id: "pl5", programId: "bsc-cs", editionId: "2026", level: 1, semester: 2, courseCode: "MTH 201", courseTitle: L("Discrete Mathematics", "الرياضيات المتقطعة"), credits: 3, type: "core", order: 5 },
  { id: "pl6", programId: "bsc-cs", editionId: "2026", level: 2, semester: 3, courseCode: "CS 210", courseTitle: L("Data Structures", "هياكل البيانات"), credits: 3, type: "core", order: 6 },
  { id: "pl7", programId: "bsc-cs", editionId: "2026", level: 2, semester: 3, courseCode: "CS 220", courseTitle: L("Digital Logic Design", "تصميم المنطق الرقمي"), credits: 3, type: "core", order: 7 },
  { id: "pl8", programId: "bsc-cs", editionId: "2026", level: 2, semester: 4, courseCode: "CS 301", courseTitle: L("Design & Analysis of Algorithms", "تصميم وتحليل الخوارزميات"), credits: 3, type: "core", order: 8 },
  { id: "pl9", programId: "bsc-cs", editionId: "2026", level: 2, semester: 4, courseCode: "CS 310", courseTitle: L("Database Systems", "نظم قواعد البيانات"), credits: 4, type: "core", order: 9 },
  { id: "pl10", programId: "bsc-cs", editionId: "2026", level: 3, semester: 5, courseCode: "CS 320", courseTitle: L("Operating Systems", "نظم التشغيل"), credits: 3, type: "core", order: 10 },
  { id: "pl11", programId: "bsc-cs", editionId: "2026", level: 3, semester: 5, courseCode: "AI 301", courseTitle: L("Artificial Intelligence Fundamentals", "أساسيات الذكاء الاصطناعي"), credits: 3, type: "core", order: 11 },
  { id: "pl12", programId: "bsc-cs", editionId: "2026", level: 3, semester: 6, courseCode: "CS 330", courseTitle: L("Computer Networks", "شبكات الحاسب"), credits: 3, type: "core", order: 12 },
  { id: "pl13", programId: "bsc-cs", editionId: "2026", level: 3, semester: 6, courseCode: "CS 340", courseTitle: L("Software Engineering", "هندسة البرمجيات"), credits: 3, type: "core", order: 13 },
  { id: "pl14", programId: "bsc-cs", editionId: "2026", level: 4, semester: 7, courseCode: "CS 401", courseTitle: L("Machine Learning", "تعلم الآلة"), credits: 3, type: "elective", order: 14 },
  { id: "pl15", programId: "bsc-cs", editionId: "2026", level: 4, semester: 7, courseCode: "CS 410", courseTitle: L("Computer Security", "أمن الحاسب"), credits: 3, type: "elective", order: 15 },
  { id: "pl16", programId: "bsc-cs", editionId: "2026", level: 4, semester: 8, courseCode: "CS 499", courseTitle: L("Graduation Project (Capstone)", "مشروع التخرج"), credits: 4, type: "core", order: 16 },
];

/* ---------- 9. Cohorts & student cohort assignment ---------- */

export type Cohort = {
  id: string;
  label: LText;
  editionId: "2020" | "2023" | "2026";
  academicYear: string;
  effectiveFrom: string;
  effectiveTo: string;
  studentCount: number;
  status: "active" | "closed";
};

export const cohortsSeed: Cohort[] = [
  { id: "c-2026", label: L("Admitted 2026/27", "التحقوا 2026/27"), editionId: "2026", academicYear: "2026/2027", effectiveFrom: "2026-09-01", effectiveTo: "2030-06-30", studentCount: 412, status: "active" },
  { id: "c-2025", label: L("Admitted 2025/26", "التحقوا 2025/26"), editionId: "2023", academicYear: "2025/2026", effectiveFrom: "2025-09-01", effectiveTo: "2029-06-30", studentCount: 395, status: "active" },
  { id: "c-2024", label: L("Admitted 2024/25", "التحقوا 2024/25"), editionId: "2023", academicYear: "2024/2025", effectiveFrom: "2024-09-01", effectiveTo: "2028-06-30", studentCount: 388, status: "active" },
  { id: "c-2023", label: L("Admitted 2023/24", "التحقوا 2023/24"), editionId: "2023", academicYear: "2023/2024", effectiveFrom: "2023-09-01", effectiveTo: "2027-06-30", studentCount: 366, status: "active" },
  { id: "c-2022", label: L("Admitted 2022/23", "التحقوا 2022/23"), editionId: "2020", academicYear: "2022/2023", effectiveFrom: "2022-09-01", effectiveTo: "2026-06-30", studentCount: 340, status: "active" },
  { id: "c-2021", label: L("Admitted 2021/22", "التحقوا 2021/22"), editionId: "2020", academicYear: "2021/2022", effectiveFrom: "2021-09-01", effectiveTo: "2025-06-30", studentCount: 318, status: "closed" },
];

/** Demo cohort assignments for the student demo account. */
export const studentCohortAssignments: { studentId: string; cohortId: string }[] = [
  { studentId: "s2023001", cohortId: "c-2024" },
];

/* ---------- 10. Committee member refs (Staff Directory links) ---------- */

const COMMITTEE_MEMBERS: Record<string, { staffId: string; position: "chair" | "coordinator" | "member"; note?: LText }[]> = {
  qc: [
    { staffId: "stf-02", position: "chair", note: L("Chairs meetings and signs final reviews.", "يرأس الاجتماعات ويعتمد المراجعات النهائية.") },
    { staffId: "stf-01", position: "member" },
    { staffId: "stf-06", position: "member" },
    { staffId: "stf-07", position: "member" },
    { staffId: "stf-09", position: "coordinator", note: L("Prepares agendas and keeps minutes.", "يعد جداول الأعمال ويحفظ المحاضر.") },
  ],
  ssc: [
    { staffId: "stf-01", position: "chair" },
    { staffId: "stf-03", position: "member", note: L("Lead — Chapter 5.", "قائد الفصل الخامس.") },
    { staffId: "stf-05", position: "member", note: L("Lead — Chapter 6.", "قائد الفصل السادس.") },
    { staffId: "stf-08", position: "coordinator" },
  ],
  spc: [
    { staffId: "stf-01", position: "chair" },
    { staffId: "stf-04", position: "member" },
    { staffId: "stf-06", position: "member" },
    { staffId: "stf-07", position: "coordinator" },
  ],
};

/** Migrated committees — members reference Staff Directory records. */
export function buildCommitteesSeed(): Committee[] {
  return committeesSeed.map((c) => ({
    ...c,
    memberRefs: COMMITTEE_MEMBERS[c.id] ?? [],
    startDate: c.id === "ssc" ? "2026-02-01" : "2025-09-01",
    endDate: c.id === "ssc" ? "2027-06-30" : "2026-08-31",
  })) as unknown as Committee[];
}
