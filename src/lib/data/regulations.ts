import { L, type LText } from "../i18n-core";

/* ============ Regulation editions & cohorts ============ */

export type Edition = "2020" | "2023" | "2026";

export const editions: { id: Edition; label: LText; cohorts: LText; approved: string }[] = [
  { id: "2020", label: L("Regulations 2020 Edition", "لائحة 2020"), cohorts: L("Admitted 2020/21 – 2022/23", "الملتحقون 2020/21 – 2022/23"), approved: "2020-07-12" },
  { id: "2023", label: L("Regulations 2023 Edition", "لائحة 2023"), cohorts: L("Admitted 2023/24 – 2025/26", "الملتحقون 2023/24 – 2025/26"), approved: "2023-06-18" },
  { id: "2026", label: L("Regulations 2026 Edition", "لائحة 2026"), cohorts: L("Admitted 2026/27 onward", "الملتحقون 2026/27 وما بعدها"), approved: "2026-05-30" },
];

export const cohortOptions: { id: string; label: LText; edition: Edition }[] = [
  { id: "c-2020", label: L("Admitted 2020/21", "التحقق 2020/21"), edition: "2020" },
  { id: "c-2021", label: L("Admitted 2021/22", "التحقق 2021/22"), edition: "2020" },
  { id: "c-2022", label: L("Admitted 2022/23", "التحقق 2022/23"), edition: "2020" },
  { id: "c-2023", label: L("Admitted 2023/24", "التحقق 2023/24"), edition: "2023" },
  { id: "c-2024", label: L("Admitted 2024/25", "التحقق 2024/25"), edition: "2023" },
  { id: "c-2025", label: L("Admitted 2025/26", "التحقق 2025/26"), edition: "2023" },
  { id: "c-2026", label: L("Admitted 2026/27", "التحقق 2026/27"), edition: "2026" },
];

/* ============ Dynamic rules engine data ============ */

export type RuleCategory =
  | "gpa" | "warning" | "registration" | "withdrawal" | "graduation" | "transfer";

export const ruleCategoryLabels: Record<RuleCategory, LText> = {
  gpa: L("Grading & GPA", "التقديرات والمعدلات"),
  warning: L("Academic Warning", "الإنذار الأكاديمي"),
  registration: L("Registration Rules", "قواعد التسجيل"),
  withdrawal: L("Attendance & Withdrawal", "الحضور والانسحاب"),
  graduation: L("Graduation Requirements", "متطلبات التخرج"),
  transfer: L("Transfer & Equivalency", "التحويل والمعادلة"),
};

export type Rule = {
  id: string;
  category: RuleCategory;
  title: LText;
  variants: Partial<Record<Edition, LText>>;
  changed: boolean;
};

export const rules: Rule[] = [
  {
    id: "r-gpa-1",
    category: "gpa",
    title: L("GPA scale and computation", "مقياس المعدل وطريقة الحساب"),
    variants: {
      "2020": L("GPA is computed on a 4.0 scale each semester; CGPA is the cumulative credit-weighted average of all courses.", "يُحسب المعدل الفصلي على مقياس 4.0، ويكون المعدل التراكمي متوسطاً مرجحاً بالساعات لجميع المقررات."),
      "2023": L("Same 4.0 scale; from 2023, repeated courses count the best attempt only.", "نفس المقياس 4.0؛ اعتباراً من 2023 تُحسب المحاولة الأفضل فقط عند الإعادة."),
      "2026": L("Same 4.0 scale with best-attempt policy; transfer credits are excluded from CGPA computation.", "نفس المقياس مع سياسة المحاولة الأفضل؛ وتُستثنى الساعات المحولة من حساب المعدل التراكمي."),
    },
    changed: true,
  },
  {
    id: "r-gpa-2",
    category: "gpa",
    title: L("Dean's List eligibility", "شروط قائمة الشرف"),
    variants: {
      "2020": L("Semester GPA 3.50 or higher with at least 12 registered credits.", "معدل فصلي 3.50 أو أعلى مع 12 ساعة مسجلة على الأقل."),
      "2023": L("Semester GPA 3.60 or higher with at least 14 registered credits.", "معدل فصلي 3.60 أو أعلى مع 14 ساعة مسجلة على الأقل."),
      "2026": L("Semester GPA 3.70 or higher with at least 14 registered credits and no W grades.", "معدل فصلي 3.70 أو أعلى مع 14 ساعة مسجلة على الأقل دون علامات انسحاب."),
    },
    changed: true,
  },
  {
    id: "r-warn-1",
    category: "warning",
    title: L("Academic probation threshold", "حد الإنذار الأكاديمي"),
    variants: {
      "2020": L("Student is placed on probation when CGPA falls below 1.50.", "يوضع الطالب تحت الإنذار إذا قل معدله التراكمي عن 1.50."),
      "2023": L("Student is placed on probation when CGPA falls below 1.70.", "يوضع الطالب تحت الإنذار إذا قل معدله التراكمي عن 1.70."),
      "2026": L("Student is placed on probation when CGPA falls below 2.00; an academic improvement plan is assigned automatically.", "يوضع الطالب تحت الإنذار إذا قل معدله التراكمي عن 2.00، وتُسند خطة تحسين أكاديمي تلقائياً."),
    },
    changed: true,
  },
  {
    id: "r-warn-2",
    category: "warning",
    title: L("Dismissal after probation", "الفصل بعد الإنذار"),
    variants: {
      "2020": L("Dismissal after four consecutive probation semesters.", "الفصل بعد أربعة فصول إنذار متتالية."),
      "2023": L("Dismissal after three consecutive probation semesters, with an appeal right within one week.", "الفصل بعد ثلاثة فصول إنذار متتالية مع حق التظلم خلال أسبوع."),
      "2026": L("Dismissal after three consecutive probation semesters; appeal committee may grant one recovery semester.", "الفصل بعد ثلاثة فصول إنذار متتالية؛ ويمكن للجنة التظلمات منح فصل استرداد واحد."),
    },
    changed: true,
  },
  {
    id: "r-reg-1",
    category: "registration",
    title: L("Maximum semester load", "الحد الأقصى للحمل الدراسي"),
    variants: {
      "2020": L("Normal load 12–18 credits; up to 21 with advisor approval for CGPA 3.00+.", "الحمل الاعتيادي 12–18 ساعة؛ ويصل إلى 21 بموافقة المرشد لمعدل 3.00+."),
      "2023": L("Normal load 12–19 credits; up to 22 with advisor approval for CGPA 3.20+.", "الحمل الاعتيادي 12–19 ساعة؛ ويصل إلى 22 بموافقة المرشد لمعدل 3.20+."),
      "2026": L("Normal load 12–20 credits; up to 23 with advisor approval for CGPA 3.30+.", "الحمل الاعتيادي 12–20 ساعة؛ ويصل إلى 23 بموافقة المرشد لمعدل 3.30+."),
    },
    changed: true,
  },
  {
    id: "r-reg-2",
    category: "registration",
    title: L("Registration priority window", "أولوية نافذة التسجيل"),
    variants: {
      "2020": L("Seniors register first, then juniors, sophomores and freshmen.", "يُسجل الطلبة الكبار أولاً ثم الأصغر.")
    },
    changed: false,
  },
  {
    id: "r-wd-1",
    category: "withdrawal",
    title: L("Attendance requirement", "نسبة الحضور المطلوبة"),
    variants: {
      "2020": L("A minimum of 75% attendance is required to sit for the final exam.", "حضور 75% على الأقل شرط لدخول الامتحان النهائي."),
    },
    changed: false,
  },
  {
    id: "r-wd-2",
    category: "withdrawal",
    title: L("Course withdrawal deadline", "الموعد النهائي للانسحاب من مقرر"),
    variants: {
      "2020": L("Students may withdraw with a W grade until the end of week 10.", "يمكن الانسحاب بعلامة W حتى نهاية الأسبوع العاشر."),
      "2023": L("Withdrawal with a W grade allowed until the end of week 12.", "الانسحاب بعلامة W مسموح حتى نهاية الأسبوع الثاني عشر."),
      "2026": L("Withdrawal with a W grade allowed until the end of week 12; advisor e-approval required.", "الانسحاب بعلامة W حتى نهاية الأسبوع الثاني عشر؛ ويلزم اعتماد إلكتروني من المرشد."),
    },
    changed: true,
  },
  {
    id: "r-grad-1",
    category: "graduation",
    title: L("Degree requirements", "متطلبات الحصول على الدرجة"),
    variants: {
      "2020": L("144 credits, CGPA 2.00+, and a passing capstone project.", "144 ساعة معتمدة ومعدل تراكمي 2.00+ ونجاح مشروع التخرج."),
      "2023": L("144 credits, CGPA 2.00+, capstone, and 200 internship hours.", "144 ساعة ومعدل 2.00+ ومشروع تخرج و200 ساعة تدريب."),
      "2026": L("144 credits, CGPA 2.00+, capstone, 200 internship hours, and a digital-skills micro-credential.", "144 ساعة ومعدل 2.00+ ومشروع تخرج و200 ساعة تدريب وشهادة مصغرة في المهارات الرقمية."),
    },
    changed: true,
  },
  {
    id: "r-grad-2",
    category: "graduation",
    title: L("Graduation honors", "مراتب التخرج"),
    variants: {
      "2020": L("Cum laude 3.30–3.59, magna cum laude 3.60–3.79, summa cum laude 3.80+.", "مرتبة الشرف 3.30–3.59، المرتبة الثانية 3.60–3.79، الأولى 3.80+."),
      "2023": L("Same tiers, excluding first-semester grades from honors computation.", "نفس المراتب مع استثناء درجات الفصل الأول من الحساب."),
      "2026": L("Same tiers; honors noted on the digital transcript with a verifiable QR code.", "نفس المراتب؛ وتُثبت المرتبة على كشف رقمي قابل للتحقق برمز QR."),
    },
    changed: true,
  },
  {
    id: "r-tr-1",
    category: "transfer",
    title: L("Transfer credit ceiling", "سقف الساعات المحوّلة"),
    variants: {
      "2020": L("Up to 40% of total credits may be transferred from an accredited institution.", "يجوز تحويل حتى 40% من إجمالي الساعات من مؤسسة معتمدة."),
      "2023": L("Up to 40% with a minimum grade of C+ in each transferred course.", "حتى 40% بحد أدنى C+ في كل مقرر محوّل."),
      "2026": L("Up to 45% with C+ minimum and syllabus-based mapping by the receiving department.", "حتى 45% بحد أدنى C+ ومطابقة وفق توصيف المقرر من القسم المستقبل."),
    },
    changed: true,
  },
];

export function ruleTextForEdition(rule: Rule, edition: Edition): LText {
  if (rule.variants[edition]) return rule.variants[edition]!;
  if (edition === "2026" && rule.variants["2023"]) return rule.variants["2023"];
  return rule.variants["2020"]!;
}

/* ============ Grading system ============ */

export const gradingScale = [
  { grade: "A", range: "90 – 100", points: "4.00", label: L("Excellent", "ممتاز") },
  { grade: "A-", range: "85 – 89.9", points: "3.70", label: L("Excellent", "ممتاز") },
  { grade: "B+", range: "80 – 84.9", points: "3.30", label: L("Very Good", "جيد جداً") },
  { grade: "B", range: "75 – 79.9", points: "3.00", label: L("Very Good", "جيد جداً") },
  { grade: "C+", range: "70 – 74.9", points: "2.70", label: L("Good", "جيد") },
  { grade: "C", range: "65 – 69.9", points: "2.40", label: L("Good", "جيد") },
  { grade: "D", range: "60 – 64.9", points: "1.70", label: L("Pass", "مقبول") },
  { grade: "F", range: "Below 60", points: "0.00", label: L("Fail", "ضعيف") },
];

/* ============ Course catalog ============ */

export type CatalogCourse = {
  code: string;
  title: LText;
  dep: string;
  level: number;
  credits: number;
  hours: number;
  type: LText;
  offering: LText;
  prereqs: string[];
  description: LText;
};

const c = (
  code: string, tEn: string, tAr: string, dep: string, level: number,
  credits: number, hours: number, typeEn: string, typeAr: string,
  offEn: string, offAr: string, prereqs: string[], dEn: string, dAr: string
): CatalogCourse => ({
  code, title: L(tEn, tAr), dep, level, credits, hours,
  type: L(typeEn, typeAr), offering: L(offEn, offAr), prereqs,
  description: L(dEn, dAr),
});

export const catalog: CatalogCourse[] = [
  c("CS 101", "Introduction to Computing", "مدخل إلى الحوسبة", "cs", 1, 3, 4, "Core", "أساسي", "Both", "فصليان", [], "Foundations of computing, programming in Python, and digital literacy.", "أسس الحوسبة والبرمجة بلغة بايثون والثقافة الرقمية."),
  c("CS 201", "Object-Oriented Programming", "البرمجة كائنية التوجه", "cs", 2, 4, 6, "Core", "أساسي", "Both", "فصليان", ["CS 101"], "OOP principles, design patterns and clean code with Java.", "مبادئ البرمجة الكائنية وأنماط التصميم والكود النظيف بجافا."),
  c("CS 210", "Data Structures", "هياكل البيانات", "cs", 2, 3, 5, "Core", "أساسي", "Both", "فصليان", ["CS 101"], "Abstract data types, trees, graphs, hashing and complexity analysis.", "أنواع البيانات المجردة والأشجار والرسوم البيانية والتجزئة وتحليل التعقيد."),
  c("CS 301", "Design & Analysis of Algorithms", "تصميم وتحليل الخوارزميات", "cs", 3, 3, 5, "Core", "أساسي", "Fall", "خريف", ["CS 210"], "Greedy, divide-and-conquer, dynamic programming and NP-completeness.", "الخوارزميات الجشعة والفرق تسد والبرمجة الديناميكية والاكتمال."),
  c("CS 310", "Database Systems", "نظم قواعد البيانات", "cs", 3, 4, 6, "Core", "أساسي", "Both", "فصليان", ["CS 210"], "Relational modeling, SQL, transactions and query optimization.", "النمذجة العلائقية وSQL والمعاملات وتحسين الاستعلامات."),
  c("CS 320", "Operating Systems", "نظم التشغيل", "cs", 3, 3, 5, "Core", "أساسي", "Spring", "ربيع", ["CS 201"], "Processes, scheduling, memory management, file systems and concurrency.", "العمليات والجدولة وإدارة الذاكرة ونظم الملفات والتزامن."),
  c("CS 351", "Software Engineering", "هندسة البرمجيات", "cs", 3, 3, 5, "Core", "أساسي", "Fall", "خريف", ["CS 201"], "SDLC, agile practices, requirements, testing and DevOps basics.", "دورة حياة البرمجيات وأجايل والمتطلبات والاختبار وأساسيات DevOps."),
  c("CS 410", "Computer Networks", "شبكات الحاسب", "cs", 4, 3, 5, "Core", "أساسي", "Fall", "خريف", ["CS 320"], "Layered architectures, TCP/IP, routing and network programming.", "المعمارية الطبقية وTCP/IP والتوجيه وبرمجة الشبكات."),
  c("CS 425", "Federated Learning", "التعلم الفيدرالي", "cs", 4, 3, 5, "Elective", "اختياري", "Spring", "ربيع", ["AI 310"], "Distributed training with privacy guarantees and secure aggregation.", "تدريب موزع بضمانات خصوصية وتجميع آمن."),
  c("CS 451", "Deep Learning", "التعلم العميق", "cs", 4, 3, 5, "Elective", "اختياري", "Both", "فصليان", ["AI 310"], "CNNs, RNNs, transformers and training at scale.", "الشبكات الالتفافية والمتكررة والمحولات والتدريب واسع النطاق."),
  c("CS 490", "Graduation Project (Capstone)", "مشروع التخرج", "cs", 4, 4, 8, "Core", "أساسي", "Both", "فصليان", [], "Team capstone solving a real problem with an industry or research client.", "مشروع جماعي يحل مشكلة حقيقية لعميل صناعي أو بحثي."),
  c("IS 201", "Systems Analysis & Design", "تحليل وتصميم النظم", "is", 2, 3, 5, "Core", "أساسي", "Both", "فصليان", ["CS 101"], "Requirements elicitation, modeling and IS architectures.", "جمع المتطلبات والنمذجة ومعماريات نظم المعلومات."),
  c("IS 210", "Enterprise Systems & ERP", "نظم المؤسسات وتخطيط الموارد", "is", 2, 3, 5, "Core", "أساسي", "Fall", "خريف", ["IS 201"], "Business processes, ERP modules and implementation strategies.", "العمليات التجارية ووحدات ERP واستراتيجيات التطبيق."),
  c("IS 301", "Business Intelligence", "ذكاء الأعمال", "is", 3, 3, 5, "Core", "أساسي", "Fall", "خريف", ["CS 310"], "Data warehousing, OLAP, dashboards and decision support.", "مخازن البيانات وOLAP ولوحات المعلومات ودعم القرار."),
  c("IS 310", "IT Project Management", "إدارة مشاريع تقنية المعلومات", "is", 3, 3, 4, "Core", "أساسي", "Spring", "ربيع", ["IS 201"], "Agile and hybrid delivery, scheduling, risk and stakeholder management.", "التسليم أجايل والهجين والجدولة والمخاطر وأصحاب المصلحة."),
  c("IS 410", "IS Strategy & Governance", "استراتيجية وحوكمة نظم المعلومات", "is", 4, 3, 4, "Core", "أساسي", "Spring", "ربيع", ["IS 210"], "Aligning IT with business strategy, COBIT and compliance.", "مواءمة التقنية مع الاستراتيجية وCOBIT والامتثال."),
  c("AI 201", "Foundations of Artificial Intelligence", "أسس الذكاء الاصطناعي", "ai", 2, 3, 5, "Core", "أساسي", "Both", "فصليان", ["CS 101"], "Search, knowledge representation, reasoning and intelligent agents.", "البحث وتمثيل المعرفة والاستدلال والوكلاء الأذكياء."),
  c("AI 310", "Machine Learning", "تعلم الآلة", "ai", 3, 4, 6, "Core", "أساسي", "Both", "فصليان", ["MATH 201", "STAT 201"], "Supervised and unsupervised learning, model selection and evaluation.", "التعلم الموجه وغير الموجه واختيار النماذج وتقييمها."),
  c("AI 320", "Natural Language Processing", "معالجة اللغات الطبيعية", "ai", 3, 3, 5, "Core", "أساسي", "Fall", "خريف", ["AI 310"], "Text processing, embeddings, sequence models and Arabic NLP.", "معالجة النصوص والتمثيلات والنماذج التتابعية ومعالجة العربية."),
  c("AI 410", "Computer Vision", "الرؤية الحاسوبية", "ai", 4, 3, 5, "Core", "أساسي", "Fall", "خريف", ["AI 310"], "Image formation, features, CNN architectures and detection.", "تكوين الصور والخصائص ومعماريات CNN والكشف."),
  c("AI 420", "Knowledge Engineering & Ontologies", "هندسة المعرفة والأنطولوجيات", "ai", 4, 3, 4, "Elective", "اختياري", "Spring", "ربيع", ["AI 201"], "Knowledge graphs, OWL, reasoning and semantic applications.", "رسوم المعرفة وOWL والاستدلال والتطبيقات الدلالية."),
  c("CSY 201", "Information Security Fundamentals", "أسس أمن المعلومات", "csy", 2, 3, 5, "Core", "أساسي", "Both", "فصليان", ["CS 101"], "CIA triad, cryptography basics, threats and security management.", "ثلاثية الأمن وأساسيات التشفير والتهديدات وإدارة الأمن."),
  c("CSY 305", "Network Security", "أمن الشبكات", "csy", 3, 3, 5, "Core", "أساسي", "Both", "فصليان", ["CSY 201"], "Firewalls, VPNs, IDS/IPS and secure protocols.", "الجدران النارية وVPN وأنظمة كشف التسلل والبروتوكولات الآمنة."),
  c("CSY 310", "Digital Forensics", "الأدلة الجنائية الرقمية", "csy", 3, 3, 5, "Core", "أساسي", "Fall", "خريف", ["CSY 201"], "Evidence acquisition, analysis, chain of custody and reporting.", "جمع الأدلة وتحليلها وسلسلة الحيازة وإعداد التقارير."),
  c("DS 201", "Data Science Foundations", "أسس علم البيانات", "ds", 2, 3, 5, "Core", "أساسي", "Both", "فصليان", ["CS 101"], "Data lifecycle, cleaning, visualization and exploratory analysis.", "دورة حياة البيانات والتنظيف والتصور والتحليل الاستكشافي."),
  c("DS 310", "Big Data Technologies", "تقنيات البيانات الضخمة", "ds", 3, 3, 5, "Core", "أساسي", "Fall", "خريف", ["DS 201"], "Hadoop, Spark, streaming pipelines and lakehouse architecture.", "هادوب وسبارك وخطوط التدفق ومعماريات بحيرة البيانات."),
  c("DS 320", "Statistical Learning", "التعلم الإحصائي", "ds", 3, 3, 5, "Core", "أساسي", "Spring", "ربيع", ["STAT 201"], "Regression, classification, resampling and inference for models.", "الانحدار والتصنيف وإعادة العينة والاستدلال للنماذج."),
  c("MATH 101", "Calculus I", "التفاضل والتكامل 1", "gen", 1, 3, 4, "University", "متطلب جامعة", "Both", "فصليان", [], "Limits, differentiation and applications.", "النهايات والتفاضل وتطبيقاته."),
  c("MATH 201", "Discrete Mathematics", "الرياضيات المتقطعة", "gen", 2, 3, 4, "University", "متطلب جامعة", "Both", "فصليان", [], "Logic, sets, relations, combinatorics and graph theory.", "المنطق والمجموعات والعلاقات والتوافيق ونظرية الرسوم."),
  c("STAT 201", "Probability & Statistics", "الاحتمالات والإحصاء", "gen", 2, 3, 4, "University", "متطلب جامعة", "Both", "فصليان", [], "Probability, distributions, estimation and hypothesis testing.", "الاحتمالات والتوزيعات والتقدير واختبار الفروض."),
  c("HUM 101", "Humanities & Ethics", "العلوم الإنسانية والأخلاقيات", "gen", 1, 2, 2, "University", "متطلب جامعة", "Both", "فصليان", [], "Professional ethics, critical thinking and communication.", "أخلاقيات المهنة والتفكير النقدي والتواصل."),
  c("EN 101", "Technical English I", "الإنجليزية التقنية 1", "gen", 1, 2, 3, "University", "متطلب جامعة", "Both", "فصليان", [], "Academic reading, writing and technical presentation.", "القراءة والكتابة الأكاديمية والعرض التقني."),
  c("AR 101", "Arabic Communication", "مهارات الاتصال بالعربية", "gen", 1, 2, 2, "University", "متطلب جامعة", "Both", "فصليان", [], "Professional Arabic writing and reporting.", "الكتابة والتقرير المهني بالعربية."),
  c("BUS 210", "Entrepreneurship & Innovation", "ريادة الأعمال والابتكار", "gen", 2, 2, 3, "Elective", "اختياري", "Spring", "ربيع", [], "From idea to venture: business models and pitching.", "من الفكرة إلى المشروع: نماذج الأعمال والعرض."),
];

export const totalCatalogSize = 148;

/* ============ Study plans ============ */

export type PlanSemester = {
  no: number;
  year: number;
  term: LText;
  courses: { code: string; title: LText; credits: number }[];
};

const planCourse = (code: string, catalogAll: CatalogCourse[]) => {
  const found = catalogAll.find((x) => x.code === code);
  return { code, title: found ? found.title : L(code, code), credits: found ? found.credits : 3 };
};

export const bscCsPlan: PlanSemester[] = [
  { no: 1, year: 1, term: L("Fall", "خريف"), courses: ["CS 101", "MATH 101", "HUM 101", "EN 101", "AR 101"].map((x) => planCourse(x, catalog)) },
  { no: 2, year: 1, term: L("Spring", "ربيع"), courses: ["CS 201", "MATH 201", "STAT 201", "IS 201", "CSY 201"].map((x) => planCourse(x, catalog)) },
  { no: 3, year: 2, term: L("Fall", "خريف"), courses: ["CS 210", "AI 201", "DS 201", "BUS 210", "AI 310"].map((x) => planCourse(x, catalog)) },
  { no: 4, year: 2, term: L("Spring", "ربيع"), courses: ["CS 320", "CS 351", "CS 301", "CS 310", "AI 320"].map((x) => planCourse(x, catalog)) },
  { no: 5, year: 3, term: L("Fall", "خريف"), courses: ["CS 410", "AI 410", "CSY 305", "Elective 1", "Elective 2"].map((x) => planCourse(x, [...catalog, c("Elective 1", "Elective I", "اختياري 1", "cs", 3, 3, 4, "Elective", "اختياري", "Both", "فصليان", [], "Department elective.", "اختياري قسم."), c("Elective 2", "Elective II", "اختياري 2", "cs", 3, 3, 4, "Elective", "اختياري", "Both", "فصليان", [], "Department elective.", "اختياري قسم.")])) },
  { no: 6, year: 3, term: L("Spring", "ربيع"), courses: ["CSY 310", "DS 310", "IS 301", "Elective 3", "AI 420"].map((x) => planCourse(x, [...catalog, c("Elective 3", "Elective III", "اختياري 3", "cs", 3, 3, 4, "Elective", "اختياري", "Both", "فصليان", [], "Department elective.", "اختياري قسم.")])) },
  { no: 7, year: 4, term: L("Fall", "خريف"), courses: ["CS 451", "CS 425", "IS 410", "CS 490", "Elective 4"].map((x) => planCourse(x, [...catalog, c("Elective 4", "Elective IV", "اختياري 4", "cs", 3, 3, 4, "Elective", "اختياري", "Both", "فصليان", [], "Department elective.", "اختياري قسم.")])) },
  { no: 8, year: 4, term: L("Spring", "ربيع"), courses: ["CS 490", "IS 310", "DS 320", "Elective 5", "Elective 6"].map((x) => planCourse(x, [...catalog, c("Elective 5", "Elective V", "اختياري 5", "cs", 3, 3, 4, "Elective", "اختياري", "Both", "فصليان", [], "Department elective.", "اختياري قسم."), c("Elective 6", "Elective VI", "اختياري 6", "cs", 3, 3, 4, "Elective", "اختياري", "Both", "فصليان", [], "Department elective.", "اختياري قسم.")])) },
];

export const planStats = {
  totalCredits: 144,
  coreCredits: 96,
  electiveCredits: 30,
  universityCredits: 18,
};
