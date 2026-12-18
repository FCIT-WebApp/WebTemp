import { L, type LText, type StatusKey } from "../i18n-core";

/* ============ Survey templates & list ============ */

export type SurveyTemplate = {
  id: string;
  title: LText;
  category: LText;
  questions: number;
  responses: number;
  invited: number;
  status: StatusKey;
  period: LText;
  updated: string;
};

export const surveyTemplates: SurveyTemplate[] = [
  { id: "sv-01", title: L("Course Evaluation — Fall 2026", "تقييم المقررات — خريف 2026"), category: L("Course Evaluation", "تقييم المقررات"), questions: 12, responses: 1032, invited: 1690, status: "active", period: L("Fall 2026", "خريف 2026"), updated: "2026-11-20" },
  { id: "sv-02", title: L("Faculty Member Evaluation — Fall 2026", "تقييم أعضاء هيئة التدريس — خريف 2026"), category: L("Faculty Evaluation", "تقييم أعضاء هيئة التدريس"), questions: 14, responses: 981, invited: 1690, status: "active", period: L("Fall 2026", "خريف 2026"), updated: "2026-11-19" },
  { id: "sv-03", title: L("Student Satisfaction — Annual 2026", "رضا الطلاب — السنوي 2026"), category: L("Student Satisfaction", "رضا الطلاب"), questions: 20, responses: 1214, invited: 1690, status: "closed", period: L("Summer 2026", "صيف 2026"), updated: "2026-09-15" },
  { id: "sv-04", title: L("Graduate Exit Survey — Class of 2026", "استبيان الخريجين — دفعة 2026"), category: L("Graduate Surveys", "استبيانات الخريجين"), questions: 16, responses: 287, invited: 364, status: "closed", period: L("Spring 2026", "ربيع 2026"), updated: "2026-07-30" },
  { id: "sv-05", title: L("Employer Satisfaction 2026", "رضا أصحاب العمل 2026"), category: L("Employer Satisfaction", "رضا أصحاب العمل"), questions: 10, responses: 74, invited: 95, status: "closed", period: L("Summer 2026", "صيف 2026"), updated: "2026-08-20" },
  { id: "sv-06", title: L("Laboratory Evaluation — Fall 2026", "تقييم المعامل — خريف 2026"), category: L("Laboratory Evaluation", "تقييم المعامل"), questions: 9, responses: 654, invited: 1210, status: "active", period: L("Fall 2026", "خريف 2026"), updated: "2026-11-18" },
  { id: "sv-07", title: L("New Survey — Workshop Series Feedback", "استبيان جديد — تغذية ورش العمل"), category: L("Custom", "مخصص"), questions: 6, responses: 0, invited: 0, status: "draft", period: L("Upcoming", "قادم"), updated: "2026-11-21" },
];

/* ============ Course evaluation results ============ */

export type LikertQuestion = {
  q: LText;
  distribution: number[]; // Strongly agree → Strongly disagree (%)
  avg: number;
};

export type CourseEvalResult = {
  id: string;
  course: LText;
  code: string;
  instructor: LText;
  department: string;
  responses: number;
  enrolled: number;
  semester: LText;
  dimensions: { dim: LText; score: number }[];
  questions: LikertQuestion[];
  comments: LText[];
};

export const courseEvalResults: CourseEvalResult[] = [
  {
    id: "ce-01",
    course: L("Design & Analysis of Algorithms", "تصميم وتحليل الخوارزميات"),
    code: "CS 301",
    instructor: L("Dr. Laila Mahmoud Saeed", "د. ليلى محمود سعيد"),
    department: "cs",
    responses: 58,
    enrolled: 71,
    semester: L("Fall 2026", "خريف 2026"),
    dimensions: [
      { dim: L("Course content", "محتوى المقرر"), score: 4.5 },
      { dim: L("Teaching quality", "جودة التدريس"), score: 4.6 },
      { dim: L("Assessment fairness", "عدالة التقييم"), score: 4.4 },
      { dim: L("Learning resources", "مصادر التعلم"), score: 4.2 },
      { dim: L("Overall", "التقييم العام"), score: 4.5 },
    ],
    questions: [
      { q: L("Course learning objectives were clear", "أهداف تعلم المقرر كانت واضحة"), distribution: [62, 28, 7, 2, 1], avg: 4.5 },
      { q: L("Teaching methods encouraged participation", "أساليب التدريس شجعت المشاركة"), distribution: [66, 24, 7, 2, 1], avg: 4.6 },
      { q: L("Assessment matched the taught content", "التقييم طابق المحتوى المُدرَّس"), distribution: [57, 30, 9, 3, 1], avg: 4.4 },
      { q: L("Course load was well distributed", "العبء الدراسي موزع جيداً"), distribution: [41, 35, 15, 7, 2], avg: 4.1 },
      { q: L("I would recommend this course", "سأوصي بهذا المقرر"), distribution: [69, 22, 6, 2, 1], avg: 4.7 },
    ],
    comments: [
      L("Best organized course this semester — problem sessions are excellent.", "أنظم مقرر هذا الفصل — جلسات المسائل ممتازة."),
      L("Would love more real-world case studies in week 9–10.", "أتمنى مزيداً من دراسات الحالة العملية في الأسابيع 9–10."),
      L("Instructor replies on the forum within hours. Very helpful.", "المحاضرة ترد على المنتدى خلال ساعات. مفيد جداً."),
    ],
  },
  {
    id: "ce-02",
    course: L("Machine Learning", "تعلم الآلة"),
    code: "AI 310",
    instructor: L("Assoc. Prof. Youssef Tawfik Kamal", "أ.د. يوسف توفيق كمال"),
    department: "ai",
    responses: 64,
    enrolled: 78,
    semester: L("Fall 2026", "خريف 2026"),
    dimensions: [
      { dim: L("Course content", "محتوى المقرر"), score: 4.7 },
      { dim: L("Teaching quality", "جودة التدريس"), score: 4.8 },
      { dim: L("Assessment fairness", "عدالة التقييم"), score: 4.3 },
      { dim: L("Learning resources", "مصادر التعلم"), score: 4.6 },
      { dim: L("Overall", "التقييم العام"), score: 4.7 },
    ],
    questions: [
      { q: L("Course learning objectives were clear", "أهداف تعلم المقرر كانت واضحة"), distribution: [72, 20, 6, 1, 1], avg: 4.7 },
      { q: L("Teaching methods encouraged participation", "أساليب التدريس شجعت المشاركة"), distribution: [78, 16, 4, 1, 1], avg: 4.8 },
      { q: L("Assessment matched the taught content", "التقييم طابق المحتوى المُدرَّس"), distribution: [59, 26, 9, 4, 2], avg: 4.4 },
      { q: L("Course load was well distributed", "العبء الدراسي موزع جيداً"), distribution: [48, 30, 13, 6, 3], avg: 4.2 },
      { q: L("I would recommend this course", "سأوصي بهذا المقرر"), distribution: [81, 14, 3, 1, 1], avg: 4.9 },
    ],
    comments: [
      L("The Kaggle-style project made the theory click.", "مشروع على طريقة كاجل جعل النظرية مفهومة."),
      L("Heavy but fair. The notebooks are gold.", "مكثف لكنه عادل. الدفاتر العملية قيّمة جداً."),
    ],
  },
  {
    id: "ce-03",
    course: L("Network Security", "أمن الشبكات"),
    code: "CSY 305",
    instructor: L("Assoc. Prof. Nadia Medhat Rashed", "أ.د. نادية مدحت راشد"),
    department: "csy",
    responses: 49,
    enrolled: 66,
    semester: L("Fall 2026", "خريف 2026"),
    dimensions: [
      { dim: L("Course content", "محتوى المقرر"), score: 4.3 },
      { dim: L("Teaching quality", "جودة التدريس"), score: 4.4 },
      { dim: L("Assessment fairness", "عدالة التقييم"), score: 4.5 },
      { dim: L("Learning resources", "مصادر التعلم"), score: 4.1 },
      { dim: L("Overall", "التقييم العام"), score: 4.3 },
    ],
    questions: [
      { q: L("Course learning objectives were clear", "أهداف تعلم المقرر كانت واضحة"), distribution: [53, 31, 12, 3, 1], avg: 4.3 },
      { q: L("Teaching methods encouraged participation", "أساليب التدريس شجعت المشاركة"), distribution: [57, 29, 10, 3, 1], avg: 4.4 },
      { q: L("Assessment matched the taught content", "التقييم طابق المحتوى المُدرَّس"), distribution: [61, 27, 8, 3, 1], avg: 4.5 },
      { q: L("Course load was well distributed", "العبء الدراسي موزع جيداً"), distribution: [43, 33, 16, 6, 2], avg: 4.1 },
      { q: L("I would recommend this course", "سأوصي بهذا المقرر"), distribution: [59, 28, 9, 3, 1], avg: 4.4 },
    ],
    comments: [
      L("Lab firewall exercise needs more time.", "تدريب الجدار الناري في المعمل يحتاج وقتاً أطول."),
    ],
  },
];

/* ============ Satisfaction & radar data ============ */

export const satisfactionRadar = [
  { dim: L("Teaching quality", "جودة التدريس"), score: 4.2 },
  { dim: L("Advising & support", "الإرشاد والدعم"), score: 3.9 },
  { dim: L("Facilities & labs", "التجهيزات والمعامل"), score: 4.1 },
  { dim: L("Digital services", "الخدمات الرقمية"), score: 4.3 },
  { dim: L("Student activities", "الأنشطة الطلابية"), score: 3.8 },
  { dim: L("Library & resources", "المكتبة والمصادر"), score: 4.0 },
];

export const satisfactionTrend = [
  { semester: "F24", score: 3.9, responseRate: 54 },
  { semester: "S25", score: 4.0, responseRate: 58 },
  { semester: "F25", score: 4.0, responseRate: 61 },
  { semester: "S26", score: 4.1, responseRate: 65 },
  { semester: "F26", score: 4.2, responseRate: 71 },
];

export const graduateOutcomes = {
  employed6m: 79,
  furtherStudy: 11,
  seeking: 10,
  topSectors: [
    { sector: L("Software & Cloud", "البرمجيات والحوسبة السحابية"), pct: 34 },
    { sector: L("Banking & FinTech", "البنوك والتقنية المالية"), pct: 21 },
    { sector: L("Telecom", "الاتصالات"), pct: 17 },
    { sector: L("Government digital units", "وحدات التحول الرقمي الحكومية"), pct: 13 },
    { sector: L("Startups", "الشركات الناشئة"), pct: 15 },
  ],
};

export const employerMetrics: { metric: LText; score: number; target: number }[] = [
  { metric: L("Technical competence", "الكفاءة التقنية"), score: 4.4, target: 4.2 },
  { metric: L("Teamwork & communication", "العمل الجماعي والتواصل"), score: 4.1, target: 4.0 },
  { metric: L("Problem solving", "حل المشكلات"), score: 4.5, target: 4.3 },
  { metric: L("Professional ethics", "الأخلاقيات المهنية"), score: 4.6, target: 4.4 },
  { metric: L("Overall readiness", "الجاهزية العامة"), score: 4.3, target: 4.2 },
];

export const labEvalResults: { lab: LText; cleanliness: number; equipment: number; support: number }[] = [
  { lab: L("General Labs", "المعامل العامة"), cleanliness: 4.3, equipment: 4.0, support: 4.2 },
  { lab: L("AI Research Lab", "معمل الذكاء الاصطناعي"), cleanliness: 4.6, equipment: 4.7, support: 4.4 },
  { lab: L("Cybersecurity Lab", "معمل الأمن السيبراني"), cleanliness: 4.4, equipment: 4.5, support: 4.3 },
  { lab: L("Networking Lab", "معمل الشبكات"), cleanliness: 4.1, equipment: 3.9, support: 4.0 },
];

/* ============ Demo survey (interactive) ============ */

export const demoSurveyQuestions: LikertQuestion[] = [
  { q: L("The platform is easy to navigate", "المنصة سهلة الاستكشاف"), distribution: [0, 0, 0, 0, 0], avg: 0 },
  { q: L("Information is well organized", "المعلومات منظمة جيداً"), distribution: [0, 0, 0, 0, 0], avg: 0 },
  { q: L("Loading and response speed is good", "سرعة التحميل والاستجابة جيدة"), distribution: [0, 0, 0, 0, 0], avg: 0 },
  { q: L("I would use this platform daily", "سأستخدم هذه المنصة يومياً"), distribution: [0, 0, 0, 0, 0], avg: 0 },
];

export const likertLabels: LText[] = [
  L("Strongly agree", "موافق بشدة"),
  L("Agree", "موافق"),
  L("Neutral", "محايد"),
  L("Disagree", "غير موافق"),
  L("Strongly disagree", "غير موافق بشدة"),
];

export const surveyBuilderBlocks: { type: LText; icon: string; desc: LText }[] = [
  { type: L("Multiple choice", "اختيار من متعدد"), icon: "circle", desc: L("One answer from a list", "إجابة واحدة من قائمة") },
  { type: L("Rating scale", "مقياس تقدير"), icon: "star", desc: L("1–5 or Likert scale", "مقياس 1–5 أو ليكرت") },
  { type: L("Open text", "نص مفتوح"), icon: "text", desc: L("Free-form comment box", "مربع تعليق حر") },
  { type: L("Yes / No", "نعم / لا"), icon: "toggle", desc: L("Binary question", "سؤال ثنائي") },
  { type: L("Dropdown", "قائمة منسدلة"), icon: "chevron", desc: L("Compact single select", "اختيار واحد مضغوط") },
  { type: L("Matrix", "مصفوفة"), icon: "grid", desc: L("Multiple rows, same scale", "صفوف متعددة بمقياس واحد") },
];
