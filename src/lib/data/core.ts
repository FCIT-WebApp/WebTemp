import { L, type LText, type StatusKey } from "../i18n-core";

/* ============ Institution ============ */

export const institution = {
  name: L("Innovation University", "جامعة الإبتكار"),
  shortName: "IU",
  faculty: L(
    "Faculty of Computers and Information Technology",
    "كلية الحاسبات وتكنولوجيا المعلومات"
  ),
  established: 2008,
  dean: L("Prof. Dr. Lamiaa El-Refaai", "أ.د. لمياء الرفاعي"),
  deanTitle: L("Dean of the Faculty of Computers and Information Technology", "عميد كلية الحاسبات وتكنولوجيا المعلومات"),
  address: L(
    "Masr El Noor Street, in front of the electric train and bus terminal, 10th of Ramadan City",
    "شارع مصر النور، أمام محطة القطار الكهربائي ومحطة الأتوبيس، مدينة العاشر من رمضان"
  ),
  email: "fcit@demo.invalid",
  phone: "+20 2 2710 4400",
  hotline: "16648",
  website: "iu.edu.eg",
};
export const deansMessage = {
  title: L("Dean's Message", "كلمة العميد"),
  dean: institution.dean,
  photo: "/campus/faculty-hero.jpg",
  greeting: L(
    "Dear students, esteemed colleagues, and friends of the faculty,",
    "أعزائي الطلاب، زملائي الأفاضل، وأصدقاء الكلية الكرام،"
  ),
  paragraphs: [
    L(
      "It is my pleasure to welcome you to the Faculty of Computers and Information Technology at Innovation University. Our faculty stands at the heart of Egypt's digital transformation — a place where scientific depth meets hands-on practice, and where every student is prepared not only to join the technology industry, but to lead it.",
      "يسعدني أن أرحب بكم في كلية الحاسبات وتكنولوجيا المعلومات بجامعة الإبتكار. تقف كليتنا في قلب التحول الرقمي في مصر — مكان يلتقي فيه العمق العلمي بالتطبيق العملي، ويُعد فيه كل طالب ليس فقط للانضمام إلى صناعة التكنولوجيا، بل لقيادتها."
    ),
    L(
      "Our English-taught programs in Computer Science, Artificial Intelligence, Information Systems and Digital Information combine rigorous curricula with laboratory work, industry projects and internships from the very first years. With 145 credit hours of study, our graduates leave with a portfolio, not just a transcript.",
      "برامجنا التي تُدرَّس باللغة الإنجليزية في علوم الحاسب والذكاء الاصطناعي ونظم المعلومات والمعلومات الرقمية تجمع بين مناهج دقيقة والعمل المخبري ومشاريع الصناعة والتدريب العملي منذ السنوات الأولى. وعلى مدى 145 ساعة معتمدة من الدراسة، يتخرج طلابنا ومعهم معرض أعمال حقيقي، لا كشف درجات فقط."
    ),
    L(
      "This digital platform reflects our vision: one integrated ecosystem that connects our public identity, quality assurance, scientific research and student services. I invite you to explore it — and to visit us on campus to see innovation in action.",
      "تعكس هذه المنصة الرقمية رؤيتنا: منظومة واحدة متكاملة تربط هويتنا العلنية وضمان الجودة والبحث العلمي والخدمات الطلابية. أدعوكم لاستكشافها — ولزيارتنا في الحرم الجامعي لتروا الابتكار على أرض الواقع."
    ),
  ],
  closing: L("Prof. Dr. Lamiaa El-Refaai", "أ.د. لمياء الرفاعي"),
  closingTitle: institution.deanTitle,
};

export const leadership = [
  {
    name: L("Prof. Dr. Lamiaa El-Refaai", "أ.د. لمياء الرفاعي"),
    role: L("Dean", "العميد"),
    focus: L("Overall leadership and strategic direction", "القيادة العامة والتوجه الاستراتيجي"),
  },
  {
    name: L("Prof. Dr. Sarah Ibrahim Abdel-Rahman", "أ.د. سارة إبراهيم عبد الرحمن"),
    role: L("Vice Dean for Academic Affairs", "وكيل الكلية لشؤون التعليم والطلاب"),
    focus: L("Undergraduate programs and student affairs", "البرامج الجامعية وشؤون الطلاب"),
  },
  {
    name: L("Prof. Dr. Tarek Nabil Hamdi", "أ.د. طارق نبيل حمدي"),
    role: L("Vice Dean for Postgraduate Studies & Research", "وكيل الكلية للدراسات العليا والبحوث"),
    focus: L("Postgraduate programs and scientific research", "الدراسات العليا والبحوث العلمية"),
  },
  {
    name: L("Dr. Hoda Samir Fahmy", "د. هدى سمير فهمي"),
    role: L("Vice Dean for Community Service", "وكيل الكلية لخدمة المجتمع"),
    focus: L("Industry partnerships and community engagement", "شراكات الصناعة وخدمة المجتمع"),
  },
  {
    name: L("Dr. Khaled Omar Saleh", "د. خالد عمر صالح"),
    role: L("Quality Assurance & Accreditation Manager", "مدير ضمان الجودة والاعتماد"),
    focus: L("Accreditation, quality audits and strategic planning", "الاعتماد ومراجعات الجودة والتخطيط الاستراتيجي"),
  },
];

/* ============ Departments ============ */

export type Department = {
  id: string;
  code: string;
  name: LText;
  nameFull: LText;
  chair: LText;
  staff: number;
  students: number;
  programs: number;
  labs: number;
  focus: LText;
  color: string;
};

export const departments: Department[] = [
  {
    id: "cs",
    code: "CS",
    name: L("Computer Science", "علوم الحاسب"),
    nameFull: L("Department of Computer Science", "قسم علوم الحاسب"),
    chair: L("Prof. Dr. Ahmed El-Sayed Hassan", "أ.د. أحمد السيد حسن"),
    staff: 19,
    students: 515,
    programs: 3,
    labs: 3,
    focus: L(
      "Algorithms, software engineering, high-performance computing and theoretical foundations.",
      "الخوارزميات وهندسة البرمجيات والحوسبة عالية الأداء والأسس النظرية."
    ),
    color: "#17365D",
  },
  {
    id: "is",
    code: "IS",
    name: L("Information Systems", "نظم المعلومات"),
    nameFull: L("Department of Information Systems", "قسم نظم المعلومات"),
    chair: L("Assoc. Prof. Dr. Mona Adly Zaki", "أ.د. منى عدلي زكي"),
    staff: 15,
    students: 372,
    programs: 1,
    labs: 2,
    focus: L(
      "Enterprise systems, business analytics, digital transformation and IT governance.",
      "نظم المؤسسات وتحليلات الأعمال والتحول الرقمي وحوكمة تقنية المعلومات."
    ),
    color: "#246B8E",
  },
  {
    id: "ai",
    code: "AI",
    name: L("Artificial Intelligence", "الذكاء الاصطناعي"),
    nameFull: L("Department of Artificial Intelligence", "قسم الذكاء الاصطناعي"),
    chair: L("Assoc. Prof. Dr. Youssef Tawfik Kamal", "أ.د. يوسف توفيق كمال"),
    staff: 14,
    students: 332,
    programs: 2,
    labs: 2,
    focus: L(
      "Machine learning, natural language processing, computer vision and knowledge engineering.",
      "تعلم الآلة ومعالجة اللغات الطبيعية والرؤية الحاسوبية وهندسة المعرفة."
    ),
    color: "#26966D",
  },
  {
    id: "csy",
    code: "CSY",
    name: L("Cybersecurity", "الأمن السيبراني"),
    nameFull: L("Department of Cybersecurity", "قسم الأمن السيبراني"),
    chair: L("Assoc. Prof. Dr. Nadia Medhat Rashed", "أ.د. نادية مدحت راشد"),
    staff: 12,
    students: 241,
    programs: 1,
    labs: 2,
    focus: L(
      "Network security, cryptography, digital forensics and cyber defense operations.",
      "أمن الشبكات والتشفير والأدلة الجنائية الرقمية وعمليات الدفاع السيبراني."
    ),
    color: "#D99A35",
  },
  {
    id: "ds",
    code: "DS",
    name: L("Data Science", "علم البيانات"),
    nameFull: L("Department of Data Science", "قسم علم البيانات"),
    chair: L("Dr. Hazem Fawzi Abdel-Latif", "د. حازم فوزي عبد اللطيف"),
    staff: 8,
    students: 230,
    programs: 1,
    labs: 1,
    focus: L(
      "Data mining, big data technologies, statistical learning and data visualization.",
      "تنقيب البيانات وتقنيات البيانات الضخمة والتعلم الإحصائي والتصوير البياني."
    ),
    color: "#C74B50",
  },
];

/* ============ Programs ============ */

export type Program = {
  id: string;
  name: LText;
  degree: LText;
  dep: string;
  students: number;
  credits: number;
  years: number;
  established: number;
  accredited: boolean;
  description: LText;
};

export const programs: Program[] = [
  {
    id: "bsc-cs",
    name: L("BSc Computer Science", "بكالوريوس علوم الحاسب"),
    degree: L("Bachelor", "بكالوريوس"),
    dep: "cs",
    students: 480,
    credits: 144,
    years: 4,
    established: 2009,
    accredited: true,
    description: L(
      "A rigorous program covering algorithms, software engineering, operating systems and intelligent computing.",
      "برنامج متكامل يغطي الخوارزميات وهندسة البرمجيات ونظم التشغيل والحوسبة الذكية."
    ),
  },
  {
    id: "bsc-is",
    name: L("BSc Information Systems", "بكالوريوس نظم المعلومات"),
    degree: L("Bachelor", "بكالوريوس"),
    dep: "is",
    students: 350,
    credits: 132,
    years: 4,
    established: 2010,
    accredited: true,
    description: L(
      "Bridges business and technology: enterprise architecture, analytics and IT project management.",
      "يربط بين الأعمال والتقنية: هندسة المؤسسات والتحليلات وإدارة مشاريع تقنية المعلومات."
    ),
  },
  {
    id: "bsc-ai",
    name: L("BSc Artificial Intelligence", "بكالوريوس الذكاء الاصطناعي"),
    degree: L("Bachelor", "بكالوريوس"),
    dep: "ai",
    students: 290,
    credits: 144,
    years: 4,
    established: 2019,
    accredited: true,
    description: L(
      "Specialized track in machine learning, deep learning, NLP and intelligent agents.",
      "مسار متخصص في تعلم الآلة والتعلم العميق ومعالجة اللغة والوكلاء الأذكياء."
    ),
  },
  {
    id: "bsc-csy",
    name: L("BSc Cybersecurity", "بكالوريوس الأمن السيبراني"),
    degree: L("Bachelor", "بكالوريوس"),
    dep: "csy",
    students: 210,
    credits: 138,
    years: 4,
    established: 2021,
    accredited: true,
    description: L(
      "Hands-on program in offensive and defensive security, forensics and governance.",
      "برنامج عملي في الأمن الهجومي والدفاعي والأدلة الرقمية والحوكمة."
    ),
  },
  {
    id: "bsc-ds",
    name: L("BSc Data Science", "بكالوريوس علم البيانات"),
    degree: L("Bachelor", "بكالوريوس"),
    dep: "ds",
    students: 180,
    credits: 138,
    years: 4,
    established: 2022,
    accredited: false,
    description: L(
      "Interdisciplinary program combining statistics, computing and domain applications.",
      "برنامج متعدد التخصصات يجمع الإحصاء والحوسبة والتطبيقات المتخصصة."
    ),
  },
  {
    id: "msc-cs",
    name: L("MSc Computer Science", "ماجستير علوم الحاسب"),
    degree: L("Master", "ماجستير"),
    dep: "cs",
    students: 85,
    credits: 42,
    years: 2,
    established: 2014,
    accredited: true,
    description: L(
      "Advanced coursework and thesis in computing research areas.",
      "دراسات متقدمة ورسالة علمية في مجالات أبحاث الحوسبة."
    ),
  },
  {
    id: "msc-ai",
    name: L("MSc Artificial Intelligence", "ماجستير الذكاء الاصطناعي"),
    degree: L("Master", "ماجستير"),
    dep: "ai",
    students: 60,
    credits: 42,
    years: 2,
    established: 2021,
    accredited: true,
    description: L(
      "Research-intensive master's in machine intelligence and applications.",
      "ماجستير بحثي في الذكاء الآلي وتطبيقاته."
    ),
  },
  {
    id: "phd-cs",
    name: L("PhD Computer Science", "دكتوراه علوم الحاسب"),
    degree: L("Doctorate", "دكتوراه"),
    dep: "cs",
    students: 35,
    credits: 60,
    years: 3,
    established: 2016,
    accredited: true,
    description: L(
      "Doctoral program producing original research with international publication standards.",
      "برنامج دكتوراه ينتج بحوثاً أصلية بمعايير نشر دولية."
    ),
  },
];

/* ============ Executive KPIs ============ */

export const kpis = {
  students: 1690,
  academicStaff: 68,
  adminStaff: 24,
  programs: 8,
  departments: 5,
  researchProjects: 24,
  papersThisYear: 47,
  qualityCompliance: 84,
  strategicCompletion: 68,
};

export const publicationsTrend = [
  { year: "2019", papers: 18, citations: 96 },
  { year: "2020", papers: 22, citations: 141 },
  { year: "2021", papers: 26, citations: 205 },
  { year: "2022", papers: 31, citations: 288 },
  { year: "2023", papers: 36, citations: 402 },
  { year: "2024", papers: 39, citations: 551 },
  { year: "2025", papers: 43, citations: 718 },
  { year: "2026", papers: 47, citations: 874 },
];

export const enrollmentTrend = [
  { year: "21/22", students: 1210, newIntake: 295 },
  { year: "22/23", students: 1340, newIntake: 318 },
  { year: "23/24", students: 1465, newIntake: 341 },
  { year: "24/25", students: 1560, newIntake: 364 },
  { year: "25/26", students: 1635, newIntake: 372 },
  { year: "26/27", students: 1690, newIntake: 385 },
];

export const staffByRank: { rank: LText; count: number }[] = [
  { rank: L("Professor", "أستاذ"), count: 8 },
  { rank: L("Associate Prof.", "أستاذ مشارك"), count: 14 },
  { rank: L("Assistant Prof.", "أستاذ مساعد"), count: 26 },
  { rank: L("Lecturer", "مدرس"), count: 12 },
  { rank: L("Teaching Assistant", "معيد"), count: 8 },
];

/* ============ Dashboard feed ============ */

export type Announcement = {
  id: string;
  title: LText;
  body: LText;
  date: string;
  tag: LText;
  priority?: "high" | "normal";
};

export const announcements: Announcement[] = [
  {
    id: "a1",
    title: L("Accreditation visit scheduled for March 2027", "زيارة الاعتماد مقررة في مارس 2027"),
    body: L(
      "The National Council review panel will conduct the institutional accreditation field visit on 8–10 March 2027. All evidence files must be finalized by 20 February.",
      "ستنظم لجنة المراجعة بالمجلس القومي زيارة ميدانية للاعتماد المؤسسي خلال 8–10 مارس 2027. يجب إتمام ملفات الأدلة قبل 20 فبراير."
    ),
    date: "2026-11-18",
    tag: L("Accreditation", "الاعتماد"),
    priority: "high",
  },
  {
    id: "a2",
    title: L("Fall 2026 midterm exam timetable published", "إعلان جدول امتحانات منتصف خريف 2026"),
    body: L(
      "Midterm examinations run 30 November – 4 December. Students can download hall assignments from the SIS portal.",
      "تُعقد امتحانات منتصف الفصل من 30 نوفمبر إلى 4 ديسمبر. يمكن للطلاب تحميل توزيع اللجان من بوابة السجلات."
    ),
    date: "2026-11-15",
    tag: L("Exams", "الامتحانات"),
  },
  {
    id: "a3",
    title: L("IUJCIT now accepting submissions for Vol. 8 Issue 1", "المجلة تقبل أبحاث المجلد 8 العدد 1"),
    body: L(
      "The faculty scientific journal welcomes original research papers in computing and IT until 15 January 2027.",
      "تستقبل مجلة الكلية أبحاثاً أصلية في الحاسبات وتقنية المعلومات حتى 15 يناير 2027."
    ),
    date: "2026-11-10",
    tag: L("Research", "البحث العلمي"),
  },
  {
    id: "a4",
    title: L("AI Research Lab inauguration ceremony", "حفل افتتاح معمل أبحاث الذكاء الاصطناعي"),
    body: L(
      "The newly equipped AI Research Lab (C4-012) will be inaugurated on 1 December with a showcase of student projects.",
      "يُفتتح معمل أبحاث الذكاء الاصطناعي الجديد (C4-012) في 1 ديسمبر مع عرض لمشاريع الطلاب."
    ),
    date: "2026-11-08",
    tag: L("Events", "فعاليات"),
  },
];

export type EventItem = {
  id: string;
  title: LText;
  date: string;
  time: LText;
  location: LText;
  kind: LText;
};

export const events: EventItem[] = [
  {
    id: "e1",
    title: L("Quality Committee monthly meeting", "الاجتماع الشهري للجنة الجودة"),
    date: "2026-11-25",
    time: L("10:00 – 11:30", "10:00 – 11:30"),
    location: L("Conference Room C4-201", "قاعة الاجتماعات C4-201"),
    kind: L("Committee", "لجنة"),
  },
  {
    id: "e2",
    title: L("Strategic plan progress review", "مراجعة تقدم الخطة الاستراتيجية"),
    date: "2026-11-27",
    time: L("12:00 – 14:00", "12:00 – 14:00"),
    location: L("Dean's Office", "مكتب العميد"),
    kind: L("Governance", "حوكمة"),
  },
  {
    id: "e3",
    title: L("AI Lab inauguration & project showcase", "افتتاح معمل الذكاء الاصطناعي ومعرض المشاريع"),
    date: "2026-12-01",
    time: L("11:00 – 13:00", "11:00 – 13:00"),
    location: L("Lab C4-012", "معمل C4-012"),
    kind: L("Event", "فعالية"),
  },
  {
    id: "e4",
    title: L("Workshop: Research publishing in Q1 venues", "ورشة: النشر في الدوريات المرموقة"),
    date: "2026-12-04",
    time: L("09:30 – 12:00", "09:30 – 12:00"),
    location: L("Hall B", "قاعة B"),
    kind: L("Workshop", "ورشة"),
  },
  {
    id: "e5",
    title: L("Midterm examinations begin", "بدء امتحانات منتصف الفصل"),
    date: "2026-11-30",
    time: L("All day", "طوال اليوم"),
    location: L("Exam Halls A–D", "لجان الامتحان A–D"),
    kind: L("Exams", "امتحانات"),
  },
];

export type AlertItem = {
  id: string;
  level: "danger" | "warning" | "info";
  message: LText;
  action: { label: LText; portal: string; page: string };
};

export const alerts: AlertItem[] = [
  {
    id: "al1",
    level: "danger",
    message: L(
      "6 evidence documents for Standard 5 are pending review — 12 days to accreditation deadline.",
      "6 وثائق أدلة للمعيار 5 بانتظار المراجعة — 12 يوماً حتى موعد الاعتماد."
    ),
    action: { label: L("Open evidence", "فتح الأدلة"), portal: "quality", page: "evidence" },
  },
  {
    id: "al2",
    level: "warning",
    message: L(
      "Course evaluation survey closes in 3 days — response rate is 61% (target 75%).",
      "استبيان تقييم المقررات يُغلق خلال 3 أيام — معدل الاستجابة 61% (المستهدف 75%)."
    ),
    action: { label: L("Open surveys", "فتح الاستبيانات"), portal: "surveys", page: "analytics" },
  },
  {
    id: "al3",
    level: "info",
    message: L(
      "Network maintenance in Labs building scheduled Friday 6:00–9:00 AM.",
      "صيانة الشبكة بمبنى المعامل الجمعة من 6:00 إلى 9:00 صباحاً."
    ),
    action: { label: L("View plan", "عرض الخطة"), portal: "labs", page: "maintenance" },
  },
];

export type ApprovalItem = {
  id: string;
  title: LText;
  requester: LText;
  type: LText;
  waiting: LText;
  status: StatusKey;
};

export const pendingApprovals: ApprovalItem[] = [
  {
    id: "ap1",
    title: L("Conference travel funding — ICE-AI 2027, Dubai", "تمويل سفر مؤتمر ICE-AI 2027 دبي"),
    requester: L("Dr. Karim Ashraf", "د. كريم أشرف"),
    type: L("Research", "بحثية"),
    waiting: L("3 days", "3 أيام"),
    status: "pending",
  },
  {
    id: "ap2",
    title: L("New elective: CS 425 Federated Learning", "مقرر اختياري جديد: CS 425 التعلم الفيدرالي"),
    requester: L("CS Department", "قسم علوم الحاسب"),
    type: L("Academic", "أكاديمية"),
    waiting: L("1 day", "يوم واحد"),
    status: "pending",
  },
  {
    id: "ap3",
    title: L("Lab upgrade — 40 GPU workstations", "تطوير معمل — 40 محطة عمل رسومية"),
    requester: L("AI Department", "قسم الذكاء الاصطناعي"),
    type: L("Facilities", "تجهيزات"),
    waiting: L("5 days", "5 أيام"),
    status: "under_review",
  },
  {
    id: "ap4",
    title: L("Graduate assistantship renewal — 12 students", "تجديد إعانات الدراسات العليا — 12 طالباً"),
    requester: L("Graduate Studies", "الدراسات العليا"),
    type: L("Administrative", "إدارية"),
    waiting: L("2 days", "يومان"),
    status: "pending",
  },
];

export type ActivityItem = {
  id: string;
  actor: LText;
  action: LText;
  target: LText;
  time: LText;
};

export const recentActivities: ActivityItem[] = [
  {
    id: "ac1",
    actor: L("Dr. Khaled Omar", "د. خالد عمر"),
    action: L("uploaded evidence for", "رفع دليلاً لـ"),
    target: L("Standard 3.2 — Student Support", "المعيار 3.2 — دعم الطلاب"),
    time: L("25 min ago", "قبل 25 دقيقة"),
  },
  {
    id: "ac2",
    actor: L("Assoc. Prof. Mona Zaki", "أ.د. منى زكي"),
    action: L("approved request", "اعتمدت طلب"),
    target: L("REQ-2026-0142", "REQ-2026-0142"),
    time: L("1 hour ago", "قبل ساعة"),
  },
  {
    id: "ac3",
    actor: L("Dr. Youssef Tawfik", "د. يوسف توفيق"),
    action: L("published course materials for", "نشر مواد دراسية لـ"),
    target: L("AI 310 Machine Learning", "AI 310 تعلم الآلة"),
    time: L("2 hours ago", "قبل ساعتين"),
  },
  {
    id: "ac4",
    actor: L("Quality Office", "مكتب الجودة"),
    action: L("updated KPI actuals for", "حدّث القيم الفعلية لمؤشرات"),
    target: L("Goal 2 — Research & Innovation", "الهدف 2 — البحث والابتكار"),
    time: L("4 hours ago", "قبل 4 ساعات"),
  },
  {
    id: "ac5",
    actor: L("Eng. Salma Nabil", "م. سلمى نبيل"),
    action: L("closed maintenance ticket", "أغلقت تذكرة صيانة"),
    target: L("LAB-104 projectors", "LAB-104 أجهزة العرض"),
    time: L("Yesterday", "أمس"),
  },
  {
    id: "ac6",
    actor: L("Prof. Sarah Ibrahim", "أ.د. سارة إبراهيم"),
    action: L("published announcement", "نشرت إعلاناً"),
    target: L("Midterm exam timetable", "جدول امتحانات منتصف الفصل"),
    time: L("Yesterday", "أمس"),
  },
];

export type DocItem = {
  id: string;
  name: LText;
  kind: string;
  date: string;
  size: string;
  by: LText;
};

export const recentDocuments: DocItem[] = [
  {
    id: "d1",
    name: L("Self-Study Report 2026 — Chapter 4 (Draft)", "تقرير الدراسة الذاتية 2026 — الفصل الرابع (مسودة)"),
    kind: "DOCX",
    date: "2026-11-19",
    size: "2.4 MB",
    by: L("Self-Study Committee", "لجنة الدراسة الذاتية"),
  },
  {
    id: "d2",
    name: L("Strategic Plan 2025–2030 — Q4 Progress Report", "الخطة الاستراتيجية 2025–2030 — تقرير الربع الرابع"),
    kind: "PDF",
    date: "2026-11-17",
    size: "5.1 MB",
    by: L("Quality Office", "مكتب الجودة"),
  },
  {
    id: "d3",
    name: L("Student Enrollment Statistics 2026/2027", "إحصائيات القيد الطلابي 2026/2027"),
    kind: "XLSX",
    date: "2026-11-14",
    size: "860 KB",
    by: L("Admissions Unit", "وحدة القبول"),
  },
  {
    id: "d4",
    name: L("IUJCIT Vol. 7 Issue 3 — Published", "مجلة الجامعة مج 7 ع 3 — منشور"),
    kind: "PDF",
    date: "2026-10-28",
    size: "12.8 MB",
    by: L("Editorial Board", "هيئة التحرير"),
  },
];

export const quickAccess: { id: string; label: LText; sub: LText; portal: string; page: string }[] = [
  { id: "q1", label: L("Submit a Request", "تقديم طلب"), sub: L("Electronic forms", "نماذج إلكترونية"), portal: "forms", page: "submit" },
  { id: "q2", label: L("Quality Dashboard", "لوحة الجودة"), sub: L("Compliance & KPIs", "الالتزام والمؤشرات"), portal: "quality", page: "dashboard" },
  { id: "q3", label: L("Staff Directory", "دليل التدريس"), sub: L("68 members", "68 عضواً"), portal: "staff", page: "directory" },
  { id: "q4", label: L("Course Catalog", "دليل المقررات"), sub: L("148 courses", "148 مقرراً"), portal: "regulations", page: "catalog" },
  { id: "q5", label: L("Survey Analytics", "تحليلات الاستبيانات"), sub: L("Fall 2026 results", "نتائج خريف 2026"), portal: "surveys", page: "analytics" },
  { id: "q6", label: L("Executive Reports", "التقارير التنفيذية"), sub: L("Faculty performance", "أداء الكلية"), portal: "reports", page: "overview" },
];

/* ============ News & partnerships (College Portal) ============ */

export type NewsItem = {
  id: string;
  title: LText;
  excerpt: LText;
  date: string;
  category: LText;
  readTime: string;
};

export const news: NewsItem[] = [
  {
    id: "n1",
    title: L("FCIT team wins first place at the national AI Hackathon", "فريق الكلية يحصد المركز الأول في الهاكاثون الوطني للذكاء الاصطناعي"),
    excerpt: L(
      "A team of five students developed an Arabic sign-language translation system using computer vision, beating 42 university teams.",
      "فريق من خمسة طلاب طور نظاماً لترجمة لغة الإشارة العربية بالرؤية الحاسوبية متفوقاً على 42 فريقاً جامعياً."
    ),
    date: "2026-11-12",
    category: L("Student Achievement", "إنجاز طلابي"),
    readTime: "3 min",
  },
  {
    id: "n2",
    title: L("Faculty signs MoU with Nile Tech for joint research lab", "الكيلة توقع مذكرة تفاهم مع نايل تك لمعمل بحثي مشترك"),
    excerpt: L(
      "The agreement includes 10 funded research projects, internships for 60 students annually and shared GPU infrastructure.",
      "تتضمن الاتفاقية 10 مشاريع بحثية ممولة وتدريباً لـ 60 طالباً سنوياً وبنية حوسبة رسومية مشتركة."
    ),
    date: "2026-11-05",
    category: L("Partnerships", "شراكات"),
    readTime: "4 min",
  },
  {
    id: "n3",
    title: L("BSc Data Science program granted initial accreditation", "حصول برنامج بكالوريوس علم البيانات على الاعتماد المبدئي"),
    excerpt: L(
      "The National Council granted initial accreditation following the curriculum review visit, with full accreditation expected in 2027.",
      "منح المجلس القومي الاعتماد المبدئي عقب زيارة مراجعة المنهج، ويُتوقع الاعتماد الكامل في 2027."
    ),
    date: "2026-10-22",
    category: L("Accreditation", "الاعتماد"),
    readTime: "3 min",
  },
  {
    id: "n4",
    title: L("Two faculty papers accepted at a top-tier AI conference", "قبول بحثين لأعضاء هيئة التدريس في مؤتمر ذكاء اصطناعي من الفئة الأولى"),
    excerpt: L(
      "Papers on efficient Arabic language models and federated learning for healthcare were accepted in an 8% acceptance-rate track.",
      "قُبلت أوراق عن نماذج اللغة العربية الفعالة والتعلم الفيدرالي للرعاية الصحية ضمن مسار نسبة قبوله 8%."
    ),
    date: "2026-10-15",
    category: L("Research", "البحث العلمي"),
    readTime: "2 min",
  },
];

export type Partner = {
  id: string;
  name: LText;
  field: LText;
  kind: LText;
  since: number;
};

export const partners: Partner[] = [
  { id: "p1", name: L("Nile Tech Group", "مجموعة نايل تك"), field: L("Software & Cloud", "البرمجيات والحوسبة السحابية"), kind: L("Research & Internships", "أبحاث وتدريب"), since: 2021 },
  { id: "p2", name: L("Delta Bank", "بنك الدلتا"), field: L("FinTech & Security", "التقنية المالية والأمن"), kind: L("Capstone Projects", "مشاريع تخرج"), since: 2022 },
  { id: "p3", name: L("Ministry of Digital Economy", "وزارة الاقتصاد الرقمي"), field: L("Government Digitalization", "التحول الرقمي الحكومي"), kind: L("Consulting & Training", "استشارات وتدريب"), since: 2020 },
  { id: "p4", name: L("Cairo Health Systems", "أنظمة القاهرة الصحية"), field: L("Health Informatics", "المعلوماتية الصحية"), kind: L("Joint Research Lab", "معمل بحثي مشترك"), since: 2023 },
  { id: "p5", name: L("Silicon Wadi Semiconductors", "سيليكون وادي لأشباه الموصلات"), field: L("Hardware & Embedded", "العتاد والأنظمة المدمجة"), kind: L("Scholarships", "منح دراسية"), since: 2024 },
];

export const facilities = [
  {
    id: "f1",
    name: L("Artificial Intelligence Research Lab", "معمل أبحاث الذكاء الاصطناعي"),
    room: "C4-012",
    area: L("180 m²", "180 م²"),
    features: L("8 GPU servers, robot arm, sensor testbed", "8 خوادم رسومية، ذراع روبوت، منصة مستشعرات"),
  },
  {
    id: "f2",
    name: L("Cybersecurity Operations Lab", "معمل عمليات الأمن السيبراني"),
    room: "C4-115",
    area: L("150 m²", "150 م²"),
    features: L("SOC environment, sandbox network, forensics kits", "بيئة عمليات أمنية، شبكة معزولة، أدوات أدلة جنائية"),
  },
  {
    id: "f3",
    name: L("Networking & Systems Lab", "معمل الشبكات والنظم"),
    room: "C4-117",
    area: L("140 m²", "140 م²"),
    features: L("Routers/switches rack, 30 workstations", "حزم موجّهات ومبدّلات، 30 محطة عمل"),
  },
  {
    id: "f4",
    name: L("Data Science Studio", "استوديو علم البيانات"),
    room: "C4-210",
    area: L("120 m²", "120 م²"),
    features: L("Visualization wall, analytics cluster", "شاشة عرض ضخمة، عنقود تحليلات"),
  },
  {
    id: "f5",
    name: L("General Computing Labs (3)", "معامل الحوسبة العامة (3)"),
    room: "C4-001/002/003",
    area: L("360 m²", "360 م²"),
    features: L("150 PCs, smart boards, dual displays", "150 حاسباً، سبورات ذكية، شاشتان لكل محطة"),
  },
  {
    id: "f6",
    name: L("Innovation & Entrepreneurship Hub", "مركز الابتكار وريادة الأعمال"),
    room: "C4-100",
    area: L("220 m²", "220 م²"),
    features: L("Co-working space, maker corner, pitch stage", "مساحة عمل مشتركة، ركن تصنيع، مسرح عرض"),
  },
];

export const visionMission = {
  vision: L(
    "To be a leading faculty of computing in the region, recognized for graduating innovators who transform society through technology.",
    "أن تكون الكلية رائدة في علوم الحاسب على مستوى المنطقة، معترفاً لها بتخريج مبتكرين يغيّرون المجتمع بالتقنية."
  ),
  mission: L(
    "To advance computing knowledge through high-quality education, impactful research and enduring partnerships with industry and community, within an environment of integrity and continuous improvement.",
    "الارتقاء بمعرفة الحوسبة عبر تعليم عالي الجودة وبحوث مؤثرة وشراكات مستدامة مع الصناعة والمجتمع في بيئة من النزاهة والتحسين المستمر."
  ),
  values: [
    L("Academic Integrity", "النزاهة الأكاديمية"),
    L("Excellence & Innovation", "التميز والابتكار"),
    L("Community Engagement", "خدمة المجتمع"),
    L("Lifelong Learning", "التعلم المستمر"),
    L("Diversity & Inclusion", "التنوع والشمول"),
    L("Transparency & Accountability", "الشفافية والمساءلة"),
  ],
  strategicObjectives: [
    L("Launch 2 new interdisciplinary programs by 2028", "إطلاق برنامجين متعددي التخصصات بحلول 2028"),
    L("Reach 90% graduate employment within six months", "الوصول إلى توظيف 90% من الخريجين خلال ستة أشهر"),
    L("Publish 120 research papers annually by 2030", "نشر 120 بحثاً سنوياً بحلول 2030"),
    L("Achieve full institutional accreditation with distinction", "الحصول على الاعتماد المؤسسي الكامل بامتياز"),
    L("Digitalize 100% of faculty services", "رقمنة 100% من خدمات الكلية"),
    L("Establish 3 international academic partnerships", "إقامة 3 شراكات أكاديمية دولية"),
  ],
};

