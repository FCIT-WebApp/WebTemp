import { L, type LText, type StatusKey } from "../i18n-core";

export type RankKey = "professor" | "associate" | "assistant" | "lecturer" | "ta";

export const rankLabels: Record<RankKey, LText> = {
  professor: L("Professor", "أستاذ"),
  associate: L("Associate Professor", "أستاذ مشارك"),
  assistant: L("Assistant Professor", "أستاذ مساعد"),
  lecturer: L("Lecturer", "مدرس"),
  ta: L("Teaching Assistant", "معيد"),
};

export type StaffMember = {
  id: string;
  name: LText;
  rank: RankKey;
  dep: string;
  specialization: LText;
  email: string;
  office: string;
  hIndex: number;
  publications: number;
  scholar: string;
  scopus: string;
  orcid: string;
  since: number;
};

export const staffMembers: StaffMember[] = [
  { id: "stf-01", name: L("Prof. Dr. Ahmed El-Sayed Hassan", "أ.د. أحمد السيد حسن"), rank: "professor", dep: "cs", specialization: L("Artificial Intelligence & Machine Learning", "الذكاء الاصطناعي وتعلم الآلة"), email: "ahmed.hassan@demo.invalid", office: "C4-301", hIndex: 24, publications: 96, scholar: "8xKq_1wAAAAJ", scopus: "6504321098", orcid: "0000-0002-4455-1122", since: 2010 },
  { id: "stf-02", name: L("Prof. Dr. Sarah Ibrahim Abdel-Rahman", "أ.د. سارة إبراهيم عبد الرحمن"), rank: "professor", dep: "is", specialization: L("Information Systems & Digital Transformation", "نظم المعلومات والتحول الرقمي"), email: "sarah.ibrahim@demo.invalid", office: "C4-205", hIndex: 21, publications: 84, scholar: "3mNp_2yAAAAJ", scopus: "6504321099", orcid: "0000-0002-4455-1123", since: 2011 },
  { id: "stf-03", name: L("Assoc. Prof. Dr. Mona Adly Zaki", "أ.د. منى عدلي زكي"), rank: "associate", dep: "is", specialization: L("Enterprise Systems & Business Analytics", "نظم المؤسسات وتحليلات الأعمال"), email: "mona.zaki@demo.invalid", office: "C4-208", hIndex: 17, publications: 61, scholar: "5aQr_3zAAAAJ", scopus: "6504321100", orcid: "0000-0002-4455-1124", since: 2013 },
  { id: "stf-04", name: L("Assoc. Prof. Dr. Youssef Tawfik Kamal", "أ.د. يوسف توفيق كمال"), rank: "associate", dep: "ai", specialization: L("Natural Language Processing", "معالجة اللغات الطبيعية"), email: "youssef.kamal@demo.invalid", office: "C4-310", hIndex: 19, publications: 73, scholar: "7bLm_4wAAAAJ", scopus: "6504321101", orcid: "0000-0002-4455-1125", since: 2012 },
  { id: "stf-05", name: L("Assoc. Prof. Dr. Nadia Medhat Rashed", "أ.د. نادية مدحت راشد"), rank: "associate", dep: "csy", specialization: L("Network Security & Cryptography", "أمن الشبكات والتشفير"), email: "nadia.rashed@demo.invalid", office: "C4-402", hIndex: 16, publications: 58, scholar: "9cTn_5vAAAAJ", scopus: "6504321102", orcid: "0000-0002-4455-1126", since: 2014 },
  { id: "stf-06", name: L("Dr. Hazem Fawzi Abdel-Latif", "د. حازم فوزي عبد اللطيف"), rank: "assistant", dep: "ds", specialization: L("Data Mining & Big Data", "تنقيب البيانات والبيانات الضخمة"), email: "hazem.abdellatif@demo.invalid", office: "C4-501", hIndex: 12, publications: 41, scholar: "1dVp_6uAAAAJ", scopus: "6504321103", orcid: "0000-0002-4455-1127", since: 2018 },
  { id: "stf-07", name: L("Dr. Laila Mahmoud Saeed", "د. ليلى محمود سعيد"), rank: "assistant", dep: "cs", specialization: L("Software Engineering", "هندسة البرمجيات"), email: "laila.saeed@demo.invalid", office: "C4-305", hIndex: 11, publications: 38, scholar: "2eWq_7tAAAAJ", scopus: "6504321104", orcid: "0000-0002-4455-1128", since: 2019 },
  { id: "stf-08", name: L("Dr. Karim Ashraf Soliman", "د. كريم أشرف سليمان"), rank: "assistant", dep: "ai", specialization: L("Computer Vision", "الرؤية الحاسوبية"), email: "karim.soliman@demo.invalid", office: "C4-312", hIndex: 13, publications: 44, scholar: "4fXs_8rAAAAJ", scopus: "6504321105", orcid: "0000-0002-4455-1129", since: 2018 },
  { id: "stf-09", name: L("Dr. Dina Hosny Kamel", "د. دينا حسني كامل"), rank: "lecturer", dep: "csy", specialization: L("Applied Cryptography", "التشفير التطبيقي"), email: "dina.kamel@demo.invalid", office: "C4-405", hIndex: 8, publications: 26, scholar: "6gYt_9sAAAAJ", scopus: "6504321106", orcid: "0000-0002-4455-1130", since: 2020 },
  { id: "stf-10", name: L("Dr. Mostafa Gamal Ezzat", "د. مصطفى جمال عزت"), rank: "lecturer", dep: "ds", specialization: L("Big Data Engineering", "هندسة البيانات الضخمة"), email: "mostafa.ezzat@demo.invalid", office: "C4-503", hIndex: 7, publications: 22, scholar: "8hZu_0aAAAAJ", scopus: "6504321107", orcid: "0000-0002-4455-1131", since: 2021 },
  { id: "stf-11", name: L("Dr. Rania Sobhy Nassar", "د. رانية صبحي نصر"), rank: "lecturer", dep: "is", specialization: L("Business Intelligence", "ذكاء الأعمال"), email: "rania.nassar@demo.invalid", office: "C4-210", hIndex: 7, publications: 20, scholar: "0iAv_1bAAAAJ", scopus: "6504321108", orcid: "0000-0002-4455-1132", since: 2021 },
  { id: "stf-12", name: L("Eng. Hagar Waleed Fouad", "م. هاجر وليد فؤاد"), rank: "ta", dep: "ai", specialization: L("Machine Learning (MSc candidate)", "تعلم الآلة (طالبة ماجستير)"), email: "hagar.fouad@demo.invalid", office: "C4-315", hIndex: 3, publications: 6, scholar: "2jBw_2cAAAAJ", scopus: "6504321109", orcid: "0000-0002-4455-1133", since: 2023 },
];

/* ---------- Detailed profile for the featured member (stf-01) ---------- */

export type Qualification = { degree: LText; field: LText; institution: LText; year: number };
export type Publication = {
  title: LText;
  venue: LText;
  year: number;
  type: LText;
  quartile?: LText;
};
export type CommitteeMembership = { name: LText; role: LText; since: number };
export type Award = { title: LText; body: LText; year: number };
export type TrainingCourse = { title: LText; provider: LText; hours: number; year: number };
export type Conference = { name: LText; location: LText; year: number; role: LText };

export const featuredProfile = {
  member: staffMembers[0],
  bio: L(
    "Prof. Ahmed El-Sayed Hassan is a Professor of Computer Science and founding director of the AI Research Lab. His work on efficient deep learning for Arabic NLP has produced more than 90 publications, 3 patents and sustained collaborations with industry and hospitals. He leads the faculty's AI curriculum redesign and supervises 9 postgraduate researchers.",
    "أ.د. أحمد السيد حسن أستاذ علوم الحاسب ومدير مؤسس لمعمل أبحاث الذكاء الاصطناعي. أبحاثه في التعلم العميق الفعال لمعالجة العربية أنتجت أكثر من 90 منشوراً و3 براءات اختراع وشراكات مستمرة مع الصناعة والمستشفيات. يقود إعادة تصميم مناهج الذكاء الاصطناعي بالكلية ويشرف على 9 باحثين في الدراسات العليا."
  ),
  qualifications: [
    { degree: L("PhD Computer Science", "دكتوراه علوم الحاسب"), field: L("Machine Learning", "تعلم الآلة"), institution: L("Cairo University", "جامعة القاهرة"), year: 2009 },
    { degree: L("MSc Computer Science", "ماجستير علوم الحاسب"), field: L("Neural Networks", "الشبكات العصبية"), institution: L("Ain Shams University", "جامعة عين شمس"), year: 2004 },
    { degree: L("BSc Computer Science", "بكالوريوس علوم الحاسب"), field: L("Computer Science", "علوم الحاسب"), institution: L("Ain Shams University", "جامعة عين شمس"), year: 2001 },
  ] as Qualification[],
  publications: [
    { title: L("Efficient Transformer Compression for Low-Resource Arabic", "ضغط محوّلات فعال للعربية محدودة الموارد"), venue: L("Journal of King Saud University — CS", "مجلة جامعة الملك سعود — علوم الحاسب"), year: 2026, type: L("Journal", "دورية"), quartile: L("Q1", "Q1") },
    { title: L("Federated Learning for Privacy-Preserving Hospital Networks", "التعلم الفيدرالي لشبكات مستشفيات تحفظ الخصوصية"), venue: L("IEEE Access", "IEEE Access"), year: 2026, type: L("Journal", "دورية"), quartile: L("Q1", "Q1") },
    { title: L("Arabic Sign Language Translation with Multi-Modal Attention", "ترجمة لغة الإشارة العربية بآليات انتباه متعددة الوسائط"), venue: L("ICE-AI 2026", "ICE-AI 2026"), year: 2026, type: L("Conference", "مؤتمر") },
    { title: L("Curriculum Learning Strategies for Code-Switched Text", "استراتيجيات التعلم التدريجي للنصوص المختلطة"), venue: L("Natural Language Engineering", "Natural Language Engineering"), year: 2025, type: L("Journal", "دورية"), quartile: L("Q2", "Q2") },
    { title: L("A Survey of Energy-Efficient Inference on Edge Devices", "مسح للاستدلال الموفر للطاقة على الأجهزة الطرفية"), venue: L("ACM Computing Surveys", "ACM Computing Surveys"), year: 2025, type: L("Journal", "دورية"), quartile: L("Q1", "Q1") },
    { title: L("Explainable Crop Disease Detection for Smart Agriculture", "كشف أمراض المحاصيل القابل للتفسير للزراعة الذكية"), venue: L("Computers and Electronics in Agriculture", "Computers and Electronics in Agriculture"), year: 2024, type: L("Journal", "دورية"), quartile: L("Q1", "Q1") },
    { title: L("Knowledge Distillation for On-Device Speech Recognition", "تقطير المعرفة للتعرف على الكلام على الأجهزة"), venue: L("INTERSPEECH", "INTERSPEECH"), year: 2023, type: L("Conference", "مؤتمر") },
    { title: L("Deep Architectures for Historical Arabic Manuscript OCR", "معمارات عميقة للتعرف على المخطوطات العربية التاريخية"), venue: L("Pattern Recognition Letters", "Pattern Recognition Letters"), year: 2022, type: L("Journal", "دورية"), quartile: L("Q2", "Q2") },
  ] as Publication[],
  projects: [
    { title: L("Arabic Clinical NLP for Egyptian Hospitals", "معالجة لغة طبية عربية لمستشفيات مصر"), funder: L("National Science Fund", "صندوق العلوم القومي"), budget: 4_600_000, status: "in_progress" as StatusKey, role: L("Principal Investigator", "الباحث الرئيسي") },
    { title: L("On-Device AI for Agricultural Advisory", "ذكاء اصطناعي على الجهاز للإرشاد الزراعي"), funder: L("IU Research Fund", "صندوق أبحاث الجامعة"), budget: 1_900_000, status: "in_progress" as StatusKey, role: L("Principal Investigator", "الباحث الرئيسي") },
    { title: L("Sign Language Learning Platform (with Community)", "منصة تعلم لغة الإشارة (مع المجتمع)"), funder: L("ITIDA Grant", "منحة ITIDA"), budget: 1_200_000, status: "completed" as StatusKey, role: L("Co-Investigator", "باحث مشارك") },
  ],
  committees: [
    { name: L("Supreme Council for AI Curriculum", "المجلس الأعلى لمناهج الذكاء الاصطناعي"), role: L("Chair", "رئيس"), since: 2023 },
    { name: L("Faculty Strategic Planning Committee", "لجنة التخطيط الاستراتيجي بالكلية"), role: L("Member", "عضو"), since: 2024 },
    { name: L("Scientific Journal Editorial Board", "هيئة تحرير المجلة العلمية"), role: L("Editor", "محرر"), since: 2021 },
  ] as CommitteeMembership[],
  awards: [
    { title: L("University Award for Scientific Excellence", "جائزة الجامعة للتميز العلمي"), body: L("Innovation University", "جامعة الإبتكار"), year: 2025 },
    { title: L("Best Paper Award — ICE-AI", "جائزة أفضل ورقة — ICE-AI"), body: L("Intl. Conference on Emerging AI", "المؤتمر الدولي للذكاء الاصطناعي الناشئ"), year: 2024 },
    { title: L("Google Research Award for Arabic NLP", "منحة جوجل البحثية لمعالجة العربية"), body: L("Google Research", "جوجل للأبحاث"), year: 2022 },
  ] as Award[],
  training: [
    { title: L("Responsible AI Governance", "حوكمة الذكاء الاصطناعي المسؤول"), provider: L("IEEE Academy", "أكاديمية IEEE"), hours: 16, year: 2026 },
    { title: L("Research Supervision Masterclass", "الإشراف البحثي — ورشة متقدمة"), provider: L("IU CTL", "مركز تطوير التدريس"), hours: 12, year: 2025 },
    { title: L("Deep Learning Specialization", "تخصص التعلم العميق"), provider: L("Coursera — DeepLearning.AI", "كورسيرا — DeepLearning.AI"), hours: 120, year: 2022 },
  ] as TrainingCourse[],
  conferences: [
    { name: L("ICE-AI 2026", "ICE-AI 2026"), location: L("Dubai, UAE", "دبي، الإمارات"), year: 2026, role: L("Session Chair", "رئيس جلسة") },
    { name: L("ACL 2025", "ACL 2025"), location: L("Vienna, Austria", "فيينا، النمسا"), year: 2025, role: L("Presenter", "مقدم ورقة") },
    { name: L("ACM MENA Compute", "ACM MENA Compute"), location: L("Riyadh, KSA", "الرياض، السعودية"), year: 2024, role: L("Keynote Speaker", "متحدث رئيسي") },
  ] as Conference[],
  teaching: [
    { course: L("CS 101 — Introduction to Computing", "CS 101 — مدخل إلى الحوسبة"), term: L("Fall 2026", "خريف 2026"), students: 214 },
    { course: L("CS 451 — Deep Learning", "CS 451 — التعلم العميق"), term: L("Fall 2026", "خريف 2026"), students: 68 },
    { course: L("CS 602 — Advanced ML (MSc)", "CS 602 — تعلم آلي متقدم (ماجستير)"), term: L("Spring 2026", "ربيع 2026"), students: 31 },
  ],
  supervision: {
    phd: 3,
    msc: 6,
    completed: 11,
  },
};

/* ---------- Generic profile generator for other members ---------- */

const qualPools: Record<string, Qualification[]> = {
  is: [
    { degree: L("PhD Information Systems", "دكتوراه نظم المعلومات"), field: L("Information Systems", "نظم المعلومات"), institution: L("Helwan University", "جامعة حلوان"), year: 2015 },
    { degree: L("MSc Information Systems", "ماجستير نظم المعلومات"), field: L("Database Systems", "قواعد البيانات"), institution: L("Cairo University", "جامعة القاهرة"), year: 2010 },
  ],
  csy: [
    { degree: L("PhD Computer Science", "دكتوراه علوم الحاسب"), field: L("Cryptography", "التشفير"), institution: L("Ain Shams University", "جامعة عين شمس"), year: 2016 },
    { degree: L("MSc Cybersecurity", "ماجستير الأمن السيبراني"), field: L("Network Security", "أمن الشبكات"), institution: L("Cairo University", "جامعة القاهرة"), year: 2011 },
  ],
  ds: [
    { degree: L("PhD Data Science", "دكتوراه علم البيانات"), field: L("Data Mining", "تنقيب البيانات"), institution: L("University of Alexandria", "جامعة الإسكندرية"), year: 2019 },
    { degree: L("MSc Statistics & Computing", "ماجستير الإحصاء والحوسبة"), field: L("Statistical Learning", "التعلم الإحصائي"), institution: L("Cairo University", "جامعة القاهرة"), year: 2014 },
  ],
  default: [
    { degree: L("PhD Computer Science", "دكتوراه علوم الحاسب"), field: L("Computer Science", "علوم الحاسب"), institution: L("Cairo University", "جامعة القاهرة"), year: 2018 },
    { degree: L("MSc Computer Science", "ماجستير علوم الحاسب"), field: L("Computing", "الحوسبة"), institution: L("Ain Shams University", "جامعة عين شمس"), year: 2013 },
  ],
};

const pubPools: Record<string, Publication[]> = {
  is: [
    { title: L("ERP Adoption Maturity in Egyptian SMEs", "نضج تبنّي تخطيط موارد المؤسسات في المنشآت المصرية"), venue: L("Journal of IS in Emerging Economies", "دورة نظم المعلومات في الاقتصادات الناشئة"), year: 2026, type: L("Journal", "دورية"), quartile: L("Q2", "Q2") },
    { title: L("Dashboards that Decisions Trust: A Field Study", "لوحات معلومات تثق بها القرارات: دراسة ميدانية"), venue: L("ISD 2026", "ISD 2026"), year: 2026, type: L("Conference", "مؤتمر") },
    { title: L("Digital Transformation Readiness Index for Public Sector", "مؤشر جاهزية التحول الرقمي للقطاع العام"), venue: L("Government Information Quarterly", "Government Information Quarterly"), year: 2025, type: L("Journal", "دورية"), quartile: L("Q1", "Q1") },
  ],
  csy: [
    { title: L("Lightweight Authentication for IoT Healthcare Kits", "مصادقة خفيفة لأطقم إنترنت الأشياء الطبية"), venue: L("IEEE IoT Journal", "IEEE IoT Journal"), year: 2026, type: L("Journal", "دورية"), quartile: L("Q1", "Q1") },
    { title: L("Honeypot Insights into Campus Network Threats", "رؤى مصائد الشبكة لتهديدات شبكات الجامعات"), venue: L("EuroS&PW", "EuroS&PW"), year: 2025, type: L("Conference", "مؤتمر") },
    { title: L("Post-Quantum Migration Paths for Academic PKI", "مسارات الترحيل لما بعد الكم لبنية مفاتيح الجامعات"), venue: L("Journal of Information Security", "دورية أمن المعلومات"), year: 2025, type: L("Journal", "دورية"), quartile: L("Q2", "Q2") },
  ],
  ds: [
    { title: L("Scalable Clustering for Urban Mobility Traces", "تجميع قابل للتوسع لبيانات الحركة الحضرية"), venue: L("Big Data Research", "Big Data Research"), year: 2026, type: L("Journal", "دورية"), quartile: L("Q2", "Q2") },
    { title: L("Feature Drift Monitoring in Production ML Systems", "مراقبة انحراف الخصائص في أنظمة تعلم الآلة الإنتاجية"), venue: L("DSAA 2026", "DSAA 2026"), year: 2026, type: L("Conference", "مؤتمر") },
    { title: L("Open Data Quality Dimensions for City Dashboards", "أبعاد جودة البيانات المفتوحة لمدن ذكية"), venue: L("Government Information Quarterly", "Government Information Quarterly"), year: 2025, type: L("Journal", "دورية"), quartile: L("Q1", "Q1") },
  ],
  default: [
    { title: L("Explainable Models for Student Performance Prediction", "نماذج قابلة للتفسير لتوقع أداء الطلاب"), venue: L("IEEE Transactions on Education", "IEEE Transactions on Education"), year: 2026, type: L("Journal", "دورية"), quartile: L("Q1", "Q1") },
    { title: L("Micro-credentials in CS Curricula: A Longitudinal Study", "الشهادات المصغرة في مناهج الحاسب: دراسة طولية"), venue: L("SIGCSE", "SIGCSE"), year: 2025, type: L("Conference", "مؤتمر") },
    { title: L("Energy-Aware Scheduling for Campus GPU Clusters", "جدولة واعية بالطاقة لعناقيد الجامعة الرسومية"), venue: L("Journal of Systems Architecture", "Journal of Systems Architecture"), year: 2025, type: L("Journal", "دورية"), quartile: L("Q2", "Q2") },
  ],
};

export function getMemberProfile(m: StaffMember) {
  if (m.id === "stf-01") return featuredProfile;
  const pool = qualPools[m.dep] || qualPools.default;
  const pubs = pubPools[m.dep] || pubPools.default;
  return {
    member: m,
    bio: L(
      `${m.name.en} serves the faculty since ${m.since}, teaching and conducting research in ${m.specialization.en}. (Simulated demonstration profile.)`,
      `${m.name.ar} يعمل بالكلية منذ عام ${m.since}، ويقوم بالتدريس والبحث في ${m.specialization.ar}. (ملف تجريبي محاكى.)`
    ),
    qualifications: pool,
    publications: pubs,
    projects: [],
    committees: [
      { name: L("Department Academic Committee", "اللجنة العلمية للقسم"), role: L("Member", "عضو"), since: m.since + 2 },
    ] as CommitteeMembership[],
    awards: [
      { title: L("Faculty Teaching Recognition", "تكريم الكلية للتدريس"), body: L("Innovation University", "جامعة الإبتكار"), year: 2024 },
    ] as Award[],
    training: [
      { title: L("Active Learning Strategies", "استراتيجيات التعلم النشط"), provider: L("IU CTL", "مركز تطوير التدريس"), hours: 10, year: 2025 },
    ] as TrainingCourse[],
    conferences: [
      { name: L("National Computing Conference", "المؤتمر القومي للحوسبة"), location: L("Cairo, Egypt", "القاهرة، مصر"), year: 2025, role: L("Presenter", "مقدم ورقة") },
    ] as Conference[],
    teaching: [],
    supervision: null,
  };
}
