import { L, type LText, type StatusKey } from "../i18n-core";

/* ============ Research projects ============ */

export type ResearchProject = {
  id: string;
  title: LText;
  pi: LText;
  team: number;
  funder: LText;
  budget: number;
  start: string;
  end: string;
  status: StatusKey;
  progress: number;
  theme: LText;
};

export const researchProjects: ResearchProject[] = [
  { id: "rp-01", title: L("Arabic Clinical NLP for Egyptian Hospitals", "معالجة لغة طبية عربية لمستشفيات مصر"), pi: L("Prof. Ahmed El-Sayed", "أ.د. أحمد السيد"), team: 7, funder: L("National Science Fund", "صندوق العلوم القومي"), budget: 4_600_000, start: "2025-09-01", end: "2027-08-31", status: "in_progress", progress: 62, theme: L("AI for Health", "الذكاء الاصطناعي للصحة") },
  { id: "rp-02", title: L("Federated Learning for Privacy-Preserving Analytics", "تعلم فيدرالي لتحليلات تحفظ الخصوصية"), pi: L("Dr. Karim Ashraf", "د. كريم أشرف"), team: 5, funder: L("IU Research Fund", "صندوق أبحاث الجامعة"), budget: 1_900_000, start: "2026-02-01", end: "2027-01-31", status: "in_progress", progress: 48, theme: L("Trustworthy AI", "ذكاء اصطناعي موثوق") },
  { id: "rp-03", title: L("Zero-Trust Architecture for Critical Infrastructure", "معمارية الثقة الصفرية للبنى الحيوية"), pi: L("Assoc. Prof. Nadia Rashed", "أ.د. نادية راشد"), team: 6, funder: L("Ministry of Digital Economy", "وزارة الاقتصاد الرقمي"), budget: 3_800_000, start: "2026-05-01", end: "2028-04-30", status: "in_progress", progress: 25, theme: L("Cybersecurity", "الأمن السيبراني") },
  { id: "rp-04", title: L("Urban Mobility Digital Twin for Greater Cairo", "توأم رقمي للحركة الحضرية للقاهرة الكبرى"), pi: L("Dr. Hazem Abdel-Latif", "د. حازم عبد اللطيف"), team: 8, funder: L("Nile Tech Group", "مجموعة نايل تك"), budget: 2_700_000, start: "2025-06-01", end: "2027-05-31", status: "in_progress", progress: 74, theme: L("Smart Cities", "المدن الذكية") },
  { id: "rp-05", title: L("Explainable AI for Agricultural Advisory", "ذكاء اصطناعي تفسيري للإرشاد الزراعي"), pi: L("Dr. Mostafa Ezzat", "د. مصطفى عزت"), team: 4, funder: L("IU Research Fund", "صندوق أبحاث الجامعة"), budget: 1_100_000, start: "2026-01-01", end: "2026-12-31", status: "in_progress", progress: 80, theme: L("AI for Food", "الذكاء الاصطناعي للغذاء") },
  { id: "rp-06", title: L("On-Device Speech Recognition for Arabic Dialects", "تعرف على الكلام على الجهاز للهجات العربية"), pi: L("Assoc. Prof. Youssef Tawfik", "أ.د. يوسف توفيق"), team: 5, funder: L("ITIDA Grant", "منحة ITIDA"), budget: 1_200_000, start: "2024-10-01", end: "2026-09-30", status: "completed", progress: 100, theme: L("Speech & NLP", "الكلام واللغة") },
  { id: "rp-07", title: L("Quantum-Resistant Protocols for FinTech", "بروتوكولات مقاومة للكم للتقنية المالية"), pi: L("Dr. Dina Kamel", "د. دينا كامل"), team: 4, funder: L("Delta Bank", "بنك الدلتا"), budget: 2_200_000, start: "2026-09-01", end: "2028-08-31", status: "in_progress", progress: 12, theme: L("Cryptography", "التشفير") },
  { id: "rp-08", title: L("Computing Education with Generative AI Tutors", "تعليم الحوسبة بمعلمين توليديين"), pi: L("Dr. Laila Mahmoud", "د. ليلى محمود"), team: 3, funder: L("Unfunded / internal", "غير ممول / داخلي"), budget: 300_000, start: "2026-03-01", end: "2027-02-28", status: "in_progress", progress: 55, theme: L("Computing Education", "تعليم الحوسبة") },
];

export const researchTeamsSummary = {
  totalResearchers: 68,
  activeTeams: 24,
  postgradResearchers: 120,
  coAuthoredIndustryPct: 38,
};

/* ============ Publications ============ */

export type PublicationItem = {
  id: string;
  title: LText;
  authors: LText;
  venue: LText;
  year: number;
  type: LText;
  quartile: LText;
  doi: string;
};

export const recentPublications: PublicationItem[] = [
  { id: "pub-1", title: L("Efficient Transformer Compression for Low-Resource Arabic", "ضغط محوّلات فعال للعربية محدودة الموارد"), authors: L("A. Hassan, H. Fouad, Y. Kamal", "أ. حسن، ه. فؤاد، ي. كمال"), venue: L("JKSU — Computer Science", "JKSU — علوم الحاسب"), year: 2026, type: L("Journal", "دورية"), quartile: L("Q1", "Q1"), doi: "10.1016/j.jksuci.2026.05.011" },
  { id: "pub-2", title: L("Federated Learning for Privacy-Preserving Hospital Networks", "التعلم الفيدرالي لشبكات مستشفيات تحفظ الخصوصية"), authors: L("A. Hassan, M. Ezzat", "أ. حسن، م. عزت"), venue: L("IEEE Access", "IEEE Access"), year: 2026, type: L("Journal", "دورية"), quartile: L("Q1", "Q1"), doi: "10.1109/ACCESS.2026.3344551" },
  { id: "pub-3", title: L("Zero-Trust Microsegmentation for Campus Networks", "تجزئة دقيقة بثقة صفرية لشبكات الجامعات"), authors: L("N. Rashed, D. Kamel", "ن. راشد، د. كامل"), venue: L("IUJCIT", "مجلة الجامعة"), year: 2026, type: L("Journal", "دورية"), quartile: L("Local", "محلية"), doi: "10.55555/iujcit.7.3.103" },
  { id: "pub-4", title: L("Arabic Sign Language Translation with Multi-Modal Attention", "ترجمة لغة الإشارة العربية بآليات انتباه متعددة الوسائط"), authors: L("Y. Kamal, K. Soliman", "ي. كمال، ك. سليمان"), venue: L("ICE-AI 2026", "ICE-AI 2026"), year: 2026, type: L("Conference", "مؤتمر"), quartile: L("Core B", "Core B"), doi: "10.1145/iceai2026.114" },
  { id: "pub-5", title: L("Data Governance Maturity in Egyptian Enterprises", "نضج حوكمة البيانات في المؤسسات المصرية"), authors: L("M. Zaki, R. Nassar", "م. زكي، ر. نصر"), venue: L("IUJCIT", "مجلة الجامعة"), year: 2026, type: L("Journal", "دورية"), quartile: L("Local", "محلية"), doi: "10.55555/iujcit.7.3.104" },
  { id: "pub-6", title: L("Feature Drift Monitoring in Production ML Systems", "مراقبة انحراف الخصائص في أنظمة تعلم الآلة الإنتاجية"), authors: L("H. Abdel-Latif, M. Ezzat", "ح. عبد اللطيف، م. عزت"), venue: L("DSAA 2026", "DSAA 2026"), year: 2026, type: L("Conference", "مؤتمر"), quartile: L("Core A", "Core A"), doi: "10.1109/DSAA.2026.0221" },
  { id: "pub-7", title: L("Energy-Aware Scheduling for Campus GPU Clusters", "جدولة واعية بالطاقة لعناقيد الجامعة الرسومية"), authors: L("A. Hassan, L. Saeed", "أ. حسن، ل. سعيد"), venue: L("Journal of Systems Architecture", "Journal of Systems Architecture"), year: 2026, type: L("Journal", "دورية"), quartile: L("Q2", "Q2"), doi: "10.1016/j.sysarc.2026.103152" },
  { id: "pub-8", title: L("Lightweight Authentication for IoT Healthcare Kits", "مصادقة خفيفة لأطقم إنترنت الأشياء الطبية"), authors: L("D. Kamel, N. Rashed", "د. كامل، ن. راشد"), venue: L("IEEE IoT Journal", "IEEE IoT Journal"), year: 2026, type: L("Journal", "دورية"), quartile: L("Q1", "Q1"), doi: "10.1109/JIOT.2026.2201177" },
];

/* ============ Patents ============ */

export const patents = [
  { id: "pt-1", title: L("System and method for on-device Arabic speech processing", "نظام وطريقة لمعالجة الكلام العربي على الجهاز"), inventors: L("Y. Kamal, A. Hassan", "ي. كمال، أ. حسن"), filed: "2025-03-11", number: "EG-PAT-2025-03417", status: "pending" as StatusKey },
  { id: "pt-2", title: L("Privacy-preserving federated analytics protocol", "بروتوكول تحليلات فيدرالية يحفظ الخصوصية"), inventors: L("A. Hassan, K. Ashraf", "أ. حسن، ك. أشرف"), filed: "2024-09-02", number: "EG-PAT-2024-02881", status: "granted" as StatusKey },
  { id: "pt-3", title: L("Adaptive sign-language glove with haptic feedback", "قفاز لغة إشارة تكيفي بتغذية لمسية"), inventors: L("Students team — supervised by K. Soliman", "فريق طلاب — بإشراف ك. سليمان"), filed: "2026-06-20", number: "EG-PAT-2026-04002", status: "pending" as StatusKey },
];

/* ============ Funding ============ */

export const fundingSources = [
  { source: L("National Science Fund", "صندوق العلوم القومي"), amount: 9_200_000, projects: 6 },
  { source: L("IU Research Fund", "صندوق أبحاث الجامعة"), amount: 12_500_000, projects: 11 },
  { source: L("Industry partners", "شركاء الصناعة"), amount: 6_800_000, projects: 5 },
  { source: L("Government grants", "منح حكومية"), amount: 3_800_000, projects: 2 },
];

export const researchKpis = {
  totalFunding: 28_500_000,
  activeProjects: 24,
  papers2026: 47,
  citations2026: 874,
  patents: 3,
  successRate: 46,
};

/* ============ Innovation activities ============ */

export const innovationActivities = [
  { id: "in-1", title: L("FCIT Hackathon 2026 — AI for Accessibility", "هاكاثون الكلية 2026 — ذكاء اصطناعي لسهولة الوصول"), date: "2026-10-02", participants: 180, outcome: L("3 startups formed", "3 شركات ناشئة"), status: "completed" as StatusKey },
  { id: "in-2", title: L("Pre-accelerator cohort 3", "الدفعة الثالثة من التسريع الأولي"), date: "2026-11-15", participants: 42, outcome: L("10 teams, 6 mentors", "10 فرق، 6 مرشدين"), status: "in_progress" as StatusKey },
  { id: "in-3", title: L("Digital literacy caravans — Qalyubia", "قوافل محاصنة رقمية — القليوبية"), date: "2026-11-08", participants: 320, outcome: L("800 citizens YTD", "800 مواطن هذا العام"), status: "in_progress" as StatusKey },
  { id: "in-4", title: L("Startup demo day with Nile Tech", "يوم عروض الشركات الناشئة مع نايل تك"), date: "2026-12-18", participants: 0, outcome: L("6 teams pitching", "6 فرق تعرض"), status: "scheduled" as StatusKey },
];
