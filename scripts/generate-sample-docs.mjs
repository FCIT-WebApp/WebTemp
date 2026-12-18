/**
 * Generates the ILLUSTRATIVE sample PDF documents used by the demo document
 * library (academic regulations, study plans, quality documents).
 * Each PDF is bilingual (English + Arabic) and watermarked "Illustrative
 * sample — not an official document".
 *
 *   node scripts/generate-sample-docs.mjs
 * Requires Playwright with Chromium (CHROME_PATH may point to Chrome).
 */
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "public", "documents");
mkdirSync(out, { recursive: true });

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const font = (p) => readFileSync(path.join(root, "node_modules", p)).toString("base64");
const tajawal = font("@fontsource/tajawal/files/tajawal-arabic-400-normal.woff2");
const tajawalBold = font("@fontsource/tajawal/files/tajawal-arabic-700-normal.woff2");
const outfit = font("@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2");
const logo = readFileSync(path.join(root, "public", "brand", "iu-logo.png")).toString("base64");

const levels = (track) => [
  ["Level 1", "المستوى الأول", ["Programming Fundamentals", "Discrete Mathematics", "Introduction to Computing", "Academic English", "Calculus I"]],
  ["Level 2", "المستوى الثاني", ["Data Structures", "Object-Oriented Programming", "Databases", "Probability & Statistics", "Digital Logic"]],
  ["Level 3", "المستوى الثالث", ["Algorithms", "Operating Systems", "Computer Networks", "Software Engineering", `${track} Foundations`]],
  ["Level 4", "المستوى الرابع", [`Advanced ${track}`, `${track} Project Studio`, "Professional Ethics", "Elective", "Graduation Project"]],
];

const DOCS = [
  {
    file: "academic-regulations-2026-2027.pdf",
    en: "Academic Regulations — Bachelor of Science in Computers & Information Technology",
    ar: "اللائحة الأكاديمية — بكالوريوس العلوم في الحاسبات وتكنولوجيا المعلومات",
    sections: [
      ["Credit-hour system", "نظام الساعات المعتمدة", "The programme totals 145 credit hours and is taught in English. The structure below is an illustrative sample prepared for the demonstration platform.", "يبلغ إجمالي البرنامج 145 ساعة معتمدة ويُدرَّس باللغة الإنجليزية. البنود التالية نموذج توضيحي أُعد لمنصة العرض."],
      ["Registration", "التسجيل", "Students register each semester with their academic advisor within the published registration window.", "يسجل الطالب كل فصل دراسي بالتنسيق مع مرشده الأكاديمي خلال فترة التسجيل المعلنة."],
      ["Attendance", "الحضور", "Attendance requirements, excuses and their consequences are defined by the approved regulations.", "تحدد اللائحة المعتمدة متطلبات الحضور والأعذار وما يترتب عليها."],
      ["Assessment", "التقييم", "Courses combine continuous assessment, practical work and final examinations according to each course specification.", "تجمع المقررات بين التقييم المستمر والأعمال التطبيقية والامتحانات النهائية وفق توصيف كل مقرر."],
      ["Graduation", "التخرج", "Graduation requires completing all programme credit hours and requirements with the minimum cumulative grade set by the regulations.", "يتطلب التخرج استيفاء جميع الساعات والمتطلبات بالحد الأدنى للمعدل التراكمي المحدد في اللائحة."],
    ],
  },
  ...["Artificial Intelligence|الذكاء الاصطناعي|ai", "Cybersecurity|الأمن السيبراني|cybersecurity", "Data Science|علم البيانات|data-science"].map((s) => {
    const [en, ar, slug] = s.split("|");
    return {
      file: `study-plan-${slug}.pdf`,
      en: `Study Plan — ${en} specialisation`,
      ar: `الخطة الدراسية — تخصص ${ar}`,
      table: levels(en),
      sections: [["About this plan", "عن هذه الخطة", "Illustrative level-by-level plan for the demonstration platform. The approved study plan will replace this file.", "خطة توضيحية حسب المستويات لمنصة العرض، وستحل محلها الخطة الدراسية المعتمدة."]],
    };
  }),
  {
    file: "quality-policy.pdf",
    en: "Quality Policy",
    ar: "سياسة الجودة",
    sections: [
      ["Commitment", "الالتزام", "The Faculty commits to continuous improvement of teaching, learning, research and community service.", "تلتزم الكلية بالتحسين المستمر للتعليم والتعلم والبحث العلمي وخدمة المجتمع."],
      ["Evidence-based improvement", "التحسين القائم على الأدلة", "Decisions are informed by evidence, indicators and stakeholder feedback collected through the quality system.", "تُبنى القرارات على الأدلة والمؤشرات وآراء الأطراف المعنية التي يجمعها نظام الجودة."],
      ["Responsibilities", "المسؤوليات", "Quality responsibilities are shared by the Dean's office, the quality unit, departments and programme teams.", "تتشارك مسؤوليات الجودة إدارة الكلية ووحدة الجودة والأقسام وفرق البرامج."],
    ],
  },
  {
    file: "self-study-summary.pdf",
    en: "Self-Study Summary",
    ar: "ملخص الدراسة الذاتية",
    sections: [
      ["Purpose", "الغرض", "Summarises the Faculty's self-assessment against its adopted standards and the resulting improvement plan.", "يلخص التقييم الذاتي للكلية وفق المعايير المعتمدة وخطة التحسين الناتجة عنه."],
      ["Method", "المنهجية", "Committees collected evidence, reviewed indicators and consulted students, staff and employers.", "جمعت اللجان الأدلة وراجعت المؤشرات واستطلعت آراء الطلاب والعاملين وجهات التوظيف."],
      ["Next steps", "الخطوات التالية", "Improvement actions are tracked in the platform's quality module.", "تُتابع إجراءات التحسين من خلال وحدة الجودة في المنصة."],
    ],
  },
  {
    file: "programme-specification-bsc-cit.pdf",
    en: "Programme Specification — BSc Computers & Information Technology",
    ar: "توصيف برنامج بكالوريوس الحاسبات وتكنولوجيا المعلومات",
    sections: [
      ["Overview", "نظرة عامة", "English-taught programme of 145 credit hours with specialisations in Artificial Intelligence, Cybersecurity and Data Science.", "برنامج يُدرَّس بالإنجليزية بإجمالي 145 ساعة معتمدة بتخصصات الذكاء الاصطناعي والأمن السيبراني وعلم البيانات."],
      ["Intended outcomes", "المخرجات المستهدفة", "Illustrative outcomes: analyse computing problems, design and build software systems, apply AI and data methods, work professionally and ethically.", "مخرجات توضيحية: تحليل المشكلات الحاسوبية، وتصميم النظم البرمجية وبناؤها، وتطبيق أساليب الذكاء الاصطناعي والبيانات، والعمل بمهنية وأخلاقية."],
    ],
  },
];

const css = `
@font-face { font-family: Tajawal; src: url(data:font/woff2;base64,${tajawal}) format("woff2"); font-weight: 400; }
@font-face { font-family: Tajawal; src: url(data:font/woff2;base64,${tajawalBold}) format("woff2"); font-weight: 700; }
@font-face { font-family: Outfit; src: url(data:font/woff2;base64,${outfit}) format("woff2"); font-weight: 100 900; }
@page { size: A4; margin: 18mm 16mm; }
body { font-family: Outfit, Tajawal, sans-serif; color: #111; font-size: 11pt; line-height: 1.55; }
.page { page-break-after: always; position: relative; }
.page:last-child { page-break-after: auto; }
header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #654b99; padding-bottom: 10px; }
header img { height: 42px; }
.tag { background: #f14d20; color: #fff; font-weight: 700; font-size: 8.5pt; padding: 4px 8px; border-radius: 4px; }
h1 { color: #3f2d63; font-size: 19pt; margin: 18px 0 4px; }
.sub { color: #696969; font-size: 9.5pt; margin: 0 0 14px; }
h2 { color: #654b99; font-size: 12.5pt; margin: 16px 0 4px; }
table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 10pt; }
th, td { border: 1px solid #e6e0f2; padding: 6px 8px; text-align: start; vertical-align: top; }
th { background: #f3f0f9; color: #3f2d63; }
.wm { position: fixed; top: 45%; left: 0; right: 0; text-align: center; font-size: 46pt; color: rgba(101,75,153,0.07); transform: rotate(-24deg); font-weight: 700; }
footer { margin-top: 26px; font-size: 8.5pt; color: #696969; border-top: 1px solid #e6e0f2; padding-top: 6px; }
[dir=rtl] { font-family: Tajawal, sans-serif; }
`;

function page(d, lang) {
  const ar = lang === "ar";
  const rows = d.table ? `<table><thead><tr><th>${ar ? "المستوى" : "Level"}</th><th>${ar ? "المقررات (توضيحية)" : "Courses (illustrative)"}</th></tr></thead><tbody>${d.table.map(([en, a, cs]) => `<tr><td>${ar ? a : en}</td><td>${cs.join(" · ")}</td></tr>`).join("")}</tbody></table>` : "";
  return `<section class="page" dir="${ar ? "rtl" : "ltr"}" lang="${lang}">
    <div class="wm">${ar ? "نموذج توضيحي" : "ILLUSTRATIVE SAMPLE"}</div>
    <header><img src="data:image/png;base64,${logo}" alt=""><span class="tag">${ar ? "نموذج توضيحي — ليس وثيقة رسمية" : "Illustrative sample — not an official document"}</span></header>
    <h1>${ar ? d.ar : d.en}</h1>
    <p class="sub">${ar ? "كلية الحاسبات وتكنولوجيا المعلومات — جامعة الإبتكار · العام الجامعي 2026/2027 · الإصدار 1.0" : "Faculty of Computers & Information Technology — Innovation University · Academic year 2026/2027 · Version 1.0"}</p>
    ${d.sections.map(([en, a, ben, bar]) => `<h2>${ar ? a : en}</h2><p>${ar ? bar : ben}</p>`).join("")}
    ${rows}
    <footer>${ar ? "أُعدت هذه الوثيقة لأغراض العرض فقط. تُستبدل بالوثيقة المعتمدة عند رفعها من خلال نظام إدارة المحتوى." : "Prepared for demonstration only. Replace with the approved document through the content management system."}</footer>
  </section>`;
}

/* Illustrative publications (no real study, result or citation). */
const PUBS = [
  ["illustrative-arabic-sign-language-recognition", "Illustrative paper: Arabic sign-language recognition from video", "Karim Ashraf, Youssef Kamal", "Illustrative journal, 2025"],
  ["illustrative-arabic-question-answering", "Illustrative paper: Question answering for Arabic course materials", "Nour Samy, Laila Saeed", "Illustrative conference proceedings, 2026"],
  ["illustrative-campus-network-anomaly-detection", "Illustrative paper: Anomaly detection for campus networks", "Tarek Zaki, Omar Fathy", "Illustrative journal, 2025"],
];
function pubPage([, title, authors, venue]) {
  const para = (t) => `<p>${t}</p>`;
  return `<section class="page" dir="ltr" lang="en">
    <div class="wm">ILLUSTRATIVE — NOT A REAL PAPER</div>
    <header><img src="data:image/png;base64,${logo}" alt=""><span class="tag">Illustrative demonstration publication — not a real paper</span></header>
    <h1>${title}</h1>
    <p class="sub">${authors} · ${venue} · Faculty of Computers & Information Technology, Innovation University</p>
    <h2>Abstract</h2>${para("This illustrative abstract shows where the abstract of a faculty publication appears. It does not describe a real study; no data, result or citation is implied.")}
    <h2>1. Introduction</h2>${para("Placeholder text demonstrating the layout of a downloadable publication on the faculty website.")}
    <h2>2. Method</h2>${para("Placeholder text. The real paper, when uploaded through the CMS, replaces this file.")}
    <h2>3. Results</h2>${para("Placeholder text. No results are reported in this demonstration document.")}
    <footer>Prepared for demonstration only · نموذج توضيحي لأغراض العرض فقط</footer>
  </section>`;
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"] });
const pg = await browser.newPage();
const only = process.argv[2];
if (only !== "publications") {
  for (const d of DOCS) {
    await pg.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${page(d, "en")}${page(d, "ar")}</body></html>`, { waitUntil: "load" });
    await pg.pdf({ path: path.join(out, d.file), format: "A4", printBackground: true });
    console.log("wrote", d.file);
  }
}
mkdirSync(path.join(out, "publications"), { recursive: true });
for (const p of PUBS) {
  await pg.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${pubPage(p)}</body></html>`, { waitUntil: "load" });
  await pg.pdf({ path: path.join(out, "publications", `${p[0]}.pdf`), format: "A4", printBackground: true });
  console.log("wrote publications/" + p[0] + ".pdf");
}
await browser.close();
