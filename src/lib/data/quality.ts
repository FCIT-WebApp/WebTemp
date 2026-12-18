import { L, type LText, type StatusKey } from "../i18n-core";

/* ============ A. Accreditation Standards ============ */

export type SubStandard = {
  code: string;
  title: LText;
  indicators: LText[];
  evidenceCount: number;
  responsible: LText;
  completion: number;
};

export type MainStandard = {
  id: string;
  code: string;
  title: LText;
  description: LText;
  subs: SubStandard[];
  completion: number;
  /** Institutional (NAQAAE LAR) vs programmatic (program-specific) accreditation. */
  track?: "institutional" | "program";
};

const sub = (
  code: string,
  en: string, ar: string,
  indEn: string[], indAr: string[],
  evidenceCount: number,
  respEn: string, respAr: string,
  completion: number
): SubStandard => ({
  code,
  title: L(en, ar),
  indicators: indEn.map((x, i) => L(x, indAr[i])),
  evidenceCount,
  responsible: L(respEn, respAr),
  completion,
});

export const standards: MainStandard[] = [
  {
    id: "s1",
    code: "STD-1",
    title: L("Strategic Planning & Governance", "التخطيط الاستراتيجي والحوكمة"),
    description: L(
      "Institutional direction, leadership effectiveness, planning and governance structures.",
      "التوجه المؤسسي وفاعلية القيادة وهياكل التخطيط والحوكمة."
    ),
    completion: 92,
    subs: [
      sub("1.1", "Mission, vision and institutional values", "الرسالة والرؤية والقيم المؤسسية",
        ["Mission published and periodically reviewed", "Strategic objectives derived from mission"],
        ["الرسالة منشورة وتُراجع دورياً", "الأهداف الاستراتيجية مشتقة من الرسالة"],
        14, "Quality Manager", "مدير الجودة", 100),
      sub("1.2", "Strategic planning and deployment", "التخطيط الاستراتيجي ونشره",
        ["Approved 2025–2030 plan", "Annual operational plans aligned"],
        ["خطة معتمدة 2025–2030", "خطط تشغيلية سنوية متوائمة"],
        18, "Strategic Planning Committee", "لجنة التخطيط الاستراتيجي", 88),
      sub("1.3", "Governance, leadership and accountability", "الحوكمة والقيادة والمساءلة",
        ["Deanships with defined mandates", "Regular council minutes documented"],
        ["وكالات بمهام محددة", "محاضر مجالس منتظمة موثقة"],
        11, "Dean's Office", "مكتب العميد", 90),
    ],
  },
  {
    id: "s2",
    code: "STD-2",
    title: L("Teaching & Learning", "التعليم والتعلم"),
    description: L(
      "Quality of programs, curricula, delivery modes and learning assessment.",
      "جودة البرامج والمناهج وأساليب التدريس وتقييم التعلم."
    ),
    completion: 86,
    subs: [
      sub("2.1", "Program design and curriculum review", "تصميم البرامج ومراجعة المناهج",
        ["Annual curriculum review cycles", "Employer input documented"],
        ["دورات مراجعة سنوية للمناهج", "مدخلات أصحاب العمل موثقة"],
        22, "Vice Dean — Academic Affairs", "وكيل الكلية لشؤون التعليم", 92),
      sub("2.2", "Teaching delivery and innovation", "التدريس والابتكار في التوصيل",
        ["LMS adoption across courses", "Classroom observation reports"],
        ["اعتماد نظام إدارة التعلم في المقررات", "تقارير الزيارات الصفية"],
        16, "Departments' Heads", "رؤساء الأقسام", 85),
      sub("2.3", "Learning outcomes assessment", "تقييم مخرجات التعلم",
        ["Direct and indirect measures applied", "Results feed course improvement"],
        ["تطبيق مقاييس مباشرة وغير مباشرة", "النتائج تغذي تحسين المقررات"],
        19, "Assessment Unit", "وحدة القياس والتقييم", 82),
    ],
  },
  {
    id: "s3",
    code: "STD-3",
    title: L("Students", "الطلاب"),
    description: L(
      "Admission, student support, activities, and progression to graduation.",
      "القبول ودعم الطلاب والأنشطة والتقدم نحو التخرج."
    ),
    completion: 81,
    subs: [
      sub("3.1", "Admission and registration services", "خدمات القبول والتسجيل",
        ["Clear published criteria", "Average registration cycle under 3 days"],
        ["معايير منشورة وواضحة", "متوسط دورة التسجيل أقل من 3 أيام"],
        12, "Student Affairs", "شؤون الطلاب", 90),
      sub("3.2", "Academic and personal support", "الدعم الأكاديمي والشخصي",
        ["Advising load 1:40", "Counselling sessions logged"],
        ["نسبة إرشاد 1:40", "جلسات الإرشاد مسجلة"],
        15, "Advising Center", "مركز الإرشاد", 78),
      sub("3.3", "Student activities and engagement", "الأنشطة الطلابية والمشاركة",
        ["18 registered clubs", "Participation rate 46%"],
        ["18 نادياً مسجلاً", "معدل المشاركة 46%"],
        9, "Student Activities Coordinator", "منسق الأنشطة الطلابية", 74),
    ],
  },
  {
    id: "s4",
    code: "STD-4",
    title: L("Scientific Research", "البحث العلمي"),
    description: L(
      "Research productivity, funding, ethics and postgraduate research training.",
      "الإنتاجية البحثية والتمويل والأخلاقيات والتدريب البحثي للدراسات العليا."
    ),
    completion: 79,
    subs: [
      sub("4.1", "Research output and impact", "الإنتاج البحثي والأثر",
        ["47 papers in 2026", "Citations growth 21% YoY"],
        ["47 بحثاً في 2026", "نمو الاستشهادات 21% سنوياً"],
        13, "Vice Dean — Research", "وكيل الكلية للبحوث", 84),
      sub("4.2", "Research funding and projects", "تمويل البحث والمشاريع",
        ["24 active funded projects", "EGP 28.5M total funding"],
        ["24 مشروعاً ممولاً نشطاً", "إجمالي تمويل 28.5 مليون ج.م"],
        10, "Research Office", "مكتب البحوث", 76),
      sub("4.3", "Research ethics and integrity", "أخلاقيات البحث والنزاهة",
        ["IRB operational", "Ethics training completion 92%"],
        ["لجنة أخلاقيات بحثية عاملة", "إتمام التدريب الأخلاقي 92%"],
        6, "Research Ethics Committee", "لجنة أخلاقيات البحث", 80),
    ],
  },
  {
    id: "s5",
    code: "STD-5",
    title: L("Community Engagement & Partnerships", "خدمة المجتمع والشراكات"),
    description: L(
      "Industry collaboration, community services and societal impact.",
      "التعاون مع الصناعة وخدمات المجتمع والأثر المجتمعي."
    ),
    completion: 72,
    subs: [
      sub("5.1", "Industry partnerships", "شراكات الصناعة",
        ["12 active MoUs", "60+ internship placements/year"],
        ["12 مذكرة تفاهم سارية", "أكثر من 60 فرصة تدريب سنوياً"],
        8, "Vice Dean — Community Service", "وكيل الكلية لخدمة المجتمع", 75),
      sub("5.2", "Community programs and outreach", "برامج المجتمع والتوعية",
        ["Digital literacy for 800 citizens", "4 school outreach events"],
        ["محاصنة رقمية لـ 800 مواطن", "4 فعاليات مدارس"],
        7, "Community Engagement Office", "مكتب خدمة المجتمع", 68),
    ],
  },
  {
    id: "s6",
    code: "STD-6",
    title: L("Facilities & Resources", "التجهيزات والموارد"),
    description: L(
      "Learning spaces, laboratories, IT infrastructure and learning resources.",
      "قاعات التدريس والمعامل وبنية المعلومات ومصادر التعلم."
    ),
    completion: 88,
    subs: [
      sub("6.1", "Laboratories and computing infrastructure", "المعامل وبنية الحوسبة",
        ["10 labs, 480 workstations", "98.2% lab availability"],
        ["10 معامل، 480 محطة عمل", "جاهزية المعامل 98.2%"],
        12, "Labs Director", "مدير المعامل", 92),
      sub("6.2", "Library and digital resources", "المكتبة والمصادر الرقمية",
        ["62k e-titles", "Database usage +34%"],
        ["62 ألف عنوان إلكتروني", "استخدام قواعد البيانات +34%"],
        9, "Library Director", "مدير المكتبة", 84),
    ],
  },
  {
    id: "s7",
    code: "STD-7",
    title: L("Quality Assurance & Improvement", "ضمان الجودة والتحسين"),
    description: L(
      "Internal quality systems, program review, surveys and closing the loop.",
      "أنظمة الجودة الداخلية ومراجعة البرامج والاستبيانات وإغلاق حلقة التحسين."
    ),
    completion: 85,
    subs: [
      sub("7.1", "Internal quality assurance system", "نظام ضمان الجودة الداخلي",
        ["Annual program reviews completed", "Course files audited each term"],
        ["إتمام المراجعات السنوية للبرامج", "تدقيق ملفات المقررات كل فصل"],
        16, "Quality Center", "مركز الجودة", 90),
      sub("7.2", "Surveys and stakeholder feedback", "الاستبيانات وآراء أصحاب المصلحة",
        ["5 survey types running", "Results analyzed and published"],
        ["5 أنواع استبيانات جارية", "تحليل النتائج ونشرها"],
        11, "Surveys Coordinator", "منسق الاستبيانات", 82),
      sub("7.3", "Continuous improvement loop", "حلقة التحسين المستمر",
        ["Corrective actions tracked to closure", "Improvement plans for weaknesses"],
        ["متابعة الإجراءات التصحيحية حتى الإغلاق", "خطط تحسين لنقاط الضعف"],
        8, "Quality Manager", "مدير الجودة", 84),
    ],
  },
  {
    id: "s8",
    code: "STD-8",
    title: L("Institutional Integrity & Ethics", "النزاهة والأخلاقيات المؤسسية"),
    description: L(
      "Academic integrity policies, transparency and complaint handling.",
      "سياسات النزاهة الأكاديمية والشفافية والتعامل مع الشكاوى."
    ),
    completion: 90,
    subs: [
      sub("8.1", "Academic integrity framework", "إطار النزاهة الأكاديمية",
        ["Honor code signed at admission", "Plagiarism screening in capstones"],
        ["ميثاق شرف عند القبول", "فحص الانتحال في مشاريع التخرج"],
        7, "Student Affairs", "شؤون الطلاب", 94),
      sub("8.2", "Transparency and complaint resolution", "الشفافية وحل الشكاوى",
        ["SLA: 5 working days", "Satisfaction with handling 87%"],
        ["اتفاقية خدمة: 5 أيام عمل", "الرضا عن المعالجة 87%"],
        6, "Grievance Committee", "لجنة التظلمات", 87),
    ],
  },
  /* ---- Programmatic accreditation standards (program-specific) ---- */
  {
    id: "ps1",
    code: "PS-1",
    title: L("Program Identity & Learning Outcomes — BSc CS", "هوية البرنامج ومخرجات التعلم — بكالوريوس علوم الحاسب"),
    description: L(
      "Programmatic standards for the BSc Computer Science program: outcomes, curriculum and assessment.",
      "معايير برنامجية لبكالوريوس علوم الحاسب: المخرجات والمنهج والتقييم."
    ),
    track: "program",
    completion: 86,
    subs: [
      sub("P1.1", "Program learning outcomes alignment", "توافق مخرجات تعلم البرنامج",
        ["ABET-style outcomes mapped to every course"],
        ["مخرجات بنمط ABET مربوطة بكل مقرر"],
        9, "Program Committee — CS", "لجنة برنامج علوم الحاسب", 90),
      sub("P1.2", "Curriculum currency and coverage", "حداثة المنهج وتغطيته",
        ["AI and security threads in 2026 plan"],
        ["مسارا الذكاء الاصطناعي والأمن في خطة 2026"],
        7, "CS Department", "قسم علوم الحاسب", 84),
    ],
  },
  {
    id: "ps2",
    code: "PS-2",
    title: L("Program Faculty & Resources — BSc CS", "هيئة تدريس البرنامج وموارده — بكالوريوس علوم الحاسب"),
    description: L(
      "Faculty sufficiency, qualifications and program-dedicated facilities.",
      "كفاية هيئة التدريس ومؤهلاتها والتجهيزات المخصصة للبرنامج."
    ),
    track: "program",
    completion: 81,
    subs: [
      sub("P2.1", "Faculty sufficiency and qualifications", "كفاية الأعضاء ومؤهلاتهم",
        ["Student:faculty ratio 18:1", "86% PhD holders"],
        ["نسبة الطلاب للأعضاء 18:1", "86% حاملو الدكتوراه"],
        5, "Dean's Office", "مكتب العميد", 82),
      sub("P2.2", "Program-dedicated laboratories", "المعامل المخصصة للبرنامج",
        ["4 CS-exclusive labs refreshed 2025"],
        ["4 معامل مخصصة جددت 2025"],
        6, "Labs Director", "مدير المعامل", 80),
    ],
  },
];

export const standardsSummary = {
  overall: 84,
  totalSubs: standards.reduce((a, s) => a + s.subs.length, 0),
  completeSubs: 13,
  onTrackSubs: 6,
  laggingSubs: 2,
};

/* ============ B. Strategic Plan ============ */

export type StrategicKPI = {
  name: LText;
  unit: LText;
  baseline: string;
  target: string;
  actual: string;
  progress: number;
};

export type Initiative = {
  name: LText;
  year: string;
  owner: LText;
  status: StatusKey;
  progress: number;
};

export type StrategicGoal = {
  id: string;
  title: LText;
  description: LText;
  objectives: LText[];
  kpis: StrategicKPI[];
  initiatives: Initiative[];
  completion: number;
  color: string;
};

export const strategicGoals: StrategicGoal[] = [
  {
    id: "g1",
    title: L("Academic Excellence", "التميز الأكاديمي"),
    description: L(
      "Deliver future-ready accredited programs with strong learning outcomes.",
      "تقديم برامج معتمدة مواكبة للمستقبل بمخرجات تعلم قوية."
    ),
    objectives: [
      L("Redesign 60% of courses around project-based learning", "إعادة تصميم 60% من المقررات حول التعلم بالمشروعات"),
      L("Launch BSc Data Science with full accreditation", "إطلاق بكالوريوس علم البيانات باعتماد كامل"),
      L("Raise course-evaluation teaching score above 4.3/5", "رفع درجة التدريس في تقييم المقررات فوق 4.3/5"),
    ],
    kpis: [
      { name: L("Programs with full accreditation", "برامج باعتماد كامل"), unit: L("programs", "برنامج"), baseline: "6", target: "8", actual: "7", progress: 88 },
      { name: L("Graduate employment (6 months)", "توظيف الخريجين (6 أشهر)"), unit: L("%", "%"), baseline: "68", target: "90", actual: "79", progress: 50 },
      { name: L("Student satisfaction index", "مؤشر رضا الطلاب"), unit: L("/5", "/5"), baseline: "3.9", target: "4.5", actual: "4.2", progress: 71 },
    ],
    initiatives: [
      { name: L("Project-based learning transformation", "تحول التعلم بالمشروعات"), year: "2026", owner: L("Vice Dean — Academic", "وكيل التعليم"), status: "in_progress", progress: 64 },
      { name: L("Curriculum AI integration track", "مسار دمج الذكاء الاصطناعي في المناهج"), year: "2026", owner: L("CS Department", "قسم علوم الحاسب"), status: "in_progress", progress: 55 },
      { name: L("Data Science program accreditation", "اعتماد برنامج علم البيانات"), year: "2027", owner: L("Quality Office", "مكتب الجودة"), status: "scheduled", progress: 30 },
    ],
    completion: 74,
    color: "#17365D",
  },
  {
    id: "g2",
    title: L("Research & Innovation", "البحث والابتكار"),
    description: L(
      "Grow impactful, funded research and an innovation ecosystem around computing.",
      "نمو بحوث ممولة مؤثرة ومنظومة ابتكار حول علوم الحاسب."
    ),
    objectives: [
      L("Reach 120 annual indexed publications by 2030", "الوصول إلى 120 منشوراً مفهرساً سنوياً بحلول 2030"),
      L("Attract EGP 50M cumulative external funding", "جذب 50 مليون ج.م تمويلاً خارجياً تراكمياً"),
      L("Establish an innovation hub with 15 startups incubated", "إنشاء حاضنة ابتكار تحتضن 15 شركة ناشئة"),
    ],
    kpis: [
      { name: L("Indexed publications / year", "منشورات مفهرسة سنوياً"), unit: L("papers", "بحث"), baseline: "36", target: "120", actual: "47", progress: 26 },
      { name: L("External research funding", "تمويل بحثي خارجي"), unit: L("EGP M", "مليون ج.م"), baseline: "9.8", target: "50", actual: "16.2", progress: 40 },
      { name: L("Startups incubated", "شركات ناشئة محتضنة"), unit: L("startup", "شركة"), baseline: "2", target: "15", actual: "6", progress: 31 },
    ],
    initiatives: [
      { name: L("Research incentive & buy-out scheme", "برنامج حوافز وإعفاء بحثي"), year: "2025", owner: L("Research Office", "مكتب البحوث"), status: "completed", progress: 100 },
      { name: L("IUJCIT international indexing", "فهرسة المجلة دولياً"), year: "2026", owner: L("Editorial Board", "هيئة التحرير"), status: "in_progress", progress: 70 },
      { name: L("Pre-accelerator for student startups", "تسريع أولي لشركات الطلاب"), year: "2026", owner: L("Innovation Hub", "مركز الابتكار"), status: "in_progress", progress: 48 },
    ],
    completion: 62,
    color: "#246B8E",
  },
  {
    id: "g3",
    title: L("Community & Industry Engagement", "خدمة المجتمع والصناعة"),
    description: L(
      "Deepen partnerships that create mutual value for students, industry and society.",
      "تعميق الشراكات التي تحقق قيمة متبادلة للطلاب والصناعة والمجتمع."
    ),
    objectives: [
      L("Sign 20 strategic industry agreements", "توقيع 20 اتفاقاً استراتيجياً مع الصناعة"),
      L("Provide 500 internship placements annually", "توفير 500 فرصة تدريب سنوياً"),
      L("Train 5,000 citizens in digital skills by 2030", "تدريب 5000 مواطن على المهارات الرقمية بحلول 2030"),
    ],
    kpis: [
      { name: L("Active MoUs", "مذكرات تفاهم سارية"), unit: L("MoU", "مذكرة"), baseline: "7", target: "20", actual: "12", progress: 62 },
      { name: L("Internship placements / year", "تدريبات سنوياً"), unit: L("placement", "تدريب"), baseline: "180", target: "500", actual: "312", progress: 40 },
      { name: L("Citizens trained (cumulative)", "مواطنون متدربون (تراكمي)"), unit: L("citizen", "مواطن"), baseline: "640", target: "5,000", actual: "1,830", progress: 27 },
    ],
    initiatives: [
      { name: L("Employer advisory boards per department", "مجالس أصحاب عمل للأقسام"), year: "2025", owner: L("Partnerships Office", "مكتب الشراكات"), status: "completed", progress: 100 },
      { name: L("Digital literacy caravans", "قوافل محاصنة رقمية"), year: "2026", owner: L("Community Office", "مكتب المجتمع"), status: "in_progress", progress: 58 },
    ],
    completion: 66,
    color: "#26966D",
  },
  {
    id: "g4",
    title: L("Digital Transformation", "التحول الرقمي"),
    description: L(
      "Digitalize all faculty services and decisions through integrated platforms.",
      "رقمنة جميع خدمات الكلية وقراراتها عبر منصات متكاملة."
    ),
    objectives: [
      L("Deploy the unified faculty digital platform", "نشر المنصة الرقمية الموحدة للكلية"),
      L("Integrate LMS, SIS and quality systems", "تكامل أنظمة التعلم والسجلات والجودة"),
      L("Achieve 90% paperless workflows", "تحقيق 90% سير عمل بلا ورق"),
    ],
    kpis: [
      { name: L("Services digitalized", "خدمات مرقمنة"), unit: L("%", "%"), baseline: "35", target: "100", actual: "78", progress: 78 },
      { name: L("Average service turnaround", "متوسط زمن الخدمة"), unit: L("days", "يوم"), baseline: "6.5", target: "2", actual: "3.4", progress: 72 },
      { name: L("Platform active users", "مستخدمو المنصة النشطون"), unit: L("% of community", "% من المجتمع"), baseline: "0", target: "95", actual: "81", progress: 81 },
    ],
    initiatives: [
      { name: L("This platform — FCIT Digital Ecosystem", "هذه المنصة — المنظومة الرقمية للكلية"), year: "2026", owner: L("IT Directorate", "مديرية تقنية المعلومات"), status: "in_progress", progress: 85 },
      { name: L("Document management & e-signatures", "إدارة الوثائق والتوقيعات الإلكترونية"), year: "2027", owner: L("IT Directorate", "مديرية تقنية المعلومات"), status: "scheduled", progress: 20 },
    ],
    completion: 71,
    color: "#D5AD61",
  },
  {
    id: "g5",
    title: L("Institutional Capacity", "القدرات المؤسسية"),
    description: L(
      "Attract, develop and retain excellent people and modern facilities.",
      "استقطاب وتطوير والاحتفاظ بالكفاءات وتجهيزات حديثة."
    ),
    objectives: [
      L("Raise PhD-qualified staff ratio to 80%", "رفع نسبة حملة الدكتوراه إلى 80%"),
      L("Complete labs upgrade master plan", "إتمام الخطة الرئيسية لتطوير المعامل"),
      L("Expand staff professional development to 40 hours/year", "توسيع التطوير المهني إلى 40 ساعة سنوياً"),
    ],
    kpis: [
      { name: L("PhD-qualified academic staff", "تدريس حملة الدكتوراه"), unit: L("%", "%"), baseline: "58", target: "80", actual: "69", progress: 59 },
      { name: L("Lab modernization", "تحديث المعامل"), unit: L("% of plan", "% من الخطة"), baseline: "40", target: "100", actual: "74", progress: 74 },
      { name: L("Staff development hours", "ساعات تطوير الموظفين"), unit: L("hours/yr", "ساعة/سنة"), baseline: "16", target: "40", actual: "28", progress: 48 },
    ],
    initiatives: [
      { name: L("Faculty development program", "برنامج تنمية أعضاء هيئة التدريس"), year: "2025", owner: L("HR Committee", "لجنة الموارد البشرية"), status: "in_progress", progress: 60 },
      { name: L("AI Research Lab build-out", "إنشاء معمل أبحاث الذكاء الاصطناعي"), year: "2026", owner: L("AI Department", "قسم الذكاء الاصطناعي"), status: "completed", progress: 100 },
    ],
    completion: 68,
    color: "#D99A35",
  },
];

export const strategicSummary = {
  overall: 68,
  period: "2025–2030",
  goals: 5,
  initiatives: 13,
  completedInitiatives: 3,
};

/* ============ C. Evidence Management ============ */

export type EvidenceDoc = {
  id: string;
  title: LText;
  standard: string;
  /** V3: structured link to a main standard record (collection id). */
  standardId?: string;
  /** V3: the specific sub-standard / criterion code this evidence supports. */
  criterion?: string;
  /** V3: institutional vs programmatic repository. */
  track?: "institutional" | "program";
  /** V3: uploaded file (data URL in demo mode, Supabase Storage path in production). */
  file?: string;
  description?: LText;
  category: LText;
  version: string;
  size: string;
  updated: string;
  status: StatusKey;
  committee: LText;
  kind: "PDF" | "DOCX" | "XLSX" | "PPTX" | "ZIP" | "IMAGE";
};

export const evidenceDocs: EvidenceDoc[] = [
  { id: "ev-01", title: L("Mission & Vision publications archive", "أرشيف منشورات الرسالة والرؤية"), standard: "1.1", category: L("Governance", "حوكمة"), version: "v3.0", size: "12.4 MB", updated: "2026-11-02", status: "approved", committee: L("Quality Committee", "لجنة الجودة"), kind: "PDF" },
  { id: "ev-02", title: L("Strategic Plan 2025–2030 approved copy", "نسخة معتمدة من الخطة الاستراتيجية 2025–2030"), standard: "1.2", category: L("Planning", "تخطيط"), version: "v2.1", size: "8.9 MB", updated: "2026-10-28", status: "approved", committee: L("Strategic Planning Committee", "لجنة التخطيط الاستراتيجي"), kind: "PDF" },
  { id: "ev-03", title: L("Faculty Council minutes (2024–2026)", "محاضر مجلس الكلية (2024–2026)"), standard: "1.3", category: L("Governance", "حوكمة"), version: "v1.8", size: "24.1 MB", updated: "2026-11-15", status: "approved", committee: L("Dean's Office", "مكتب العميد"), kind: "ZIP" },
  { id: "ev-04", title: L("Annual curriculum review reports 2025/2026", "تقارير المراجعة السنوية للمناهج 2025/2026"), standard: "2.1", category: L("Teaching & Learning", "التعليم والتعلم"), version: "v2.0", size: "15.6 MB", updated: "2026-09-20", status: "approved", committee: L("Departments", "الأقسام العلمية"), kind: "PDF" },
  { id: "ev-05", title: L("Classroom observation reports — Fall 2026", "تقارير الزيارات الصفية — خريف 2026"), standard: "2.2", category: L("Teaching & Learning", "التعليم والتعلم"), version: "v1.3", size: "4.2 MB", updated: "2026-11-10", status: "under_review", committee: L("Quality Committee", "لجنة الجودة"), kind: "DOCX" },
  { id: "ev-06", title: L("Learning outcomes assessment results 2025/26", "نتائج تقييم مخرجات التعلم 2025/26"), standard: "2.3", category: L("Assessment", "التقييم"), version: "v2.2", size: "6.8 MB", updated: "2026-10-05", status: "approved", committee: L("Assessment Unit", "وحدة القياس"), kind: "XLSX" },
  { id: "ev-07", title: L("Student advising session logs", "سجلات جلسات الإرشاد الأكاديمي"), standard: "3.2", category: L("Student Support", "دعم الطلاب"), version: "v1.5", size: "3.1 MB", updated: "2026-11-12", status: "under_review", committee: L("Advising Center", "مركز الإرشاد"), kind: "XLSX" },
  { id: "ev-08", title: L("Student activities portfolio 2025/2026", "ملف الأنشطة الطلابية 2025/2026"), standard: "3.3", category: L("Student Support", "دعم الطلاب"), version: "v1.2", size: "18.3 MB", updated: "2026-10-18", status: "draft", committee: L("Student Affairs", "شؤون الطلاب"), kind: "PPTX" },
  { id: "ev-09", title: L("Research output analytics report 2026", "تقرير تحليلات الإنتاج البحثي 2026"), standard: "4.1", category: L("Research", "البحث العلمي"), version: "v3.1", size: "9.4 MB", updated: "2026-11-08", status: "approved", committee: L("Research Office", "مكتب البحوث"), kind: "PDF" },
  { id: "ev-10", title: L("Funded projects portfolio & financials", "محفظة المشاريع الممولة والمالية"), standard: "4.2", category: L("Research", "البحث العلمي"), version: "v2.0", size: "5.7 MB", updated: "2026-11-01", status: "under_review", committee: L("Research Office", "مكتب البحوث"), kind: "XLSX" },
  { id: "ev-11", title: L("Industry MoUs and partnership files", "مذكرات التفاهم وملفات الشراكات"), standard: "5.1", category: L("Partnerships", "الشراكات"), version: "v1.6", size: "21.9 MB", updated: "2026-11-05", status: "under_review", committee: L("Partnerships Office", "مكتب الشراكات"), kind: "ZIP" },
  { id: "ev-12", title: L("Community outreach events documentation", "توثيق فعاليات التوعية المجتمعية"), standard: "5.2", category: L("Community", "المجتمع"), version: "v1.1", size: "14.2 MB", updated: "2026-09-30", status: "draft", committee: L("Community Office", "مكتب المجتمع"), kind: "PDF" },
  { id: "ev-13", title: L("Labs availability & maintenance log 2026", "سجل جاهزية وصيانة المعامل 2026"), standard: "6.1", category: L("Facilities", "التجهيزات"), version: "v4.0", size: "7.6 MB", updated: "2026-11-14", status: "approved", committee: L("Labs Administration", "إدارة المعامل"), kind: "XLSX" },
  { id: "ev-14", title: L("Course evaluation results — Fall 2025", "نتائج تقييم المقررات — خريف 2025"), standard: "7.2", category: L("Surveys", "الاستبيانات"), version: "v2.4", size: "5.2 MB", updated: "2026-02-10", status: "approved", committee: L("Quality Committee", "لجنة الجودة"), kind: "PDF" },
];

/* ============ D. Committees ============ */

export type CommitteeMember = { name: LText; role: LText; dep: LText };
export type CommitteeTask = { title: LText; due: string; status: StatusKey; owner: LText };
export type CommitteeMeeting = { date: string; agenda: LText; minutes: string; attended: number };

export type CommitteeMemberRef = {
  staffId: string;
  position: "chair" | "coordinator" | "member";
  note?: LText;
};

export type Committee = {
  id: string;
  name: LText;
  mandate: LText;
  members: CommitteeMember[];
  /** V3: members resolved from the Staff Directory instead of free text. */
  memberRefs?: CommitteeMemberRef[];
  startDate?: string;
  endDate?: string;
  tasks: CommitteeTask[];
  meetings: CommitteeMeeting[];
  progress: number;
};

export const committees: Committee[] = [
  {
    id: "qc",
    name: L("Quality Committee", "لجنة الجودة"),
    mandate: L(
      "Oversees the internal quality system, prepares accreditation files and audits evidence.",
      "تشرف على نظام الجودة الداخلي وتعد ملفات الاعتماد وتدقق الأدلة."
    ),
    members: [
      { name: L("Dr. Khaled Omar Saleh", "د. خالد عمر صالح"), role: L("Chair", "رئيس اللجنة"), dep: L("Quality Center", "مركز الجودة") },
      { name: L("Prof. Sarah Ibrahim", "أ.د. سارة إبراهيم"), role: L("Vice Chair", "نائب الرئيس"), dep: L("Information Systems", "نظم المعلومات") },
      { name: L("Dr. Laila Mahmoud", "د. ليلى محمود"), role: L("Member", "عضو"), dep: L("Computer Science", "علوم الحاسب") },
      { name: L("Dr. Mostafa Ezzat", "د. مصطفى عزت"), role: L("Member", "عضو"), dep: L("Data Science", "علم البيانات") },
      { name: L("Eng. Salma Nabil", "م. سلمى نبيل"), role: L("Rapporteur", "مقرر"), dep: L("Labs Administration", "إدارة المعامل") },
    ],
    tasks: [
      { title: L("Finalize Self-Study Report chapter 4", "إتمام الفصل الرابع من تقرير الدراسة الذاتية"), due: "2026-12-15", status: "in_progress", owner: L("Dr. Khaled Omar", "د. خالد عمر") },
      { title: L("Audit evidence for Standard 3", "تدقيق أدلة المعيار 3"), due: "2026-11-30", status: "in_progress", owner: L("Dr. Laila Mahmoud", "د. ليلى محمود") },
      { title: L("Publish course evaluation analysis", "نشر تحليل تقييم المقررات"), due: "2026-11-20", status: "completed", owner: L("Dr. Mostafa Ezzat", "د. مصطفى عزت") },
    ],
    meetings: [
      { date: "2026-11-25", agenda: L("Evidence gap analysis for Standards 5 & 6", "تحليل فجوات الأدلة للمعيارين 5 و6"), minutes: "MIN-QC-2026-07", attended: 5 },
      { date: "2026-10-28", agenda: L("Survey results review and actions", "مراجعة نتائج الاستبيانات والإجراءات"), minutes: "MIN-QC-2026-06", attended: 5 },
      { date: "2026-09-30", agenda: L("Annual program review kickoff", "بدء المراجعة السنوية للبرامج"), minutes: "MIN-QC-2026-05", attended: 4 },
    ],
    progress: 82,
  },
  {
    id: "ssc",
    name: L("Self-Study Committee", "لجنة الدراسة الذاتية"),
    mandate: L(
      "Coordinates the institutional self-study report ahead of the 2027 accreditation visit.",
      "تنسق تقرير الدراسة الذاتية المؤسسية تمهيداً لزيارة الاعتماد 2027."
    ),
    members: [
      { name: L("Prof. Mahmoud Kamel", "أ.د. محمود كامل"), role: L("Patron", "راعي اللجنة"), dep: L("Dean's Office", "مكتب العميد") },
      { name: L("Dr. Khaled Omar Saleh", "د. خالد عمر صالح"), role: L("Chair", "رئيس اللجنة"), dep: L("Quality Center", "مركز الجودة") },
      { name: L("Assoc. Prof. Nadia Rashed", "أ.د. نادية راشد"), role: L("Lead — Chapter 5", "قائد الفصل 5"), dep: L("Cybersecurity", "الأمن السيبراني") },
      { name: L("Dr. Rania Nassar", "د. رانية نصر"), role: L("Lead — Chapter 6", "قائد الفصل 6"), dep: L("Information Systems", "نظم المعلومات") },
    ],
    tasks: [
      { title: L("Draft chapter 5 — Community engagement", "مسودة الفصل 5 — خدمة المجتمع"), due: "2026-12-20", status: "in_progress", owner: L("Assoc. Prof. Nadia Rashed", "أ.د. نادية راشد") },
      { title: L("Collect KPI data for chapter 2", "جمع بيانات المؤشرات للفصل 2"), due: "2026-11-25", status: "completed", owner: L("Dr. Rania Nassar", "د. رانية نصر") },
      { title: L("Chapter 7 — facilities evidence upload", "الفصل 7 — رفع أدلة التجهيزات"), due: "2026-11-28", status: "overdue", owner: L("Eng. Salma Nabil", "م. سلمى نبيل") },
    ],
    meetings: [
      { date: "2026-11-20", agenda: L("Chapters 1–3 review with Dean", "مراجعة الفصول 1–3 مع العميد"), minutes: "MIN-SSC-2026-04", attended: 4 },
      { date: "2026-10-20", agenda: L("Self-study methodology workshop", "ورشة منهجية الدراسة الذاتية"), minutes: "MIN-SSC-2026-03", attended: 4 },
    ],
    progress: 64,
  },
  {
    id: "spc",
    name: L("Strategic Planning Committee", "لجنة التخطيط الاستراتيجي"),
    mandate: L(
      "Owns the 2025–2030 strategic plan, monitors KPIs and annual targets.",
      "تتولى الخطة الاستراتيجية 2025–2030 وتتابع المؤشرات والأهداف السنوية."
    ),
    members: [
      { name: L("Prof. Mahmoud Kamel", "أ.د. محمود كامل"), role: L("Chair", "رئيس اللجنة"), dep: L("Dean's Office", "مكتب العميد") },
      { name: L("Prof. Ahmed El-Sayed", "أ.د. أحمد السيد"), role: L("Member", "عضو"), dep: L("Computer Science", "علوم الحاسب") },
      { name: L("Assoc. Prof. Youssef Tawfik", "أ.د. يوسف توفيق"), role: L("Member", "عضو"), dep: L("Artificial Intelligence", "الذكاء الاصطناعي") },
      { name: L("Dr. Hazem Abdel-Latif", "د. حازم عبد اللطيف"), role: L("Rapporteur", "مقرر"), dep: L("Data Science", "علم البيانات") },
    ],
    tasks: [
      { title: L("Q4 KPI actuals update", "تحديث القيم الفعلية للربع الرابع"), due: "2026-12-05", status: "in_progress", owner: L("Dr. Hazem Abdel-Latif", "د. حازم عبد اللطيف") },
      { title: L("Gap analysis — Goal 2 KPIs", "تحليل الفجوات — مؤشرات الهدف 2"), due: "2026-11-30", status: "in_progress", owner: L("Assoc. Prof. Youssef Tawfik", "أ.د. يوسف توفيق") },
    ],
    meetings: [
      { date: "2026-11-27", agenda: L("Q4 progress review with initiative owners", "مراجعة تقدم الربع الرابع مع مالكي المبادرات"), minutes: "MIN-SPC-2026-08", attended: 4 },
      { date: "2026-09-27", agenda: L("Annual targets 2026/27 approval", "اعتماد الأهداف السنوية 2026/27"), minutes: "MIN-SPC-2026-07", attended: 4 },
    ],
    progress: 68,
  },
];

/* ============ E. Continuous Improvement ============ */

export const improvement = {
  strengths: [
    L("Strong research momentum: 47 papers and 874 citations in 2026", "زخم بحثي قوي: 47 بحثاً و874 استشهاداً في 2026"),
    L("New AI Research Lab with industry-grade infrastructure", "معمل ذكاء اصطناعي جديد بتجهيزات صناعية"),
    L("Rising student satisfaction (4.2/5, +0.3 YoY)", "ارتفاع رضا الطلاب (4.2/5 بزيادة 0.3)"),
    L("Effective quality culture across departments", "ثقافة جودة فاعلة عبر الأقسام"),
  ],
  weaknesses: [
    L("Community engagement evidence trails plan targets (68%)", "أدلة خدمة المجتمع متأخرة عن المستهدف (68%)"),
    L("Graduate employment below 2030 trajectory (79% vs 90%)", "توظيف الخريجين دون مسار 2030 (79% مقابل 90%)"),
    L("Distributed evidence collection effort across units", "تشتت جهود جمع الأدلة بين الوحدات"),
  ],
  opportunities: [
    L("National digital transformation initiatives open funded projects", "مبادرات التحول الرقمي الوطنية تفتح مشاريع ممولة"),
    L("Regional demand for cybersecurity programs", "طلب إقليمي على برامج الأمن السيبراني"),
    L("Alumni network untapped for internships and mentoring", "شبكة الخريجين غير مستغلة للتدريب والإرشاد"),
  ],
  correctiveActions: [
    {
      id: "ca1",
      action: L("Centralize evidence repository with per-standard templates", "مركزية مستودع الأدلة بقوالب لكل معيار"),
      owner: L("Dr. Khaled Omar", "د. خالد عمر"),
      due: "2026-12-31",
      status: "in_progress" as StatusKey,
      impact: { before: 61, after: 78, metric: L("Evidence readiness %", "جاهزية الأدلة %") },
    },
    {
      id: "ca2",
      action: L("Employer engagement program with alumni mentors", "برنامج تواصل مع أصحاب العمل ومرشدين من الخريجين"),
      owner: L("Dr. Hoda Samir", "د. هدى سمير"),
      due: "2027-03-31",
      status: "in_progress" as StatusKey,
      impact: { before: 79, after: 84, metric: L("Employment %", "نسبة التوظيف %") },
    },
    {
      id: "ca3",
      action: L("Advising workload rebalancing and peer-advisor pilot", "إعادة توزيع عبء الإرشاد وتجربة مرشدين أقران"),
      owner: L("Advising Center", "مركز الإرشاد"),
      due: "2026-11-30",
      status: "completed" as StatusKey,
      impact: { before: 3.8, after: 4.1, metric: L("Advising satisfaction /5", "رضا الإرشاد /5") },
    },
    {
      id: "ca4",
      action: L("Survey reminder automation to lift response rates", "أتمتة تذكيرات الاستبيانات لرفع معدلات الاستجابة"),
      owner: L("Surveys Coordinator", "منسق الاستبيانات"),
      due: "2026-12-15",
      status: "in_progress" as StatusKey,
      impact: { before: 58, after: 71, metric: L("Response rate %", "معدل الاستجابة %") },
    },
  ],
};

/* ============ Quality dashboard datasets ============ */

export const complianceTrend = [
  { semester: "S24", compliance: 71, evidence: 54, tasks: 62 },
  { semester: "S25", compliance: 74, evidence: 61, tasks: 66 },
  { semester: "F25", compliance: 78, evidence: 68, tasks: 72 },
  { semester: "S26", compliance: 80, evidence: 72, tasks: 75 },
  { semester: "F26", compliance: 84, evidence: 79, tasks: 81 },
];

export const qualityTasks = {
  overdue: 3,
  dueThisWeek: 7,
  completedThisMonth: 21,
};
