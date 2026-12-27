/* ============================================================================
 * Verified institutional content (reference seed)
 * ----------------------------------------------------------------------------
 * Every item below is either
 *   - VERIFIED: taken from the official Innovation University website
 *     (source_url given; checked December 2026), or
 *   - PENDING APPROVAL: an editable placeholder that the website shows with a
 *     "requires administrative approval" notice until the faculty supplies and
 *     approves the official text.
 * Nothing here invents personnel, programmes, statistics or accreditations.
 *
 * This module is the single source for:
 *   - supabase/seeds/02_institution.sql (generated: npm run db:generate-seed)
 *   - the public website in demonstration mode (no database configured).
 * Arabic wording is the platform's translation of the official English text
 * and should be reviewed by the faculty before launch.
 * Dependency-free: executed directly by Node for seed generation.
 * ==========================================================================*/

export type Verification = "verified" | "pending_approval";

const FCIT_URL = "https://iu.edu.eg/computer-and-information-technology";
const DEAN_URL = "https://iu.edu.eg/iu-people/faculty-deans/dean-faculty-of-computers-and-information-technology/";
const IU_URL = "https://iu.edu.eg/";

export type SeedDepartment = {
  id: string; slug: string; code: string; name_en: string; name_ar: string;
  summary_en: string | null; summary_ar: string | null; sort_order: number;
  verification: Verification; source_url: string;
};

export const DEPARTMENTS: SeedDepartment[] = [
  { id: "dept-cs", slug: "computer-science", code: "CS", name_en: "Computer Science", name_ar: "علوم الحاسب",
    summary_en: null, summary_ar: null, sort_order: 1, verification: "verified", source_url: FCIT_URL },
  { id: "dept-ai", slug: "artificial-intelligence", code: "AI", name_en: "Artificial Intelligence", name_ar: "الذكاء الاصطناعي",
    summary_en: null, summary_ar: null, sort_order: 2, verification: "verified", source_url: FCIT_URL },
  { id: "dept-is", slug: "information-systems", code: "IS", name_en: "Information Systems", name_ar: "نظم المعلومات",
    summary_en: null, summary_ar: null, sort_order: 3, verification: "verified", source_url: FCIT_URL },
  { id: "dept-di", slug: "digital-information", code: "DI", name_en: "Digital Information", name_ar: "المعلومات الرقمية",
    summary_en: null, summary_ar: null, sort_order: 4, verification: "verified", source_url: FCIT_URL },
];

export type SeedProgram = {
  id: string; slug: string; department_id: string | null; degree_level: "bachelor" | "diploma" | "master" | "phd";
  name_en: string; name_ar: string; summary_en: string; summary_ar: string;
  description_en: string; description_ar: string;
  credit_hours: number | null; duration_years: number | null; language_of_instruction: string;
  tracks: { en: string; ar: string }[]; career_paths: { en: string; ar: string }[];
  verification: Verification; source_url: string;
};

export const PROGRAMS: SeedProgram[] = [
  {
    id: "prog-bsc-cit",
    slug: "bsc-computers-information-technology",
    department_id: null,
    degree_level: "bachelor",
    name_en: "Bachelor of Science in Computers & Information Technology",
    name_ar: "بكالوريوس العلوم في الحاسبات وتكنولوجيا المعلومات",
    summary_en: "An English-taught bachelor's programme of 145 credit hours combining core computing, specialisation and elective courses with practical training from the early levels.",
    summary_ar: "برنامج بكالوريوس يُدرَّس باللغة الإنجليزية بإجمالي 145 ساعة معتمدة، يجمع بين مقررات الحوسبة الأساسية ومقررات التخصص والمقررات الاختيارية مع تدريب عملي منذ المستويات الأولى.",
    description_en: "The programme is structured around university requirements, core computing courses (programming, databases and networks), specialisation courses (artificial intelligence, cybersecurity and data science) and electives. Students take part in hands-on labs, coding projects, internships and industry collaborations under academic supervision.",
    description_ar: "يتكوّن البرنامج من متطلبات الجامعة، ومقررات الحوسبة الأساسية (البرمجة وقواعد البيانات والشبكات)، ومقررات التخصص (الذكاء الاصطناعي والأمن السيبراني وعلم البيانات)، والمقررات الاختيارية. ويشارك الطلاب في المعامل التطبيقية ومشروعات البرمجة والتدريب الميداني والتعاون مع الصناعة تحت إشراف أكاديمي.",
    credit_hours: 145,
    duration_years: null,
    language_of_instruction: "English",
    tracks: [
      { en: "Artificial Intelligence", ar: "الذكاء الاصطناعي" },
      { en: "Cybersecurity", ar: "الأمن السيبراني" },
      { en: "Data Science", ar: "علم البيانات" },
    ],
    career_paths: [
      { en: "Software development", ar: "تطوير البرمجيات" },
      { en: "Data science and AI", ar: "علم البيانات والذكاء الاصطناعي" },
      { en: "Cybersecurity", ar: "الأمن السيبراني" },
      { en: "IT administration", ar: "إدارة تكنولوجيا المعلومات" },
      { en: "Cloud and DevOps", ar: "الحوسبة السحابية وDevOps" },
      { en: "UI/UX and multimedia", ar: "تصميم واجهات وتجربة المستخدم والوسائط المتعددة" },
      { en: "International technology careers", ar: "العمل في شركات التكنولوجيا الدولية" },
    ],
    verification: "verified",
    source_url: FCIT_URL,
  },
];

export type PageSection =
  | { kind: "list"; title_en: string; title_ar: string; items: { en: string; ar: string }[] }
  | { kind: "statement"; title_en: string; title_ar: string; body_en: string; body_ar: string };

export type SeedPage = {
  id: string; slug: string; title_en: string; title_ar: string;
  summary_en: string | null; summary_ar: string | null;
  body_en: string | null; body_ar: string | null;
  sections: PageSection[];
  hero_image_url: string | null;
  verification: Verification; source_url: string | null;
};

const VISION: PageSection = {
  kind: "statement", title_en: "Vision", title_ar: "الرؤية",
  body_en: "To prepare highly qualified IT graduates capable of innovation and global competitiveness.",
  body_ar: "إعداد خريجين متميزين في تكنولوجيا المعلومات قادرين على الابتكار والمنافسة عالمياً.",
};
const MISSION: PageSection = {
  kind: "statement", title_en: "Mission", title_ar: "الرسالة",
  body_en: "To graduate competent professionals who combine technical knowledge, practical skills and ethical values to serve the digital society.",
  body_ar: "تخريج كوادر مهنية كفؤة تجمع بين المعرفة التقنية والمهارات العملية والقيم الأخلاقية لخدمة المجتمع الرقمي.",
};
const GOALS: PageSection = {
  kind: "list", title_en: "Strategic objectives", title_ar: "الأهداف الاستراتيجية",
  items: [
    { en: "Build IT education around competencies", ar: "بناء تعليم تكنولوجيا المعلومات على أساس الجدارات" },
    { en: "Strengthen industry partnerships", ar: "تعزيز الشراكات مع الصناعة" },
    { en: "Promote research, artificial intelligence and innovation", ar: "دعم البحث العلمي والذكاء الاصطناعي والابتكار" },
    { en: "Support digital transformation", ar: "دعم التحول الرقمي" },
  ],
};

const PENDING_BODY_EN = "This section is awaiting official content from the Faculty. It will be published after administrative approval.";
const PENDING_BODY_AR = "هذا القسم بانتظار المحتوى الرسمي من الكلية، وسيُنشر بعد اعتماده إدارياً.";

export const PAGES: SeedPage[] = [
  {
    id: "page-about", slug: "about",
    title_en: "About the Faculty", title_ar: "عن الكلية",
    summary_en: "The Faculty of Computers and Information Technology at Innovation University prepares future IT innovators through competency-based, English-taught education in computer science, artificial intelligence, information systems and digital information.",
    summary_ar: "تُعِد كلية الحاسبات وتكنولوجيا المعلومات بجامعة الإبتكار مبتكري المستقبل في تكنولوجيا المعلومات من خلال تعليم قائم على الجدارات يُدرَّس باللغة الإنجليزية في علوم الحاسب والذكاء الاصطناعي ونظم المعلومات والمعلومات الرقمية.",
    body_en: "Instruction is delivered in English and aligned with Egypt Vision 2030. Students gain strong practical training through laboratories, coding projects, internships and industry collaborations, with early exposure to real projects under academic supervision.",
    body_ar: "تُقدَّم الدراسة باللغة الإنجليزية بما يتوافق مع رؤية مصر 2030. ويحصل الطلاب على تدريب عملي قوي من خلال المعامل ومشروعات البرمجة والتدريب الميداني والتعاون مع الصناعة، مع انخراط مبكر في مشروعات حقيقية تحت إشراف أكاديمي.",
    sections: [VISION, MISSION, GOALS],
    hero_image_url: "/campus/faculty-hero.jpg",
    verification: "verified", source_url: FCIT_URL,
  },
  {
    id: "page-vision", slug: "vision-mission",
    title_en: "Vision, Mission & Objectives", title_ar: "الرؤية والرسالة والأهداف",
    summary_en: "The Faculty's guiding statements as published by Innovation University.",
    summary_ar: "التوجهات الحاكمة للكلية كما نشرتها جامعة الإبتكار.",
    body_en: null, body_ar: null,
    sections: [VISION, MISSION, GOALS],
    hero_image_url: "/campus/vision.jpg",
    verification: "verified", source_url: FCIT_URL,
  },
  {
    id: "page-identity", slug: "identity",
    title_en: "Faculty Identity", title_ar: "هوية الكلية",
    summary_en: null, summary_ar: null,
    body_en: PENDING_BODY_EN, body_ar: PENDING_BODY_AR,
    sections: [], hero_image_url: "/campus/faculty-students.jpg",
    verification: "pending_approval", source_url: null,
  },
  {
    id: "page-dean", slug: "dean-message",
    title_en: "Dean's Message", title_ar: "كلمة العميد",
    summary_en: null, summary_ar: null,
    body_en: "The Dean's welcome message is awaiting approval by the Dean's office and will be published here once approved.",
    body_ar: "كلمة العميد الترحيبية بانتظار اعتماد مكتب العميد، وستُنشر هنا فور اعتمادها.",
    sections: [], hero_image_url: null,
    verification: "pending_approval", source_url: DEAN_URL,
  },
  {
    id: "page-leadership", slug: "leadership",
    title_en: "Faculty Council & Academic Leadership", title_ar: "مجلس الكلية والقيادات الأكاديمية",
    summary_en: null, summary_ar: null,
    body_en: "The composition of the Faculty Council is awaiting official confirmation.",
    body_ar: "تشكيل مجلس الكلية بانتظار التأكيد الرسمي.",
    sections: [], hero_image_url: null,
    verification: "pending_approval", source_url: null,
  },
  {
    id: "page-undergraduate", slug: "undergraduate",
    title_en: "Undergraduate Study", title_ar: "الدراسة الجامعية",
    summary_en: "One English-taught bachelor's programme with specialisation courses in artificial intelligence, cybersecurity and data science.",
    summary_ar: "برنامج بكالوريوس واحد يُدرَّس باللغة الإنجليزية، مع مقررات تخصصية في الذكاء الاصطناعي والأمن السيبراني وعلم البيانات.",
    body_en: "Admission requirements are published by Innovation University's admissions office.",
    body_ar: "تنشر إدارة القبول بجامعة الإبتكار شروط القبول.",
    sections: [], hero_image_url: "/campus/faculty-students.jpg",
    verification: "verified", source_url: FCIT_URL,
  },
  {
    id: "page-research", slug: "research",
    title_en: "Research & Publications", title_ar: "البحث العلمي والمنشورات",
    summary_en: "Promoting research, artificial intelligence and innovation is one of the Faculty's strategic objectives.",
    summary_ar: "يُعد دعم البحث العلمي والذكاء الاصطناعي والابتكار أحد الأهداف الاستراتيجية للكلية.",
    body_en: PENDING_BODY_EN, body_ar: PENDING_BODY_AR,
    sections: [], hero_image_url: "/campus/innovation-hub.jpg",
    verification: "pending_approval", source_url: FCIT_URL,
  },
  {
    id: "page-labs", slug: "laboratories",
    title_en: "Laboratories & Facilities", title_ar: "المعامل والتجهيزات",
    summary_en: "Practical training through hands-on laboratories starts at the early levels of study.",
    summary_ar: "يبدأ التدريب العملي في المعامل التطبيقية منذ المستويات الأولى من الدراسة.",
    body_en: "The list of laboratories and their equipment is awaiting official confirmation.",
    body_ar: "قائمة المعامل وتجهيزاتها بانتظار التأكيد الرسمي.",
    sections: [], hero_image_url: "/campus/faculty-lab.jpg",
    verification: "pending_approval", source_url: FCIT_URL,
  },
  {
    id: "page-activities", slug: "student-activities",
    title_en: "Student Activities", title_ar: "الأنشطة الطلابية",
    summary_en: null, summary_ar: null,
    body_en: PENDING_BODY_EN, body_ar: PENDING_BODY_AR,
    sections: [], hero_image_url: "/campus/community.jpg",
    verification: "pending_approval", source_url: null,
  },
  {
    id: "page-quality", slug: "quality-assurance",
    title_en: "Quality Assurance", title_ar: "ضمان الجودة",
    summary_en: null, summary_ar: null,
    body_en: "Information about the Faculty's quality assurance unit and accreditation status is awaiting official approval. No accreditation status is claimed on this website until it is confirmed.",
    body_ar: "معلومات وحدة ضمان الجودة بالكلية وحالة الاعتماد بانتظار الاعتماد الرسمي، ولا يُعلن هذا الموقع عن أي حالة اعتماد قبل تأكيدها.",
    sections: [], hero_image_url: null,
    verification: "pending_approval", source_url: null,
  },
];

export type SeedFacultyProfile = {
  id: string; full_name_en: string; full_name_ar: string;
  academic_rank: "professor"; position_en: string; position_ar: string;
  research_interests_en: string; research_interests_ar: string;
  bio_en: string; bio_ar: string; is_leadership: boolean; sort_order: number;
  verification: Verification; source_url: string;
};

export const LEADERSHIP: SeedFacultyProfile[] = [
  {
    id: "fp-dean",
    full_name_en: "Prof. Lamiaa A. Elrefaei",
    full_name_ar: "أ.د. لمياء الرفاعي",
    academic_rank: "professor",
    position_en: "Dean, Faculty of Computers and Information Technology",
    position_ar: "عميد كلية الحاسبات وتكنولوجيا المعلومات",
    research_interests_en: "Computer vision, multimedia security, wireless and nano networks, computational intelligence and artificial intelligence.",
    research_interests_ar: "الرؤية الحاسوبية، وأمن الوسائط المتعددة، والشبكات اللاسلكية والنانوية، والذكاء الحسابي، والذكاء الاصطناعي.",
    bio_en: "Professor of Computer Engineering at the Faculty of Engineering at Shoubra, Benha University, where she rose from demonstrator to full professor and led the IT unit. She previously served at King Abdulaziz University in Jeddah, has been a certified reviewer for Egypt's National Authority for Quality Assurance and Accreditation of Education (NAQAAE) since 2023, and serves on editorial boards of engineering journals.",
    bio_ar: "أستاذ هندسة الحاسبات بكلية الهندسة بشبرا – جامعة بنها، حيث تدرجت من معيدة حتى درجة الأستاذية وأدارت وحدة تكنولوجيا المعلومات. عملت سابقاً بجامعة الملك عبد العزيز بجدة، وهي مراجِعة معتمدة لدى الهيئة القومية لضمان جودة التعليم والاعتماد منذ عام 2023، وعضو في هيئات تحرير مجلات هندسية.",
    is_leadership: true,
    sort_order: 1,
    verification: "verified",
    source_url: DEAN_URL,
  },
];

export type SeedSetting = {
  key: string; group_key: string; value_en: string | null; value_ar: string | null;
  verification: Verification; source_url: string | null;
};

export const SITE_SETTINGS: SeedSetting[] = [
  { key: "site.faculty_name", group_key: "identity", value_en: "Faculty of Computers and Information Technology", value_ar: "كلية الحاسبات وتكنولوجيا المعلومات", verification: "verified", source_url: FCIT_URL },
  { key: "site.university_name", group_key: "identity", value_en: "Innovation University", value_ar: "جامعة الإبتكار", verification: "verified", source_url: IU_URL },
  { key: "site.tagline", group_key: "identity", value_en: "Preparing future IT innovators", value_ar: "نُعِد مبتكري المستقبل في تكنولوجيا المعلومات", verification: "verified", source_url: FCIT_URL },
  { key: "site.university_url", group_key: "identity", value_en: "https://iu.edu.eg", value_ar: "https://iu.edu.eg", verification: "verified", source_url: IU_URL },
  { key: "contact.hotline", group_key: "contact", value_en: "16856", value_ar: "16856", verification: "verified", source_url: IU_URL },
  { key: "contact.address", group_key: "contact",
    value_en: "Masr El Noor Street, in front of the electric train and bus terminals, 10th of Ramadan City, Egypt",
    value_ar: "شارع مصر النور، أمام محطة القطار الكهربائي ومحطة الأتوبيس، مدينة العاشر من رمضان، مصر",
    verification: "verified", source_url: IU_URL },
  { key: "contact.email", group_key: "contact", value_en: null, value_ar: null, verification: "pending_approval", source_url: null },
  { key: "contact.map_url", group_key: "contact", value_en: "https://www.google.com/maps/search/?api=1&query=Innovation+University+10th+of+Ramadan", value_ar: null, verification: "pending_approval", source_url: null },
  { key: "social.facebook", group_key: "social", value_en: "https://www.facebook.com/profile.php?id=100093019686747", value_ar: null, verification: "verified", source_url: IU_URL },
  { key: "social.instagram", group_key: "social", value_en: "https://www.instagram.com/Innovation_un", value_ar: null, verification: "verified", source_url: IU_URL },
  { key: "social.youtube", group_key: "social", value_en: "https://www.youtube.com/@InnovationUniversity1", value_ar: null, verification: "verified", source_url: IU_URL },
  { key: "social.tiktok", group_key: "social", value_en: "https://www.tiktok.com/@innovationuni", value_ar: null, verification: "verified", source_url: IU_URL },
  { key: "external.lms", group_key: "external", value_en: "https://lms.iu.edu.eg/", value_ar: null, verification: "pending_approval", source_url: null },
  { key: "external.sis", group_key: "external", value_en: "https://sis.iu.edu.eg/", value_ar: null, verification: "pending_approval", source_url: null },
  { key: "footer.about", group_key: "footer",
    value_en: "The Faculty of Computers and Information Technology at Innovation University — competency-based, English-taught IT education in 10th of Ramadan City.",
    value_ar: "كلية الحاسبات وتكنولوجيا المعلومات بجامعة الإبتكار — تعليم في تكنولوجيا المعلومات قائم على الجدارات ويُدرَّس باللغة الإنجليزية في مدينة العاشر من رمضان.",
    verification: "verified", source_url: FCIT_URL },
];

export type SeedHeroSlide = {
  id: string; title_en: string; title_ar: string; subtitle_en: string; subtitle_ar: string;
  image_url: string; image_alt_en: string; image_alt_ar: string;
  cta_label_en: string; cta_label_ar: string; cta_href: string; sort_order: number;
};

export const HERO_SLIDES: SeedHeroSlide[] = [
  {
    id: "hero-1",
    title_en: "Preparing future IT innovators",
    title_ar: "نُعِد مبتكري المستقبل في تكنولوجيا المعلومات",
    subtitle_en: "Competency-based, English-taught education in computer science, artificial intelligence, information systems and digital information.",
    subtitle_ar: "تعليم قائم على الجدارات يُدرَّس باللغة الإنجليزية في علوم الحاسب والذكاء الاصطناعي ونظم المعلومات والمعلومات الرقمية.",
    image_url: "/campus/faculty-hero.jpg",
    image_alt_en: "Students at the Faculty of Computers and Information Technology",
    image_alt_ar: "طلاب كلية الحاسبات وتكنولوجيا المعلومات",
    cta_label_en: "Explore the programme", cta_label_ar: "تعرّف على البرنامج",
    cta_href: "/academic/programmes", sort_order: 1,
  },
];

export type SeedNavItem = { id: string; menu: "header" | "footer" | "quick_links"; parent_id: string | null; label_en: string; label_ar: string; href: string; is_external: boolean; sort_order: number };

export const NAVIGATION: SeedNavItem[] = [
  // Main navigation (V3.2). The header renders these with the Academic mega-menu.
  { id: "nav-home", menu: "header", parent_id: null, label_en: "Home", label_ar: "الرئيسية", href: "/", is_external: false, sort_order: 1 },
  { id: "nav-identity", menu: "header", parent_id: null, label_en: "Faculty Identity", label_ar: "هوية الكلية", href: "/faculty-identity", is_external: false, sort_order: 2 },
  { id: "nav-dean", menu: "header", parent_id: null, label_en: "Dean's Message", label_ar: "كلمة العميد", href: "/dean-message", is_external: false, sort_order: 3 },
  { id: "nav-leadership", menu: "header", parent_id: null, label_en: "Faculty Council & Leadership", label_ar: "مجلس الكلية والقيادات", href: "/leadership", is_external: false, sort_order: 4 },
  { id: "nav-academic", menu: "header", parent_id: null, label_en: "Academic", label_ar: "الشؤون الأكاديمية", href: "/academic", is_external: false, sort_order: 5 },
  { id: "nav-ac-programmes", menu: "header", parent_id: "nav-academic", label_en: "Academic Programmes", label_ar: "البرامج الأكاديمية", href: "/academic/programmes", is_external: false, sort_order: 1 },
  { id: "nav-ac-departments", menu: "header", parent_id: "nav-academic", label_en: "Departments", label_ar: "الأقسام العلمية", href: "/academic/departments", is_external: false, sort_order: 2 },
  { id: "nav-ac-faculty", menu: "header", parent_id: "nav-academic", label_en: "Faculty Members", label_ar: "أعضاء هيئة التدريس", href: "/academic/faculty", is_external: false, sort_order: 3 },
  { id: "nav-ac-labs", menu: "header", parent_id: "nav-academic", label_en: "Laboratories", label_ar: "المعامل", href: "/academic/laboratories", is_external: false, sort_order: 4 },
  { id: "nav-ac-plans", menu: "header", parent_id: "nav-academic", label_en: "Study Plans", label_ar: "الخطط الدراسية", href: "/academic/study-plans", is_external: false, sort_order: 5 },
  { id: "nav-ac-regulations", menu: "header", parent_id: "nav-academic", label_en: "Academic Regulations — Download", label_ar: "اللائحة الأكاديمية — تحميل", href: "/academic/regulations", is_external: false, sort_order: 6 },
  { id: "nav-research", menu: "header", parent_id: null, label_en: "Research", label_ar: "البحث العلمي", href: "/research", is_external: false, sort_order: 6 },
  { id: "nav-units", menu: "header", parent_id: null, label_en: "Units & Centres", label_ar: "الوحدات والمراكز", href: "/units-and-centres", is_external: false, sort_order: 7 },
  // The groups of src/lib/units.ts, then the quality assurance page.
  { id: "nav-un-quality", menu: "header", parent_id: "nav-units", label_en: "Quality & planning", label_ar: "الجودة والتخطيط", href: "/units-and-centres?group=quality", is_external: false, sort_order: 1 },
  { id: "nav-un-students", menu: "header", parent_id: "nav-units", label_en: "Students & graduates", label_ar: "الطلاب والخريجون", href: "/units-and-centres?group=students", is_external: false, sort_order: 2 },
  { id: "nav-un-community", menu: "header", parent_id: "nav-units", label_en: "Innovation & community", label_ar: "الابتكار وخدمة المجتمع", href: "/units-and-centres?group=community", is_external: false, sort_order: 3 },
  { id: "nav-un-operations", menu: "header", parent_id: "nav-units", label_en: "Technology & safety", label_ar: "التقنية والسلامة", href: "/units-and-centres?group=operations", is_external: false, sort_order: 4 },
  { id: "nav-quality", menu: "header", parent_id: "nav-units", label_en: "Quality Assurance", label_ar: "ضمان الجودة", href: "/quality-assurance", is_external: false, sort_order: 5 },
  { id: "nav-partnerships", menu: "header", parent_id: null, label_en: "Partnerships", label_ar: "الشراكات", href: "/partnerships", is_external: false, sort_order: 8 },
  { id: "nav-news", menu: "header", parent_id: null, label_en: "News & Events", label_ar: "الأخبار والفعاليات", href: "/news", is_external: false, sort_order: 9 },
  { id: "nav-ne-news", menu: "header", parent_id: "nav-news", label_en: "News", label_ar: "الأخبار", href: "/news", is_external: false, sort_order: 1 },
  { id: "nav-ne-events", menu: "header", parent_id: "nav-news", label_en: "Events", label_ar: "الفعاليات", href: "/events", is_external: false, sort_order: 2 },
  { id: "nav-activities", menu: "header", parent_id: null, label_en: "Student Activities", label_ar: "الأنشطة الطلابية", href: "/student-activities", is_external: false, sort_order: 10 },
  { id: "nav-contact", menu: "header", parent_id: null, label_en: "Contact", label_ar: "اتصل بنا", href: "/contact", is_external: false, sort_order: 11 },
  { id: "ql-iu", menu: "quick_links", parent_id: null, label_en: "Innovation University", label_ar: "جامعة الإبتكار", href: "https://iu.edu.eg/", is_external: true, sort_order: 1 },
  { id: "ql-programs", menu: "quick_links", parent_id: null, label_en: "Academic programmes", label_ar: "البرامج الأكاديمية", href: "/academic/programmes", is_external: false, sort_order: 2 },
  { id: "ql-regulations", menu: "quick_links", parent_id: null, label_en: "Academic regulations", label_ar: "اللائحة الأكاديمية", href: "/academic/regulations", is_external: false, sort_order: 3 },
  { id: "ql-quality", menu: "quick_links", parent_id: null, label_en: "Quality assurance", label_ar: "ضمان الجودة", href: "/quality-assurance", is_external: false, sort_order: 4 },
  { id: "ql-login", menu: "quick_links", parent_id: null, label_en: "Sign in", label_ar: "تسجيل الدخول", href: "/login", is_external: false, sort_order: 5 },
  { id: "ql-contact", menu: "quick_links", parent_id: null, label_en: "Contact the Faculty", label_ar: "تواصل مع الكلية", href: "/contact", is_external: false, sort_order: 6 },
];

export const NEWS_CATEGORIES = [
  { id: "cat-faculty", slug: "faculty-news", name_en: "Faculty news", name_ar: "أخبار الكلية", sort_order: 1 },
  { id: "cat-research", slug: "research", name_en: "Research", name_ar: "البحث العلمي", sort_order: 2 },
  { id: "cat-students", slug: "students", name_en: "Students", name_ar: "الطلاب", sort_order: 3 },
  { id: "cat-events", slug: "events", name_en: "Events", name_ar: "فعاليات", sort_order: 4 },
];

export const ACADEMIC_YEARS = [
  { id: "2025-2026", starts_on: "2025-09-01", ends_on: "2026-08-31", is_current: false },
  { id: "2026-2027", starts_on: "2026-09-01", ends_on: "2027-08-31", is_current: true },
];
