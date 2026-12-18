import { L, type LText, type StatusKey } from "../i18n-core";

export const journalInfo = {
  name: L(
    "IU Journal of Computing and Information Technology",
    "مجلة جامعة الإبتكار للحاسبات وتقنية المعلومات"
  ),
  shortName: "IUJCIT",
  issn: "2735-1042",
  eissn: "2735-1050",
  founded: 2019,
  frequency: L("Quarterly", "فصلية"),
  access: L("Open Access — no APC until 2027", "وصول مفتوح — بدون رسوم نشر حتى 2027"),
  publisher: L("Innovation University Press", "دار نشر جامعة الإبتكار"),
  scope: L(
    "IUJCIT publishes original research in all areas of computing and information technology: artificial intelligence, data science, cybersecurity, software engineering, information systems and computing education. The journal applies double-blind peer review by at least two independent reviewers and publishes in English with extended Arabic abstracts.",
    "تنشر المجلة أبحاثاً أصلية في جميع مجالات الحاسبات وتقنية المعلومات: الذكاء الاصطناعي وعلم البيانات والأمن السيبراني وهندسة البرمجيات ونظم المعلومات وتعليم الحوسبة. تعتمد المجلة مراجعة مزدوجة التعمية من محكمين اثنين على الأقل وتنشر بالإنجليزية مع ملخصات عربية موسعة."
  ),
  indexing: [L("Index Copernicus (demo)", "إنديكس كوبرنيكوس (تجريبي)"), L("Google Scholar", "جوجل سكولار"), L("DOAJ — application submitted", "DOAJ — طلب قيد")]  ,
  stats: {
    submissions2026: 96,
    acceptanceRate: 34,
    avgReviewWeeks: 9,
    downloads: 41200,
  },
};

/* ============ Editorial board ============ */

export type BoardMember = { name: LText; role: LText; affiliation: LText; country: LText };

export const editorialBoard: BoardMember[] = [
  { name: L("Prof. Dr. Mahmoud Kamel El-Sherif", "أ.د. محمود كامل الشريف"), role: L("Editor-in-Chief", "رئيس التحرير"), affiliation: L("Innovation University", "جامعة الإبتكار"), country: L("Egypt", "مصر") },
  { name: L("Prof. Dr. Ahmed El-Sayed Hassan", "أ.د. أحمد السيد حسن"), role: L("Associate Editor — AI & ML", "محرر مشارك — الذكاء الاصطناعي"), affiliation: L("Innovation University", "جامعة الإبتكار"), country: L("Egypt", "مصر") },
  { name: L("Assoc. Prof. Dr. Nadia Medhat Rashed", "أ.د. نادية مدحت راشد"), role: L("Associate Editor — Security", "محرر مشارك — الأمن"), affiliation: L("Innovation University", "جامعة الإبتكار"), country: L("Egypt", "مصر") },
  { name: L("Prof. Dr. Layla Al-Mansouri", "أ.د. ليلى المنصوري"), role: L("Editorial Board", "هيئة التحرير"), affiliation: L("Gulf Tech University", "جامعة الخليج التقنية"), country: L("UAE", "الإمارات") },
  { name: L("Prof. Dr. Kenneth Osei", "أ.د. كينيث أوسي"), role: L("Editorial Board", "هيئة التحرير"), affiliation: L("Accra Institute of Technology", "معهد أكرا للتقنية"), country: L("Ghana", "غانا") },
  { name: L("Assoc. Prof. Dr. Sofia Marchetti", "أ.د. صوفيا ماركيتي"), role: L("Editorial Board", "هيئة التحرير"), affiliation: L("Politecnico di Torino", "بوليتكنيكو تورينو"), country: L("Italy", "إيطاليا") },
  { name: L("Assoc. Prof. Dr. Youssef Tawfik Kamal", "أ.د. يوسف توفيق كمال"), role: L("Editorial Board", "هيئة التحرير"), affiliation: L("Innovation University", "جامعة الإبتكار"), country: L("Egypt", "مصر") },
  { name: L("Dr. Hazem Fawzi Abdel-Latif", "د. حازم فوزي عبد اللطيف"), role: L("Managing Editor", "المحرر الإداري"), affiliation: L("Innovation University", "جامعة الإبتكار"), country: L("Egypt", "مصر") },
];

export const reviewersNote = L(
  "84 active reviewers — 60% external, from 14 countries. Median review turnaround: 21 days.",
  "84 محكماً نشطاً — 60% من خارج الجامعة ومن 14 دولة. وسيط زمن التحكيم: 21 يوماً."
);

/* ============ Peer review workflow ============ */

export const reviewWorkflow: { step: LText; desc: LText; duration: LText }[] = [
  { step: L("Submission", "التقديم"), desc: L("Author submits manuscript via the portal", "يقدم الباحث المخطوط عبر البوابة"), duration: L("—", "—") },
  { step: L("Editor Screening", "فرز المحرر"), desc: L("Scope check, plagiarism scan (iThenticate)", "فحص النطاق وكشف الانتحال"), duration: L("3–5 days", "3–5 أيام") },
  { step: L("Peer Review", "التحكيم"), desc: L("Double-blind review by 2–3 reviewers", "تحكيم مزدوج التعمية من محكمين اثنين أو ثلاثة"), duration: L("4–6 weeks", "4–6 أسابيع") },
  { step: L("Revisions", "التعديلات"), desc: L("Author revises and responds to comments", "يعدّل الباحث ويرد على الملاحظات"), duration: L("2–4 weeks", "2–4 أسابيع") },
  { step: L("Decision", "القرار"), desc: L("Accept / minor / major / reject", "قبول أو تعديلات طفيفة أو جوهرية أو رفض"), duration: L("1 week", "أسبوع") },
  { step: L("Production", "الإنتاج"), desc: L("Copyediting, layout, DOI registration", "تحرير لغوي وإخراج وتسجيل DOI"), duration: L("2–3 weeks", "2–3 أسابيع") },
];

export type SubmissionStatus = "screening" | "review" | "revision" | "accepted" | "rejected";

export const sampleSubmission = {
  id: "IUJCIT-2026-0187",
  title: L(
    "Adaptive Offloading for Latency-Sensitive Edge AI Applications",
    "تفريغ تكيفي لتطبيقات الذكاء الاصطناعي الطرفية الحساسة لزمن الاستجابة"
  ),
  author: L("Dr. Karim Ashraf Soliman", "د. كريم أشرف سليمان"),
  submitted: "2026-10-12",
  currentStage: 2,
  timeline: [
    { label: L("Submitted", "قُدّم"), date: "2026-10-12", done: true },
    { label: L("Screening passed", "اجتاز الفرز"), date: "2026-10-16", done: true },
    { label: L("Under review (R1, R2)", "قيد التحكيم (محكمان)"), date: "2026-10-17", done: true },
    { label: L("Reviews returned", "عودة التحكيم"), date: "2026-11-20", done: true },
    { label: L("Minor revisions requested", "طلبت تعديلات طفيفة"), date: "2026-11-21", done: false },
    { label: L("Final decision", "القرار النهائي"), date: null, done: false },
  ],
  reviewers: [
    { code: "R1", score: 8.5, recommendation: L("Minor revisions", "تعديلات طفيفة"), status: "completed" as StatusKey },
    { code: "R2", score: 7.0, recommendation: L("Minor revisions", "تعديلات طفيفة"), status: "completed" as StatusKey },
  ],
};

/* ============ Issues & articles ============ */

export type Article = {
  id: string;
  title: LText;
  authors: LText;
  doi: string;
  pages: string;
  type: LText;
  citations: number;
  views: number;
};

export type Issue = {
  id: string;
  volume: number;
  issue: number;
  date: string;
  label: LText;
  articles: Article[];
  status: StatusKey;
};

export const issues: Issue[] = [
  {
    id: "v7i3",
    volume: 7,
    issue: 3,
    date: "2026-10-30",
    label: L("Volume 7 — Issue 3 (October 2026)", "المجلد 7 — العدد 3 (أكتوبر 2026)"),
    status: "active",
    articles: [
      { id: "a1", title: L("Efficient Transformer Compression for Low-Resource Arabic", "ضغط محوّلات فعال للعربية محدودة الموارد"), authors: L("A. Hassan, H. Fouad, et al.", "أ. حسن، ه. فؤاد، وآخرون"), doi: "10.55555/iujcit.7.3.101", pages: "1–14", type: L("Original", "أصلي"), citations: 3, views: 612 },
      { id: "a2", title: L("Federated Learning for Privacy-Preserving Hospital Networks", "التعلم الفيدرالي لشبكات مستشفيات تحفظ الخصوصية"), authors: L("A. Hassan, M. Ezzat", "أ. حسن، م. عزت"), doi: "10.55555/iujcit.7.3.102", pages: "15–27", type: L("Original", "أصلي"), citations: 2, views: 544 },
      { id: "a3", title: L("Zero-Trust Microsegmentation for Campus Networks", "تجزئة دقيقة بثقة صفرية لشبكات الجامعات"), authors: L("N. Rashed, D. Kamel", "ن. راشد، د. كامل"), doi: "10.55555/iujcit.7.3.103", pages: "28–39", type: L("Original", "أصلي"), citations: 1, views: 388 },
      { id: "a4", title: L("Data Governance Maturity in Egyptian Enterprises", "نضج حوكمة البيانات في المؤسسات المصرية"), authors: L("M. Zaki, R. Nassar", "م. زكي، ر. نصر"), doi: "10.55555/iujcit.7.3.104", pages: "40–52", type: L("Case study", "دراسة حالة"), citations: 0, views: 297 },
      { id: "a5", title: L("Explainable Crop Disease Detection: A Survey", "كشف أمراض المحاصيل القابل للتفسير: مسح"), authors: L("K. Soliman, H. Abdel-Latif", "ك. سليمان، ح. عبد اللطيف"), doi: "10.55555/iujcit.7.3.105", pages: "53–68", type: L("Survey", "مسحي"), citations: 1, views: 421 },
      { id: "a6", title: L("Computing Education with Micro-Credentials: Evidence from IU", "تعليم الحوسبة بالشهادات المصغرة: أدلة من الجامعة"), authors: L("L. Saeed, S. Ibrahim", "ل. سعيد، س. إبراهيم"), doi: "10.55555/iujcit.7.3.106", pages: "69–80", type: L("Original", "أصلي"), citations: 0, views: 233 },
    ],
  },
  {
    id: "v7i2",
    volume: 7,
    issue: 2,
    date: "2026-07-31",
    label: L("Volume 7 — Issue 2 (July 2026)", "المجلد 7 — العدد 2 (يوليو 2026)"),
    status: "closed",
    articles: [
      { id: "b1", title: L("Arabic Sign Language Translation with Multi-Modal Attention", "ترجمة لغة الإشارة العربية بآليات انتباه متعددة الوسائط"), authors: L("Y. Kamal, K. Soliman", "ي. كمال، ك. سليمان"), doi: "10.55555/iujcit.7.2.201", pages: "1–15", type: L("Original", "أصلي"), citations: 6, views: 1104 },
      { id: "b2", title: L("Feature Drift Monitoring in Production ML Systems", "مراقبة انحراف الخصائص في أنظمة تعلم الآلة الإنتاجية"), authors: L("H. Abdel-Latif, M. Ezzat", "ح. عبد اللطيف، م. عزت"), doi: "10.55555/iujcit.7.2.202", pages: "16–28", type: L("Original", "أصلي"), citations: 4, views: 869 },
      { id: "b3", title: L("Post-Quantum Migration Paths for Academic PKI", "مسارات الترحيل لما بعد الكم لبنية مفاتيح الجامعات"), authors: L("D. Kamel, N. Rashed", "د. كامل، ن. راشد"), doi: "10.55555/iujcit.7.2.203", pages: "29–41", type: L("Original", "أصلي"), citations: 3, views: 752 },
      { id: "b4", title: L("Digital Transformation Readiness of Public Sector Units", "جاهزية وحدات القطاع العام للتحول الرقمي"), authors: L("S. Ibrahim, M. Zaki", "س. إبراهيم، م. زكي"), doi: "10.55555/iujcit.7.2.204", pages: "42–55", type: L("Case study", "دراسة حالة"), citations: 5, views: 933 },
    ],
  },
  {
    id: "v7i1",
    volume: 7,
    issue: 1,
    date: "2026-04-30",
    label: L("Volume 7 — Issue 1 (April 2026)", "المجلد 7 — العدد 1 (أبريل 2026)"),
    status: "closed",
    articles: [
      { id: "c1", title: L("Energy-Aware Scheduling for Campus GPU Clusters", "جدولة واعية بالطاقة لعناقيد الجامعة الرسومية"), authors: L("A. Hassan, L. Saeed", "أ. حسن، ل. سعيد"), doi: "10.55555/iujcit.7.1.301", pages: "1–13", type: L("Original", "أصلي"), citations: 7, views: 1281 },
      { id: "c2", title: L("Explainable Models for Student Performance Prediction", "نماذج قابلة للتفسير لتوقع أداء الطلاب"), authors: L("H. Abdel-Latif, R. Nassar", "ح. عبد اللطيف، ر. نصر"), doi: "10.55555/iujcit.7.1.302", pages: "14–26", type: L("Original", "أصلي"), citations: 9, views: 1455 },
      { id: "c3", title: L("Honeypot Insights into Campus Network Threats", "رؤى مصائد الشبكة لتهديدات شبكات الجامعات"), authors: L("N. Rashed", "ن. راشد"), doi: "10.55555/iujcit.7.1.303", pages: "27–38", type: L("Original", "أصلي"), citations: 4, views: 822 },
    ],
  },
];

export const submissionGuidelines: LText[] = [
  L("Original, unpublished manuscripts not under review elsewhere.", "مخطوطات أصلية غير منشورة وغير خاضعة للتحكيم في مكان آخر."),
  L("English, 6–14 pages in the two-column IUJCIT template.", "بالإنجليزية من 6 إلى 14 صفحة بقالب المجلة ذي العمودين."),
  L("Extended Arabic abstract (300–500 words) is required.", "يلزم ملخص عربي موسع (300–500 كلمة)."),
  L("Structured abstract ≤ 250 words with up to 6 keywords.", "ملخص منظم ≤ 250 كلمة مع 6 كلمات مفتاحية كحد أقصى."),
  L("Data availability statement and ethics approval where applicable.", "إفصاح عن توافر البيانات وموافقة أخلاقيات عند الانطباق."),
  L("References in IEEE citation style.", "المراجع بأسلوب توثيق IEEE."),
  L("Submit via the journal portal — submission-to-first-decision median is 9 weeks.", "التقديم عبر بوابة المجلة — وسيط الزمن من التقديم إلى القرار الأول 9 أسابيع."),
];
