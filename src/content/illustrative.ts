/* ============================================================================
 * ILLUSTRATIVE CONTENT (V3.2) — demo store seed for the public website
 * ----------------------------------------------------------------------------
 * Official facts (department names, the BSc programme, 145 credit hours,
 * English instruction, the three specialisations, vision, mission and
 * strategic objectives, the Dean's verified biography, contact details,
 * social links) come from src/content/institution.ts, verified on iu.edu.eg.
 *
 * EVERYTHING ELSE here is ILLUSTRATIVE: fictional people, laboratories,
 * projects, publications, partnerships, news, events and activities written
 * so every page can be demonstrated. Each record has `illustrative: true`
 * and the website labels it on screen. No text is attributed to the real
 * Dean, no photographs of real people are used, no real organisation is
 * named as a partner, and no DOIs or citations are invented.
 * ==========================================================================*/

import { L, type LText } from "../lib/i18n-core";
import * as INST from "./institution";

type Item = Record<string, unknown>;
const lt = (en: string, ar: string): LText => L(en, ar);
const day = (offset: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};
const at = (offset: number, hour = 10) => `${day(offset)}T${String(hour).padStart(2, "0")}:00:00+02:00`;
const PUBLISHED = { status: "published", illustrative: true } as const;
const IMG = (p: string) => `/illustrations/${p}.jpg`;

export type MediaItem = {
  id: string;
  type: "image" | "video";
  url: string;
  thumbnail?: string | null;
  title?: LText | null;
  caption?: LText | null;
  alt?: LText | null;
  external?: boolean;
};

const img = (id: string, path: string, caption: LText, alt?: LText): MediaItem =>
  ({ id, type: "image", url: path, caption, alt: alt ?? caption });
const video = (id: string, file: string, title: LText): MediaItem =>
  ({ id, type: "video", url: `/media/${file}.mp4`, thumbnail: `/media/${file}-poster.jpg`, title, caption: title });

/* ---------------------------------------------------------------------------
 * Departments (official names; descriptions illustrative)
 * -------------------------------------------------------------------------*/

const DEPT_TEXT: Record<string, { about: LText; focus: LText; areas: LText[]; image: string; email: string }> = {
  cs: {
    focus: lt("Algorithms, software systems and computing foundations.", "الخوارزميات والنظم البرمجية وأسس الحوسبة."),
    about: lt(
      "The Department of Computer Science teaches the foundations every computing graduate relies on — programming, algorithms, data structures, operating systems and software engineering — and connects them to modern practice through studio-style projects and industry-reviewed capstones.",
      "يُدرِّس قسم علوم الحاسب الأسس التي يعتمد عليها كل خريج في الحوسبة — البرمجة والخوارزميات وهياكل البيانات ونظم التشغيل وهندسة البرمجيات — ويربطها بالممارسة الحديثة من خلال مشروعات تطبيقية ومشروعات تخرج يراجعها متخصصون من الصناعة."),
    areas: [lt("Software engineering", "هندسة البرمجيات"), lt("Algorithms & complexity", "الخوارزميات والتعقيد"), lt("Distributed systems", "النظم الموزعة"), lt("Computer networks", "شبكات الحاسب")],
    image: IMG("departments/department-cs"), email: "cs.department@example.invalid",
  },
  ai: {
    focus: lt("Machine learning, computer vision and intelligent systems.", "تعلم الآلة والرؤية الحاسوبية والنظم الذكية."),
    about: lt(
      "The Department of Artificial Intelligence focuses on machine learning, computer vision, natural language processing and responsible AI, with laboratory work on real datasets from the first specialisation courses.",
      "يركز قسم الذكاء الاصطناعي على تعلم الآلة والرؤية الحاسوبية ومعالجة اللغات الطبيعية والذكاء الاصطناعي المسؤول، مع عمل معملي على بيانات حقيقية منذ أولى مقررات التخصص."),
    areas: [lt("Machine learning", "تعلم الآلة"), lt("Computer vision", "الرؤية الحاسوبية"), lt("Arabic NLP", "معالجة اللغة العربية"), lt("Responsible AI", "الذكاء الاصطناعي المسؤول")],
    image: IMG("departments/department-ai"), email: "ai.department@example.invalid",
  },
  is: {
    focus: lt("Information systems, data management and digital transformation.", "نظم المعلومات وإدارة البيانات والتحول الرقمي."),
    about: lt(
      "The Department of Information Systems prepares graduates to analyse organisations, design information systems and lead digital transformation, combining databases, business analytics, cybersecurity governance and enterprise architecture.",
      "يُعد قسم نظم المعلومات خريجين قادرين على تحليل المؤسسات وتصميم نظم المعلومات وقيادة التحول الرقمي، بالجمع بين قواعد البيانات وتحليلات الأعمال وحوكمة الأمن السيبراني وبنية المؤسسات."),
    areas: [lt("Data management", "إدارة البيانات"), lt("Business analytics", "تحليلات الأعمال"), lt("Security governance", "حوكمة الأمن"), lt("Enterprise systems", "نظم المؤسسات")],
    image: IMG("departments/department-is"), email: "is.department@example.invalid",
  },
  di: {
    focus: lt("Digital content, archives and information services.", "المحتوى الرقمي والأرشيف وخدمات المعلومات."),
    about: lt(
      "The Department of Digital Information works on how information is created, organised, preserved and delivered digitally — digital libraries and archives, metadata, information retrieval and user-centred information services.",
      "يهتم قسم المعلومات الرقمية بكيفية إنشاء المعلومات وتنظيمها وحفظها وإتاحتها رقمياً — المكتبات والأرشيفات الرقمية والبيانات الوصفية واسترجاع المعلومات وخدمات المعلومات المتمحورة حول المستخدم."),
    areas: [lt("Digital archives", "الأرشيف الرقمي"), lt("Information retrieval", "استرجاع المعلومات"), lt("Metadata & standards", "البيانات الوصفية والمعايير"), lt("UX for information services", "تجربة المستخدم لخدمات المعلومات")],
    image: IMG("departments/department-di"), email: "di.department@example.invalid",
  },
};

const HEADS: Record<string, string> = { cs: "stf-01", ai: "stf-05", is: "stf-09", di: "stf-13" };

function departments(): Item[] {
  return INST.DEPARTMENTS.map((d) => {
    const k = d.id.replace("dept-", "");
    const t = DEPT_TEXT[k];
    return {
      id: k, slug: d.slug, code: d.code, name: lt(d.name_en, d.name_ar), order: d.sort_order,
      focus: t.focus, description: t.about, image: t.image, researchAreas: t.areas, headId: HEADS[k],
      email: t.email, location: lt("Faculty building, Innovation University campus", "مبنى الكلية، حرم جامعة الإبتكار"),
      verification: "verified", sourceUrl: d.source_url, status: "published",
      // Names are official; the descriptive texts above are illustrative.
      illustrative: true, illustrativeNote: lt("Department name verified on iu.edu.eg; description illustrative.", "اسم القسم موثق من موقع الجامعة؛ الوصف توضيحي."),
    };
  });
}

/* ---------------------------------------------------------------------------
 * Programme (official) + illustrative details
 * -------------------------------------------------------------------------*/

function programs(): Item[] {
  return INST.PROGRAMS.map((p) => ({
    id: p.id, slug: p.slug, name: lt(p.name_en, p.name_ar), summary: lt(p.summary_en, p.summary_ar),
    description: lt(p.description_en, p.description_ar), degreeLevel: p.degree_level, credits: p.credit_hours,
    years: p.duration_years, language: p.language_of_instruction, dep: null, tracks: p.tracks, careerPaths: p.career_paths,
    image: IMG("programmes/programme-cit"), verification: "verified", sourceUrl: p.source_url, status: "published",
    departments: ["cs", "ai", "is", "di"],
    objectives: [
      lt("Build strong foundations in programming, mathematics and computing systems.", "بناء أسس متينة في البرمجة والرياضيات ونظم الحوسبة."),
      lt("Develop specialist competence in AI, cybersecurity or data science.", "تنمية كفاءة تخصصية في الذكاء الاصطناعي أو الأمن السيبراني أو علم البيانات."),
      lt("Prepare graduates for professional practice through projects and internships.", "إعداد الخريجين للممارسة المهنية عبر المشروعات والتدريب الميداني."),
      lt("Foster ethical, collaborative and lifelong-learning attitudes.", "ترسيخ الأخلاقيات المهنية والعمل الجماعي والتعلم المستمر."),
    ],
    outcomes: [
      lt("Analyse a computing problem and specify requirements.", "تحليل مشكلة حاسوبية وتحديد متطلباتها."),
      lt("Design, implement and test software solutions.", "تصميم الحلول البرمجية وتنفيذها واختبارها."),
      lt("Apply AI, security or data methods in the chosen specialisation.", "تطبيق أساليب الذكاء الاصطناعي أو الأمن أو البيانات في التخصص."),
      lt("Communicate technical work clearly in English and Arabic.", "عرض العمل التقني بوضوح بالإنجليزية والعربية."),
      lt("Work effectively in teams and act professionally and ethically.", "العمل بفاعلية ضمن فريق والتصرف بمهنية وأخلاقية."),
    ],
    curriculum: [
      { title: lt("University requirements", "متطلبات الجامعة"), body: lt("Language, humanities and general education courses.", "مقررات اللغة والعلوم الإنسانية والتعليم العام.") },
      { title: lt("Core computing", "الحوسبة الأساسية"), body: lt("Programming, databases, networks, operating systems and software engineering.", "البرمجة وقواعد البيانات والشبكات ونظم التشغيل وهندسة البرمجيات.") },
      { title: lt("Specialisation", "التخصص"), body: lt("Artificial intelligence, cybersecurity or data science courses and studios.", "مقررات واستوديوهات الذكاء الاصطناعي أو الأمن السيبراني أو علم البيانات.") },
      { title: lt("Electives & graduation project", "الاختياري ومشروع التخرج"), body: lt("Electives, internship and a two-semester graduation project.", "مقررات اختيارية وتدريب ميداني ومشروع تخرج على فصلين.") },
    ],
    labIds: ["lab-1", "lab-2", "lab-3", "lab-4"],
    illustrative: true,
    illustrativeNote: lt("Name, credit hours, language, specialisations and career paths verified on iu.edu.eg; objectives, outcomes and curriculum structure illustrative.", "الاسم والساعات ولغة الدراسة والتخصصات والمسارات المهنية موثقة من موقع الجامعة؛ الأهداف والمخرجات وهيكل المنهج توضيحية."),
  }));
}

/* ---------------------------------------------------------------------------
 * Faculty members (fictional, illustrative) + the Dean (verified biography)
 * -------------------------------------------------------------------------*/

type P = [id: string, en: string, ar: string, rank: string, dep: string, interestsEn: string, interestsAr: string, profileId?: string, extra?: Item];

const PEOPLE: P[] = [
  ["stf-01", "Dr. Hany Mostafa", "د. هاني مصطفى", "associate", "cs", "Distributed systems, cloud computing, software architecture", "النظم الموزعة، الحوسبة السحابية، معمارية البرمجيات", "demo-dept_head", { position: lt("Head of the Department of Computer Science (illustrative)", "رئيس قسم علوم الحاسب (توضيحي)") }],
  ["stf-02", "Dr. Mariam Adel", "د. مريم عادل", "assistant", "cs", "Software testing, programming education", "اختبار البرمجيات، تعليم البرمجة", "demo-program_coordinator", { position: lt("Programme coordinator (illustrative)", "منسقة البرنامج (توضيحي)") }],
  ["stf-03", "Dr. Omar Fathy", "د. عمر فتحي", "lecturer", "cs", "Computer networks, network security", "شبكات الحاسب، أمن الشبكات"],
  ["stf-04", "Eng. Salma Nabil", "م. سلمى نبيل", "ta", "cs", "Algorithms, competitive programming", "الخوارزميات، البرمجة التنافسية", "demo-teaching_assistant"],
  ["stf-05", "Prof. Karim Ashraf", "أ.د. كريم أشرف", "professor", "ai", "Computer vision, deep learning", "الرؤية الحاسوبية، التعلم العميق", undefined, { position: lt("Head of the Department of Artificial Intelligence (illustrative)", "رئيس قسم الذكاء الاصطناعي (توضيحي)") }],
  ["stf-06", "Dr. Nour Samy", "د. نور سامي", "associate", "ai", "Arabic natural language processing", "معالجة اللغة العربية الطبيعية", "demo-quality_member"],
  ["stf-07", "Dr. Laila Saeed", "د. ليلى سعيد", "assistant", "ai", "Machine learning in healthcare, explainable AI", "تعلم الآلة في الرعاية الصحية، الذكاء الاصطناعي القابل للتفسير", "demo-staff"],
  ["stf-08", "Eng. Youssef Kamal", "م. يوسف كمال", "ta", "ai", "Reinforcement learning, robotics", "التعلم المعزز، الروبوتات"],
  ["stf-09", "Dr. Rania Hassan", "د. رانيا حسن", "associate", "is", "Business analytics, decision support", "تحليلات الأعمال، دعم القرار", undefined, { position: lt("Head of the Department of Information Systems (illustrative)", "رئيسة قسم نظم المعلومات (توضيحي)") }],
  ["stf-10", "Dr. Tarek Zaki", "د. طارق زكي", "assistant", "is", "Cybersecurity governance, risk management", "حوكمة الأمن السيبراني، إدارة المخاطر", "demo-multi"],
  ["stf-11", "Dr. Heba Mahmoud", "د. هبة محمود", "lecturer", "is", "Databases, data engineering", "قواعد البيانات، هندسة البيانات"],
  ["stf-12", "Eng. Mostafa Ali", "م. مصطفى علي", "ta", "is", "Enterprise systems, process mining", "نظم المؤسسات، تنقيب العمليات"],
  ["stf-13", "Dr. Amira Farouk", "د. أميرة فاروق", "associate", "di", "Digital archives, metadata standards", "الأرشيف الرقمي، معايير البيانات الوصفية", undefined, { position: lt("Head of the Department of Digital Information (illustrative)", "رئيسة قسم المعلومات الرقمية (توضيحي)") }],
  ["stf-14", "Dr. Sherif Lotfy", "د. شريف لطفي", "assistant", "di", "Information retrieval, search interfaces", "استرجاع المعلومات، واجهات البحث"],
  ["stf-15", "Dr. Dina Ramadan", "د. دينا رمضان", "lecturer", "di", "User experience, information services", "تجربة المستخدم، خدمات المعلومات"],
  ["stf-16", "Eng. Ahmed Gamal", "م. أحمد جمال", "ta", "di", "Digital preservation, web archiving", "الحفظ الرقمي، أرشفة الويب"],
];

const RANK_LABEL: Record<string, LText> = {
  professor: lt("Professor", "أستاذ"), associate: lt("Associate Professor", "أستاذ مشارك"), assistant: lt("Assistant Professor", "أستاذ مساعد"),
  lecturer: lt("Lecturer", "مدرس"), ta: lt("Teaching Assistant", "معيد"),
};

const slugOf = (en: string) => en.toLowerCase().replace(/^(prof|dr|eng)\.\s*/, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

function staffMembers(): Item[] {
  const dean = INST.LEADERSHIP[0];
  const deanItem: Item = {
    id: dean.id, slug: "lamiaa-elrefaei", name: lt(dean.full_name_en, dean.full_name_ar), rank: "professor", dep: null,
    position: lt(dean.position_en, dean.position_ar), specialization: lt(dean.research_interests_en, dean.research_interests_ar),
    bio: lt(dean.bio_en, dean.bio_ar), photo: null, email: null, leadership: true, council: true,
    councilRole: lt("Chair of the Faculty Council", "رئيس مجلس الكلية"), order: 0, verification: "verified", sourceUrl: dean.source_url,
    status: "published", illustrative: false, qualifications: [], publications: [], courses: [], links: {},
  };
  const people = PEOPLE.map(([id, en, ar, rank, dep, ien, iar, profileId, extra], i) => {
    const deptName = INST.DEPARTMENTS.find((d) => d.id === `dept-${dep}`)!;
    const isHead = HEADS[dep] === id;
    return {
      id, slug: slugOf(en), name: lt(en, ar), rank, dep, profileId: profileId ?? null,
      position: extra?.position ?? lt(`${RANK_LABEL[rank].en}, ${deptName.name_en}`, `${RANK_LABEL[rank].ar}، ${deptName.name_ar}`),
      specialization: lt(ien, iar),
      bio: lt(
        `${en} is a ${RANK_LABEL[rank].en.toLowerCase()} in the Department of ${deptName.name_en}, working on ${ien.toLowerCase()}. This profile is an illustrative example created for the demonstration platform.`,
        `${ar} ${RANK_LABEL[rank].ar} بقسم ${deptName.name_ar}، ويعمل في مجالات ${iar}. هذا الملف مثال توضيحي أُعد لمنصة العرض.`),
      photo: null, email: `${slugOf(en).split("-")[0]}.${dep}@example.invalid`, leadership: isHead, council: isHead,
      councilRole: isHead ? lt(`Head of the Department of ${deptName.name_en}`, `رئيس قسم ${deptName.name_ar}`) : null,
      order: i + 1,
      qualifications: rank === "ta"
        ? [{ degree: lt("BSc in Computer Science", "بكالوريوس علوم الحاسب"), institution: lt("Illustrative university", "جامعة توضيحية"), year: 2023 }]
        : [
            { degree: lt("PhD in Computing", "دكتوراه في الحوسبة"), institution: lt("Illustrative university", "جامعة توضيحية"), year: 2012 + (i % 8) },
            { degree: lt("MSc in Computing", "ماجستير في الحوسبة"), institution: lt("Illustrative university", "جامعة توضيحية"), year: 2008 + (i % 8) },
          ],
      publications: rank === "ta" ? [] : [
        { title: lt(`Illustrative paper on ${ien.split(",")[0].toLowerCase()}`, `بحث توضيحي في ${iar.split("،")[0]}`), venue: lt("Illustrative journal", "دورية توضيحية"), year: 2025 },
        { title: lt(`Case study in ${ien.split(",").at(-1)!.trim().toLowerCase()}`, `دراسة حالة في ${iar.split("،").at(-1)!.trim()}`), venue: lt("Illustrative conference", "مؤتمر توضيحي"), year: 2026 },
      ],
      courses: [
        lt(["Programming Fundamentals", "Data Structures", "Machine Learning", "Databases", "Digital Archives"][i % 5], ["أساسيات البرمجة", "هياكل البيانات", "تعلم الآلة", "قواعد البيانات", "الأرشيف الرقمي"][i % 5]),
        lt(["Software Engineering", "Computer Vision", "Business Analytics", "Information Retrieval", "Algorithms"][i % 5], ["هندسة البرمجيات", "الرؤية الحاسوبية", "تحليلات الأعمال", "استرجاع المعلومات", "الخوارزميات"][i % 5]),
      ],
      links: {},
      verification: "pending_approval", status: "published", illustrative: true,
    };
  });
  return [deanItem, ...people];
}

/* ---------------------------------------------------------------------------
 * Laboratories (illustrative; also used by the internal labs module)
 * -------------------------------------------------------------------------*/

function labs(): Item[] {
  const L6: [string, string, string, string, string, string, string, number, string[]][] = [
    ["lab-1", "ai-research-lab", "AI Research Lab", "معمل أبحاث الذكاء الاصطناعي", "ai", "lab-ai", "stf-05", 30, ["research-vision", "research-health"]],
    ["lab-2", "cybersecurity-operations-lab", "Cybersecurity Operations Lab", "معمل عمليات الأمن السيبراني", "is", "lab-security", "stf-10", 24, ["research-security"]],
    ["lab-3", "networking-systems-lab", "Networking & Systems Lab", "معمل الشبكات والنظم", "cs", "lab-networks", "stf-03", 30, []],
    ["lab-4", "data-science-studio", "Data Science Studio", "استوديو علم البيانات", "is", "lab-data", "stf-11", 20, ["research-learning"]],
    ["lab-5", "software-engineering-studio", "Software Engineering Studio", "استوديو هندسة البرمجيات", "cs", "lab-systems", "stf-02", 36, []],
    ["lab-6", "digital-information-lab", "Digital Information Lab", "معمل المعلومات الرقمية", "di", "lab-digital", "stf-13", 24, ["research-archives"]],
  ];
  const ov: Record<string, LText> = {
    "lab-1": lt("GPU workstations and a shared compute server for deep-learning coursework and research projects in vision and language.", "محطات عمل بمعالجات رسومية وخادم حوسبة مشترك لمقررات التعلم العميق ومشروعات بحثية في الرؤية واللغة."),
    "lab-2": lt("An isolated practice network for defensive security exercises, incident response drills and capture-the-flag training.", "شبكة تدريب معزولة لتمارين الأمن الدفاعي ومحاكاة الاستجابة للحوادث والتدريب على مسابقات التقاط العلم."),
    "lab-3": lt("Routers, switches and virtualisation hosts for hands-on networking, systems administration and cloud labs.", "موجهات ومحولات وخوادم افتراضية لتجارب الشبكات وإدارة النظم والحوسبة السحابية."),
    "lab-4": lt("Collaborative studio for data analysis, visualisation and machine-learning pipelines on real datasets.", "استوديو تعاوني لتحليل البيانات وتمثيلها وبناء مسارات تعلم الآلة على بيانات حقيقية."),
    "lab-5": lt("Team rooms and large displays for agile software projects, code reviews and capstone development.", "غرف فرق وشاشات كبيرة لمشروعات البرمجيات الرشيقة ومراجعات الكود ومشروعات التخرج."),
    "lab-6": lt("Scanning, metadata and preservation workstations for digital library and archive projects.", "محطات مسح ضوئي وبيانات وصفية وحفظ رقمي لمشروعات المكتبات والأرشيفات الرقمية."),
  };
  return L6.map(([id, slug, en, ar, dep, image, responsibleId, capacity, research], i) => ({
    id, slug, name: lt(en, ar), dep, code: en.split(" ").map((w) => w[0]).join("").toUpperCase() + "-LAB",
    room: `F-${101 + i * 7}`, capacity, pcs: capacity - (i % 3), utilization: 60 + i * 5, status: "published", operational: i === 4 ? "under_maintenance" : "operational",
    responsibleId, responsible: lt(PEOPLE.find((p) => p[0] === responsibleId)![1], PEOPLE.find((p) => p[0] === responsibleId)![2]),
    overview: ov[id], image: IMG(`labs/${image}`),
    media: [
      img(`${id}-m1`, IMG(`labs/${image}`), lt(`${en} — illustration`, `${ar} — رسم توضيحي`)),
      img(`${id}-m2`, i % 2 ? "/campus/faculty-lab.jpg" : "/campus/faculty-cs1.jpg", lt("Faculty campus (official photograph)", "حرم الكلية (صورة رسمية)")),
      img(`${id}-m3`, IMG(i % 2 ? "labs/lab-ai-2" : "labs/lab-security-2"), lt("Equipment overview — illustration", "نظرة على التجهيزات — رسم توضيحي")),
    ],
    facilities: [lt(`${capacity} student seats`, `${capacity} مقعداً للطلاب`), lt("Instructor station and projection", "منصة للمحاضر وعرض مرئي"), lt("Booking through the faculty portal", "الحجز من خلال منصة الكلية")],
    equipment: [lt("Equipment list awaiting verification", "قائمة التجهيزات بانتظار التحقق")],
    applications: [lt("Course practicals", "التطبيقات العملية للمقررات"), lt("Graduation projects", "مشروعات التخرج"), lt("Workshops and competitions", "ورش العمل والمسابقات")],
    courses: [lt(["Machine Learning", "Network Security", "Computer Networks", "Data Analytics", "Software Engineering", "Digital Archives"][i], ["تعلم الآلة", "أمن الشبكات", "شبكات الحاسب", "تحليل البيانات", "هندسة البرمجيات", "الأرشيف الرقمي"][i])],
    researchIds: research.map((r) => r.replace("research-", "rp-")),
    illustrative: true,
  }));
}

/* ---------------------------------------------------------------------------
 * Research projects & publications (illustrative)
 * -------------------------------------------------------------------------*/

const PROJECTS: [string, string, string, string, string, string, string, string[], string, string][] = [
  ["rp-vision", "arabic-sign-language-recognition", "Arabic sign-language recognition from video", "التعرف على لغة الإشارة العربية من الفيديو", "Computer Vision", "ai", "research-vision", ["stf-05", "stf-08"], "ongoing", "lab-1"],
  ["rp-nlp", "arabic-question-answering", "Question answering for Arabic course materials", "نظام إجابة عن الأسئلة لمواد المقررات العربية", "Natural Language Processing", "ai", "research-nlp", ["stf-06", "stf-07"], "ongoing", "lab-1"],
  ["rp-security", "campus-network-anomaly-detection", "Anomaly detection for campus networks", "اكتشاف السلوك الشاذ في شبكات الحرم الجامعي", "Cybersecurity", "is", "research-security", ["stf-10", "stf-03"], "ongoing", "lab-2"],
  ["rp-health", "explainable-triage-models", "Explainable models for clinical triage", "نماذج قابلة للتفسير لفرز الحالات الطبية", "Machine Learning", "ai", "research-health", ["stf-07"], "completed", "lab-1"],
  ["rp-learning", "learning-analytics-dashboard", "Learning analytics for early student support", "تحليلات التعلم للدعم المبكر للطلاب", "Data Science", "is", "research-learning", ["stf-09", "stf-11"], "ongoing", "lab-4"],
  ["rp-archives", "digital-heritage-archive", "Open digital archive for local heritage collections", "أرشيف رقمي مفتوح لمجموعات التراث المحلي", "Digital Technologies", "di", "research-archives", ["stf-13", "stf-14", "stf-16"], "ongoing", "lab-6"],
];

function researchProjects(): Item[] {
  return PROJECTS.map(([id, slug, en, ar, area, dep, image, researchers, stage, labId], i) => {
    const pi = PEOPLE.find((p) => p[0] === researchers[0])!;
    return {
      id, slug, title: lt(en, ar), area, departmentId: dep, image: IMG(`research/${image}`), researcherIds: researchers, labId,
      summary: lt(
        `An illustrative research project in ${area.toLowerCase()} carried out by faculty and students of the ${INST.DEPARTMENTS.find((d) => d.id === `dept-${dep}`)!.name_en} department.`,
        `مشروع بحثي توضيحي في مجال ${en.includes("Arabic") ? "اللغة العربية والذكاء الاصطناعي" : "الحوسبة"} ينفذه أعضاء هيئة التدريس والطلاب في قسم ${INST.DEPARTMENTS.find((d) => d.id === `dept-${dep}`)!.name_ar}.`),
      pi: lt(pi[1], pi[2]), team: researchers.length + 3, funder: lt("Internal research grant (illustrative)", "منحة بحثية داخلية (توضيحي)"),
      budget: 0, start: day(-400 + i * 30), end: day(200 + i * 40), stage, progress: stage === "completed" ? 100 : 35 + i * 9,
      theme: lt(area, area), publicationIds: [`pub-${i + 1}`], links: [],
      description: lt(
        `${en} is an illustrative research project used to demonstrate how the faculty presents its research. It describes the kind of question the team works on in ${area.toLowerCase()}, the data and methods it would use, and how students take part through graduation projects and research assistantships.\n\nThe project is hosted in the faculty laboratory listed on this page and is linked to the researchers' profiles and to related publications. All names, results and figures on this page are examples for the demonstration platform and will be replaced by the department's approved project description.`,
        `${ar} مشروع بحثي توضيحي يُستخدم لعرض الطريقة التي تقدّم بها الكلية أبحاثها. يصف نوع السؤال البحثي الذي يعمل عليه الفريق في مجال ${area}، والبيانات والأساليب المستخدمة، ومشاركة الطلاب من خلال مشروعات التخرج والمساعدة البحثية.\n\nيُنفَّذ المشروع في معمل الكلية المذكور في هذه الصفحة، ويرتبط بملفات الباحثين والمنشورات ذات الصلة. جميع الأسماء والنتائج والأرقام في هذه الصفحة أمثلة لمنصة العرض، وستُستبدل بالوصف المعتمد من القسم.`),
      media: [
        img(`${id}-m1`, IMG(`research/${image}`), lt(`${en} — illustration`, `${ar} — رسم توضيحي`)),
        img(`${id}-m2`, IMG("research/research-hero"), lt("Research at the faculty — illustration", "البحث العلمي بالكلية — رسم توضيحي")),
      ],
      ...PUBLISHED,
    };
  });
}

/** Publications. Fictional examples are labelled illustrative and have NO
 * DOI or external link (none is invented); three of them carry a watermarked
 * demonstration PDF. The Dean's publications are real, with their published
 * DOIs (verified on doi.org / the publishers' pages). */
const DEMO_PDF = new Set(["pub-1", "pub-2", "pub-3"]);
const PDF_SIZES: Record<string, number> = { "pub-1": 160332, "pub-2": 161176, "pub-3": 159851 };

export const VERIFIED_PUBLICATIONS: Item[] = [
  {
    id: "pub-dean-1", slug: "software-requirement-classification-ensemble-deep-learning",
    title: lt("One- and Two-Phase Software Requirement Classification Using Ensemble Deep Learning", "One- and Two-Phase Software Requirement Classification Using Ensemble Deep Learning"),
    authors: lt("Nouf Rahimi, Fathy Eassa, Lamiaa Elrefaei", "Nouf Rahimi, Fathy Eassa, Lamiaa Elrefaei"),
    venue: lt("Entropy, vol. 23, no. 10, article 1264 (MDPI)", "Entropy، المجلد 23، العدد 10، البحث 1264 (MDPI)"), year: 2021, kind: "journal",
    doi: "10.3390/e23101264", url: "https://www.mdpi.com/1099-4300/23/10/1264",
    scholarUrl: "https://scholar.google.com/scholar?q=%22One-+and+Two-Phase+Software+Requirement+Classification+Using+Ensemble+Deep+Learning%22",
    summary: lt("Applies ensemble deep-learning models (LSTM, BiLSTM, GRU and CNN) to classify software requirements as functional or non-functional and into finer classes, evaluated on the PROMISE dataset.",
      "يطبق نماذج تعلم عميق مجمّعة (LSTM وBiLSTM وGRU وCNN) لتصنيف متطلبات البرمجيات إلى وظيفية وغير وظيفية ثم إلى فئات أدق، مع التقييم على مجموعة بيانات PROMISE."),
    abstract: null, pdf: null, pdfUrl: null, area: "Software Engineering", departmentId: null, staffIds: ["fp-dean"],
    status: "published", illustrative: false, verification: "verified", sourceUrl: "https://doi.org/10.3390/e23101264",
  },
  {
    id: "pub-dean-2", slug: "ai-techniques-thoracic-diseases-diagnosis-survey",
    title: lt("A Survey on AI Techniques for Thoracic Diseases Diagnosis Using Medical Images", "A Survey on AI Techniques for Thoracic Diseases Diagnosis Using Medical Images"),
    authors: lt("Fatma A. Mostafa, Lamiaa A. Elrefaei, Mostafa M. Fouda, Aya Hossam", "Fatma A. Mostafa, Lamiaa A. Elrefaei, Mostafa M. Fouda, Aya Hossam"),
    venue: lt("Diagnostics, vol. 12, no. 12, article 3034 (MDPI)", "Diagnostics، المجلد 12، العدد 12، البحث 3034 (MDPI)"), year: 2022, kind: "journal",
    doi: "10.3390/diagnostics12123034", url: "https://doi.org/10.3390/diagnostics12123034",
    scholarUrl: "https://scholar.google.com/scholar?q=%22A+Survey+on+AI+Techniques+for+Thoracic+Diseases+Diagnosis+Using+Medical+Images%22",
    summary: lt("A survey of artificial-intelligence techniques used to diagnose thoracic diseases from medical images.", "مسح لتقنيات الذكاء الاصطناعي المستخدمة في تشخيص أمراض الصدر من الصور الطبية."),
    abstract: null, pdf: null, pdfUrl: null, area: "Computer Vision", departmentId: null, staffIds: ["fp-dean"],
    status: "published", illustrative: false, verification: "verified", sourceUrl: "https://doi.org/10.3390/diagnostics12123034",
  },
  {
    id: "pub-dean-3", slug: "deep-reinforcement-learning-manuscripts-image-classification",
    title: lt("Deep reinforcement learning approach for manuscripts image classification and retrieval", "Deep reinforcement learning approach for manuscripts image classification and retrieval"),
    authors: lt("Manal M. Khayyat, Lamiaa A. Elrefaei", "Manal M. Khayyat, Lamiaa A. Elrefaei"),
    venue: lt("Multimedia Tools and Applications, vol. 81, no. 11, pp. 15395–15417 (Springer)", "Multimedia Tools and Applications، المجلد 81، العدد 11، ص 15395–15417 (Springer)"), year: 2022, kind: "journal",
    doi: "10.1007/s11042-022-12572-1", url: "https://doi.org/10.1007/s11042-022-12572-1",
    scholarUrl: "https://scholar.google.com/scholar?q=%22Deep+reinforcement+learning+approach+for+manuscripts+image+classification+and+retrieval%22",
    summary: lt("Uses deep reinforcement learning to classify and retrieve images of manuscripts.", "يستخدم التعلم المعزز العميق لتصنيف صور المخطوطات واسترجاعها."),
    abstract: null, pdf: null, pdfUrl: null, area: "Computer Vision", departmentId: null, staffIds: ["fp-dean"],
    status: "published", illustrative: false, verification: "verified", sourceUrl: "https://doi.org/10.1007/s11042-022-12572-1",
  },
];

function publications(): Item[] {
  const demo = PROJECTS.map(([pid, slug, en, ar, area, dep, , researchers], i) => {
    const id = `pub-${i + 1}`;
    return {
      id, slug: `illustrative-${slug}`, title: lt(`Illustrative paper: ${en}`, `بحث توضيحي: ${ar}`),
      authors: lt(researchers.map((r) => PEOPLE.find((p) => p[0] === r)![1].replace(/^(Prof|Dr|Eng)\.\s*/, "")).join(", "),
        researchers.map((r) => PEOPLE.find((p) => p[0] === r)![2].replace(/^(أ\.د\.|د\.|م\.)\s*/, "")).join("، ")),
      venue: lt(i % 2 ? "Illustrative conference proceedings" : "Illustrative journal", i % 2 ? "وقائع مؤتمر توضيحي" : "دورية توضيحية"),
      year: 2025 + (i % 2), kind: i % 2 ? "conference" : "journal", type: lt(i % 2 ? "Conference" : "Journal", i % 2 ? "مؤتمر" : "دورية"), quartile: lt("—", "—"),
      doi: "", url: null, scholarUrl: null, pdfUrl: null,
      abstract: lt(
        `This is an illustrative abstract written for the demonstration platform. It shows how an abstract for work on ${en.toLowerCase()} would appear: the problem, the approach, the data used and the main findings. No real study, result or citation is implied.`,
        `هذا ملخص توضيحي كُتب لمنصة العرض، ويُظهر كيف يبدو ملخص بحث في موضوع «${ar}»: المشكلة والمنهج والبيانات المستخدمة وأهم النتائج. لا يشير إلى دراسة أو نتيجة أو استشهاد حقيقي.`),
      summary: null,
      pdf: DEMO_PDF.has(id) ? { url: `/documents/publications/illustrative-${slug}.pdf`, name: `illustrative-${slug}.pdf`, size: PDF_SIZES[id] ?? 0, type: "application/pdf" } : null,
      area, departmentId: dep, staffIds: researchers, projectId: pid, ...PUBLISHED,
    };
  });
  return [...VERIFIED_PUBLICATIONS, ...demo];
}

/* ---------------------------------------------------------------------------
 * Partnerships (fictional organisations)
 * -------------------------------------------------------------------------*/

function partnershipCategories(): Item[] {
  return [
    ["pc-industry", "Industry partnerships", "شراكات الصناعة"], ["pc-academic", "Academic partnerships", "الشراكات الأكاديمية"],
    ["pc-research", "Research collaborations", "التعاون البحثي"], ["pc-technology", "Technology partners", "شركاء التكنولوجيا"],
    ["pc-community", "Community partnerships", "الشراكات المجتمعية"],
  ].map(([id, en, ar], i) => ({ id, name: lt(en, ar), order: i + 1, status: "active" }));
}

function partnerships(): Item[] {
  const P8: [string, string, string, string, string, string[], string[], string][] = [
    ["nile-data-labs", "Nile Data Labs", "مختبرات النيل للبيانات", "pc-industry", "Data engineering internships and co-supervised capstones.", ["Data engineering", "Internships"], ["Summer internship programme", "Two co-supervised capstones per year"], "active"],
    ["delta-cloud-systems", "Delta Cloud Systems", "دلتا للأنظمة السحابية", "pc-technology", "Cloud lab credits and certification preparation for students.", ["Cloud computing", "Certification"], ["Cloud credits for the systems lab", "Certification workshops"], "active"],
    ["sinai-secure", "Sinai Secure", "سيناء للأمن", "pc-industry", "Security operations training and capture-the-flag mentoring.", ["Cybersecurity", "Training"], ["CTF mentoring", "Guest lectures"], "active"],
    ["cairo-health-informatics", "Cairo Health Informatics", "القاهرة للمعلوماتية الصحية", "pc-research", "Joint research on explainable clinical decision support.", ["Healthcare AI", "Research"], ["Joint research project", "Shared anonymised datasets"], "mou"],
    ["red-sea-robotics", "Red Sea Robotics", "البحر الأحمر للروبوتات", "pc-technology", "Robotics kits and competition sponsorship.", ["Robotics", "Competitions"], ["Robotics club sponsorship"], "active"],
    ["east-delta-university-network", "East Delta University Network", "شبكة جامعات شرق الدلتا", "pc-academic", "Student exchange days and joint seminars.", ["Academic exchange", "Seminars"], ["Joint seminar series"], "planned"],
    ["ramadan-industrial-hub", "Ramadan Industrial Hub", "مركز رمضان الصناعي", "pc-community", "Digital-skills workshops for local SMEs delivered by students.", ["Community service", "Digital skills"], ["SME digital-skills workshops"], "active"],
    ["open-code-community", "Open Code Community", "مجتمع الكود المفتوح", "pc-community", "Open-source contribution sprints and mentoring.", ["Open source", "Mentoring"], ["Contribution sprints"], "active"],
  ];
  const AR: Record<string, string> = {
    "nile-data-labs": "تدريب ميداني في هندسة البيانات ومشروعات تخرج بإشراف مشترك.",
    "delta-cloud-systems": "أرصدة لمعامل الحوسبة السحابية وإعداد الطلاب للشهادات المهنية.",
    "sinai-secure": "تدريب على عمليات الأمن وإرشاد في مسابقات التقاط العلم.",
    "cairo-health-informatics": "بحث مشترك في نظم دعم القرار الطبي القابلة للتفسير.",
    "red-sea-robotics": "أطقم روبوتات ورعاية للمسابقات.",
    "east-delta-university-network": "أيام لتبادل الطلاب وندوات مشتركة.",
    "ramadan-industrial-hub": "ورش مهارات رقمية للمنشآت الصغيرة يقدمها الطلاب.",
    "open-code-community": "جولات مساهمة في البرمجيات المفتوحة وإرشاد.",
  };
  return P8.map(([slug, en, ar, cat, den, areas, acts, st], i) => ({
    id: `pt-${i + 1}`, slug, name: lt(en, ar), categoryId: cat, description: lt(den, AR[slug]),
    areas: areas.map((a) => lt(a, a)), activities: acts.map((a) => lt(a, a)),
    logo: `/illustrations/partners/${slug === "open-code-community" ? "open-code-egypt" : slug}.svg`, website: null, partnerStatus: st,
    projectIds: slug === "cairo-health-informatics" ? ["rp-health"] : [], order: i + 1, ...PUBLISHED,
  }));
}

/* ---------------------------------------------------------------------------
 * Documents (sample PDFs in /public/documents)
 * -------------------------------------------------------------------------*/

function academicDocuments(): Item[] {
  const D: [string, string, string, string, string, number, string | null][] = [
    ["doc-regulations", "regulations", "Academic Regulations 2026/2027", "اللائحة الأكاديمية 2026/2027", "academic-regulations-2026-2027.pdf", 193501, null],
    ["doc-plan-ai", "study_plan", "Study plan — Artificial Intelligence", "الخطة الدراسية — الذكاء الاصطناعي", "study-plan-ai.pdf", 215141, "ai"],
    ["doc-plan-cyber", "study_plan", "Study plan — Cybersecurity", "الخطة الدراسية — الأمن السيبراني", "study-plan-cybersecurity.pdf", 213855, "is"],
    ["doc-plan-ds", "study_plan", "Study plan — Data Science", "الخطة الدراسية — علم البيانات", "study-plan-data-science.pdf", 212721, "is"],
    ["doc-quality-policy", "quality", "Quality policy", "سياسة الجودة", "quality-policy.pdf", 177666, null],
    ["doc-self-study", "quality", "Self-study summary", "ملخص الدراسة الذاتية", "self-study-summary.pdf", 175480, null],
    ["doc-prog-spec", "programme", "Programme specification — BSc CIT", "توصيف البرنامج — بكالوريوس الحاسبات وتكنولوجيا المعلومات", "programme-specification-bsc-cit.pdf", 186755, null],
  ];
  return D.map(([id, category, en, ar, file, size, dep], i) => ({
    id, category, title: lt(`${en} (illustrative sample)`, `${ar} (نموذج توضيحي)`),
    description: lt("Illustrative sample prepared for the demonstration platform — replace with the approved document.", "نموذج توضيحي أُعد لمنصة العرض — يُستبدل بالوثيقة المعتمدة."),
    academicYear: "2026/2027", version: "1.0", file: { url: `/documents/${file}`, name: file, size, type: "application/pdf" },
    departmentId: dep, programId: "prog-bsc-cit", track: category === "study_plan" ? ["Artificial Intelligence", "Cybersecurity", "Data Science"][i - 1] : null,
    order: i + 1, ...PUBLISHED,
  }));
}

/* ---------------------------------------------------------------------------
 * News, events, announcements, activities (illustrative)
 * -------------------------------------------------------------------------*/

function blogCategories(): Item[] {
  return INST.NEWS_CATEGORIES.map((c) => ({ id: c.id, slug: c.slug, name: lt(c.name_en, c.name_ar), order: c.sort_order, status: "active" }));
}

const NEWS: [string, string, string, string, string, number, string, string | null, string[], boolean][] = [
  ["n-hackathon", "Students build campus apps in a 24-hour hackathon", "الطلاب يبنون تطبيقات للحرم الجامعي في هاكاثون لمدة 24 ساعة", "cat-students", "news-1", -3, "cs", "ev-hackathon", ["hackathon", "students"], true],
  ["n-ai-lab", "AI Research Lab opens for graduation projects", "معمل أبحاث الذكاء الاصطناعي يفتح أبوابه لمشروعات التخرج", "cat-research", "news-2", -9, "ai", null, ["ai", "labs"], true],
  ["n-security-week", "Cybersecurity awareness week reaches 400 visitors", "أسبوع التوعية بالأمن السيبراني يستقبل 400 زائر", "cat-faculty", "news-3", -15, "is", "ev-security-week", ["cybersecurity"], false],
  ["n-archives", "Digital Information students digitise a heritage collection", "طلاب المعلومات الرقمية يرقمنون مجموعة تراثية", "cat-research", "news-4", -21, "di", null, ["archives", "community"], false],
  ["n-industry-day", "Industry day connects students with employers", "يوم الصناعة يربط الطلاب بجهات التوظيف", "cat-events", "news-5", -28, "cs", "ev-industry-day", ["careers", "partnerships"], false],
  ["n-nlp-paper", "Arabic question-answering prototype presented at a seminar", "عرض نموذج أولي للإجابة عن الأسئلة بالعربية في ندوة علمية", "cat-research", "news-6", -34, "ai", null, ["nlp", "research"], false],
  ["n-orientation", "Welcome week for new students", "أسبوع الترحيب بالطلاب الجدد", "cat-students", "news-7", -60, "cs", "ev-orientation", ["students"], false],
  ["n-quality-workshop", "Workshop on preparing quality evidence", "ورشة عمل حول إعداد أدلة الجودة", "cat-faculty", "news-8", -40, "is", null, ["quality"], false],
];

function news(): Item[] {
  return NEWS.map(([id, en, ar, cat, image, offset, dep, eventId, tags, featured], i) => ({
    id, slug: slugOf(en), title: lt(en, ar),
    excerpt: lt(`${en} — an illustrative news story showing a full article with gallery and video.`, `${ar} — خبر توضيحي يعرض مقالاً كاملاً مع معرض صور وفيديو.`),
    body: lt(
      `This illustrative article demonstrates the news layout of the faculty website. ${en}. Students and faculty members from the department took part, and the activity was supported by the faculty's laboratories.\n\nThe story includes a photo gallery with captions and alternative text, a video, related news and sharing links. Replace it with official news through the content management system.`,
      `يعرض هذا الخبر التوضيحي تصميم صفحة الأخبار في موقع الكلية. ${ar}. شارك في النشاط طلاب وأعضاء هيئة تدريس من القسم بدعم من معامل الكلية.\n\nيتضمن الخبر معرض صور مع تعليقات ونص بديل، ومقطع فيديو، وأخباراً ذات صلة وروابط للمشاركة. استبدله بالأخبار الرسمية من خلال نظام إدارة المحتوى.`),
    image: IMG(`news/${image}`), categoryId: cat, departmentId: dep, eventId, tags, featured, date: day(offset), author: "Faculty media office (illustrative)",
    media: [
      img(`${id}-g1`, IMG(`news/gallery-${(i % 6) + 1}`), lt("Gallery image 1 — illustration", "صورة المعرض 1 — رسم توضيحي")),
      img(`${id}-g2`, IMG(`news/gallery-${((i + 1) % 6) + 1}`), lt("Gallery image 2 — illustration", "صورة المعرض 2 — رسم توضيحي")),
      img(`${id}-g3`, ["/campus/faculty-students.jpg", "/campus/innovation-hub.jpg", "/campus/faculty-cs2.jpg", "/campus/community.jpg"][i % 4], lt("Faculty campus (official photograph)", "حرم الكلية (صورة رسمية)")),
      ...(i < 4 ? [video(`${id}-v1`, i % 2 ? "sample-video-lab-tour" : "sample-video-hackathon", lt(i % 2 ? "Lab tour — sample video" : "Hackathon highlights — sample video", i % 2 ? "جولة في المعمل — فيديو نموذجي" : "لقطات من الهاكاثون — فيديو نموذجي"))] : []),
    ],
    ...PUBLISHED,
  }));
}

const EVENTS: [string, string, string, number, string, string][] = [
  ["ev-hackathon", "Campus Apps Hackathon", "هاكاثون تطبيقات الحرم الجامعي", -4, "event-1", "cs"],
  ["ev-security-week", "Cybersecurity Awareness Week", "أسبوع التوعية بالأمن السيبراني", -16, "event-6", "is"],
  ["ev-industry-day", "Industry Day 2026", "يوم الصناعة 2026", -29, "event-5", "cs"],
  ["ev-orientation", "New Students Welcome Week", "أسبوع الترحيب بالطلاب الجدد", -61, "event-4", "cs"],
  ["ev-ai-seminar", "Seminar: Responsible AI in Education", "ندوة: الذكاء الاصطناعي المسؤول في التعليم", 9, "event-2", "ai"],
  ["ev-archives-workshop", "Workshop: Building a Digital Archive", "ورشة: بناء أرشيف رقمي", 18, "event-3", "di"],
  ["ev-capstone-expo", "Graduation Projects Expo", "معرض مشروعات التخرج", 32, "event-1", "cs"],
];

function events(): Item[] {
  return EVENTS.map(([id, en, ar, offset, image, dep], i) => ({
    id, slug: slugOf(en), title: lt(en, ar), departmentId: dep, image: IMG(`events/${image}`),
    description: lt(`${en} — an illustrative event with agenda, speakers and media for the demonstration platform.`, `${ar} — فعالية توضيحية تتضمن برنامجاً ومتحدثين ووسائط لمنصة العرض.`),
    location: lt("Faculty building, Innovation University", "مبنى الكلية، جامعة الإبتكار"),
    startsAt: at(offset, 10), endsAt: at(offset, 15), date: day(offset), registrationUrl: null, category: offset < 0 ? "past" : "upcoming",
    agenda: [
      { time: "10:00", title: lt("Opening and welcome", "الافتتاح والترحيب") },
      { time: "10:30", title: lt("Main session", "الجلسة الرئيسية") },
      { time: "12:30", title: lt("Hands-on activities", "أنشطة تطبيقية") },
      { time: "14:30", title: lt("Closing and awards", "الختام والجوائز") },
    ],
    speakers: [{ name: lt("Speakers to be confirmed", "المتحدثون يُعلَنون لاحقاً"), role: lt("Illustrative", "توضيحي") }],
    media: [
      img(`${id}-m1`, IMG(`events/${image}`), lt("Event cover — illustration", "غلاف الفعالية — رسم توضيحي")),
      img(`${id}-m2`, IMG(`news/gallery-${(i % 6) + 1}`), lt("Activity — illustration", "النشاط — رسم توضيحي")),
      ...(i === 0 ? [video(`${id}-v1`, "sample-video-hackathon", lt("Highlights — sample video", "لقطات — فيديو نموذجي"))] : []),
    ],
    ...PUBLISHED,
  }));
}

function announcements(): Item[] {
  return [
    ["an-registration", "Course registration opens next week", "يبدأ تسجيل المقررات الأسبوع المقبل", "students", true],
    ["an-advising", "Academic advising sessions are now available", "جلسات الإرشاد الأكاديمي متاحة الآن", "students", false],
    ["an-evidence", "Quality evidence for the self-study is due at the end of the month", "موعد تسليم أدلة الدراسة الذاتية نهاية الشهر", "staff", false],
    ["an-library", "Extended lab hours during the exam period", "تمديد ساعات المعامل خلال فترة الامتحانات", "public", false],
  ].map(([id, en, ar, audience, pinned], i) => ({
    id, title: lt(`${en} (illustrative)`, `${ar} (توضيحي)`), body: lt("Illustrative announcement for the demonstration platform.", "إعلان توضيحي لمنصة العرض."),
    audience, pinned, date: day(-i * 3), priority: pinned ? "high" : "normal", ...PUBLISHED,
  }));
}

function studentActivities(): Item[] {
  // [id, category, en, ar, image, day offset, extra images]
  const A: [string, string, string, string, string, number, string[]][] = [
    ["sa-ai-club", "club", "AI & Data Club", "نادي الذكاء الاصطناعي والبيانات", "activity-club", -20, ["activity-workshop", "activity-projects"]],
    ["sa-hackathon", "competition", "Campus Apps Hackathon", "هاكاثون تطبيقات الحرم الجامعي", "activity-hackathon", -4, ["activity-projects", "activity-competition"]],
    ["sa-git-workshop", "workshop", "Workshop: Git and collaborative coding", "ورشة: Git والبرمجة التعاونية", "activity-workshop", -12, ["activity-club"]],
    ["sa-cpc", "competition", "Programming contest training", "التدريب على مسابقات البرمجة", "activity-competition", -35, ["activity-workshop"]],
    ["sa-sme", "volunteering", "Digital skills for local businesses", "المهارات الرقمية للمنشآت المحلية", "activity-community", -45, ["activity-club"]],
    ["sa-projects", "career", "Student project showcase", "معرض مشروعات الطلاب", "activity-projects", -50, ["activity-hackathon", "activity-workshop"]],
    ["sa-ctf", "competition", "Capture-the-flag practice night", "أمسية تدريب على مسابقات التقاط العلم", "activity-competition", -8, ["activity-hackathon"]],
    ["sa-competition-prep", "career", "Competition preparation programme", "برنامج الاستعداد للمسابقات", "activity-hackathon", -70, ["activity-competition"]],
  ];
  const DEPS = ["ai", "cs", "cs", "cs", "di", "is", "is", "ai"];
  return A.map(([id, category, en, ar, image, offset, extra], i) => ({
    id, slug: slugOf(en), category, title: lt(en, ar), date: day(offset), image: IMG(`activities/${image}`),
    location: lt("Faculty building (illustrative)", "مبنى الكلية (توضيحي)"),
    summary: lt(`${en} — an illustrative student activity.`, `${ar} — نشاط طلابي توضيحي.`),
    body: lt(
      `${en} is an illustrative activity created to show how student activities are presented on the faculty website. The description explains the purpose of the activity, who can take part, what participants do and what they gain.\n\nDates, places, participants and outcomes on this page are examples. Activity organisers will replace them with the approved description and photographs through the content management system.`,
      `${ar} نشاط توضيحي أُعد لعرض طريقة تقديم الأنشطة الطلابية على موقع الكلية. يوضح الوصف هدف النشاط ومن يمكنه المشاركة وما يقوم به المشاركون وما يكتسبونه.\n\nالتواريخ والأماكن والمشاركون والنتائج في هذه الصفحة أمثلة، وسيستبدلها منظمو الأنشطة بالوصف والصور المعتمدة من خلال نظام إدارة المحتوى.`),
    departmentId: DEPS[i],
    media: [
      img(`${id}-m1`, IMG(`activities/${image}`), lt(`${en} — illustration`, `${ar} — رسم توضيحي`)),
      ...extra.map((x, j) => img(`${id}-m${j + 2}`, IMG(`activities/${x}`), lt(`${en} — illustration ${j + 2}`, `${ar} — رسم توضيحي ${j + 2}`))),
      ...(id === "sa-hackathon" ? [{ id: `${id}-v1`, type: "video", url: "/media/sample-video-hackathon.mp4", thumbnail: "/media/sample-video-hackathon-poster.jpg",
        caption: lt("Illustrative demo clip", "مقطع عرض توضيحي"), alt: lt("Short illustrative video", "فيديو توضيحي قصير"), order: 9 }] : []),
    ],
    ...PUBLISHED,
  }));
}

/* ---------------------------------------------------------------------------
 * Pages: Faculty Identity, Dean's Message, Leadership, Quality Assurance
 * -------------------------------------------------------------------------*/

const verifiedSection = (slug: string, title: string) => {
  const p = INST.PAGES.find((x) => x.slug === "vision-mission")!;
  return p.sections.find((s) => s.title_en === title)!;
};

function pages(): Item[] {
  const about = INST.PAGES.find((p) => p.slug === "about")!;
  const vision = verifiedSection("vision-mission", "Vision") as Extract<INST.PageSection, { kind: "statement" }>;
  const mission = verifiedSection("vision-mission", "Mission") as Extract<INST.PageSection, { kind: "statement" }>;
  const goals = verifiedSection("vision-mission", "Strategic objectives") as Extract<INST.PageSection, { kind: "list" }>;
  return [
    {
      id: "page-faculty-identity", slug: "faculty-identity", title: lt("Faculty Identity", "هوية الكلية"),
      summary: lt(about.summary_en!, about.summary_ar!), body: lt(about.body_en!, about.body_ar!), heroImage: "/campus/faculty-hero.jpg",
      verification: "verified", sourceUrl: about.source_url, status: "published",
      sections: [
        { kind: "statement", key: "vision", title_en: vision.title_en, title_ar: vision.title_ar, body_en: vision.body_en, body_ar: vision.body_ar, verified: true },
        { kind: "statement", key: "mission", title_en: mission.title_en, title_ar: mission.title_ar, body_en: mission.body_en, body_ar: mission.body_ar, verified: true },
        { kind: "cards", key: "objectives", title_en: goals.title_en, title_ar: goals.title_ar, verified: true,
          items: goals.items.map((g, i) => ({ icon: ["graduation", "handshake", "sparkles", "transform"][i], en: g.en, ar: g.ar,
            body_en: ["Courses and assessment built around measurable competencies.", "Projects, internships and advisory input from employers.", "Research groups, labs and student innovation in AI and computing.", "Digital services and skills that support Egypt's transformation."][i],
            body_ar: ["مقررات وتقييم مبنيان على جدارات قابلة للقياس.", "مشروعات وتدريب ميداني ومشاركة جهات التوظيف.", "مجموعات بحثية ومعامل وابتكار طلابي في الذكاء الاصطناعي والحوسبة.", "خدمات ومهارات رقمية تدعم التحول في مصر."][i] })) },
        { kind: "cards", key: "values", title_en: "Faculty values", title_ar: "قيم الكلية", illustrative: true,
          items: [["Excellence", "التميز"], ["Integrity", "النزاهة"], ["Innovation", "الابتكار"], ["Collaboration", "التعاون"], ["Responsibility", "المسؤولية"]].map(([en, ar], i) => ({
            icon: ["star", "shield", "sparkles", "users", "leaf"][i], en, ar,
            body_en: ["High standards in teaching and research.", "Honesty and fairness in every academic activity.", "Curiosity that turns ideas into solutions.", "Learning and working together with partners.", "Technology that serves society ethically."][i],
            body_ar: ["معايير عالية في التدريس والبحث.", "الأمانة والعدالة في كل نشاط أكاديمي.", "فضول يحول الأفكار إلى حلول.", "التعلم والعمل المشترك مع الشركاء.", "تكنولوجيا تخدم المجتمع بأخلاقية."][i] })) },
        { kind: "statement", key: "philosophy", title_en: "Educational philosophy", title_ar: "الفلسفة التعليمية", illustrative: true,
          body_en: "Learning by building: every course connects concepts to practice through labs, projects and feedback, so that graduates can learn new technologies throughout their careers.",
          body_ar: "التعلم بالبناء: يربط كل مقرر المفاهيم بالتطبيق من خلال المعامل والمشروعات والتغذية الراجعة، ليتمكن الخريجون من تعلم التقنيات الجديدة طوال مسيرتهم المهنية." },
        { kind: "timeline", key: "direction", title_en: "Strategic direction", title_ar: "التوجه الاستراتيجي", illustrative: true,
          items: [
            { en: "Competency-based curriculum review", ar: "مراجعة المناهج على أساس الجدارات", body_en: "Align every course with measurable outcomes.", body_ar: "مواءمة كل مقرر مع مخرجات قابلة للقياس." },
            { en: "Industry advisory board", ar: "مجلس استشاري من الصناعة", body_en: "Regular input from employers on skills and projects.", body_ar: "مشاركة منتظمة لجهات التوظيف في المهارات والمشروعات." },
            { en: "Research and innovation groups", ar: "مجموعات البحث والابتكار", body_en: "Grow research groups around the faculty's laboratories.", body_ar: "تنمية مجموعات بحثية حول معامل الكلية." },
            { en: "Quality and continuous improvement", ar: "الجودة والتحسين المستمر", body_en: "Evidence-based self-assessment every academic year.", body_ar: "تقييم ذاتي قائم على الأدلة كل عام جامعي." },
          ] },
      ],
    },
    {
      id: "page-dean-message", slug: "dean-message", title: lt("Dean's Message", "كلمة العميد"),
      summary: null, body: null, heroImage: null, verification: "pending_approval", sourceUrl: INST.PAGES.find((p) => p.slug === "dean-message")!.source_url, status: "published",
      // The message text itself must come from the Dean's office: nothing is written on the Dean's behalf.
      sections: [
        { kind: "statement", key: "message", title_en: "Message from the Dean", title_ar: "كلمة العميد", pending: true,
          body_en: "The Dean's message is awaiting approval by the Dean's office and will be published here once approved. Editors can add it through the content management system.",
          body_ar: "كلمة العميد بانتظار اعتماد مكتب العميد، وستُنشر هنا فور اعتمادها. يمكن للمحررين إضافتها من خلال نظام إدارة المحتوى." },
        { kind: "list", key: "priorities", title_en: "Our Leadership Commitments", title_ar: "التزاماتنا القيادية", pending: true,
          items: [{ en: "To be published after approval by the Dean's office.", ar: "تُنشر بعد اعتماد مكتب العميد." }] },
      ],
    },
    {
      id: "page-leadership", slug: "leadership", title: lt("Faculty Council & Leadership", "مجلس الكلية والقيادات"),
      summary: lt("How the faculty is led: the Dean, Vice Deans, the Faculty Council and its committees.", "كيف تُدار الكلية: العميد ووكلاء الكلية ومجلس الكلية ولجانه."),
      body: null, heroImage: "/campus/faculty-cs3.jpg", verification: "pending_approval", sourceUrl: null, status: "published",
      sections: [
        { kind: "positions", key: "vice_deans", title_en: "Vice Deans", title_ar: "وكلاء الكلية", pending: true,
          items: [
            { en: "Vice Dean for Education and Student Affairs", ar: "وكيل الكلية لشؤون التعليم والطلاب" },
            { en: "Vice Dean for Research and Innovation", ar: "وكيل الكلية للبحث العلمي والابتكار" },
            { en: "Vice Dean for Community Service and Environmental Development", ar: "وكيل الكلية لشؤون خدمة المجتمع وتنمية البيئة" },
          ] },
        { kind: "list", key: "committees", title_en: "Faculty Council committees", title_ar: "لجان مجلس الكلية", illustrative: true,
          items: [
            { en: "Education and Student Affairs Committee", ar: "لجنة شؤون التعليم والطلاب" },
            { en: "Research and Innovation Committee", ar: "لجنة البحث والابتكار" },
            { en: "Quality Assurance Committee", ar: "لجنة ضمان الجودة" },
            { en: "Community Service Committee", ar: "لجنة خدمة المجتمع" },
            { en: "Laboratories and Facilities Committee", ar: "لجنة المعامل والتجهيزات" },
          ] },
      ],
    },
    {
      id: "page-quality-assurance", slug: "quality-assurance", title: lt("Quality Assurance", "ضمان الجودة"),
      summary: lt("How the faculty assures and improves the quality of its programmes and services.", "كيف تضمن الكلية جودة برامجها وخدماتها وتطورها."),
      body: null, heroImage: IMG("quality/quality-hero"), verification: "pending_approval", sourceUrl: null, status: "published",
      sections: [
        { kind: "statement", key: "overview", title_en: "Overview", title_ar: "نظرة عامة", illustrative: true,
          body_en: "The faculty's quality system links standards, indicators and evidence to a yearly cycle of self-assessment and improvement involving students, staff and employers.",
          body_ar: "يربط نظام الجودة بالكلية المعايير والمؤشرات والأدلة بدورة سنوية للتقييم الذاتي والتحسين يشارك فيها الطلاب والعاملون وجهات التوظيف." },
        { kind: "statement", key: "policy", title_en: "Quality policy", title_ar: "سياسة الجودة", illustrative: true,
          body_en: "Quality is everyone's responsibility: decisions are based on evidence, progress is measured with agreed indicators, and results are shared openly.",
          body_ar: "الجودة مسؤولية الجميع: تُبنى القرارات على الأدلة، ويُقاس التقدم بمؤشرات متفق عليها، وتُعلن النتائج بشفافية." },
        { kind: "cards", key: "objectives", title_en: "Quality objectives", title_ar: "أهداف الجودة", illustrative: true,
          items: [["Programme quality", "جودة البرامج"], ["Student experience", "تجربة الطالب"], ["Research culture", "ثقافة البحث"], ["Institutional effectiveness", "الفاعلية المؤسسية"]].map(([en, ar], i) => ({
            icon: ["graduation", "users", "sparkles", "chart"][i], en, ar,
            body_en: ["Outcomes reviewed every year.", "Feedback acted upon each semester.", "Growing research output and student research.", "Clear processes and data-informed decisions."][i],
            body_ar: ["مراجعة المخرجات سنوياً.", "الاستجابة لآراء الطلاب كل فصل.", "نمو الإنتاج البحثي وبحوث الطلاب.", "عمليات واضحة وقرارات مبنية على البيانات."][i] })) },
        { kind: "timeline", key: "cycle", title_en: "Continuous improvement cycle", title_ar: "دورة التحسين المستمر", illustrative: true,
          items: [
            { en: "Plan", ar: "التخطيط", body_en: "Set objectives and indicators.", body_ar: "تحديد الأهداف والمؤشرات." },
            { en: "Implement", ar: "التنفيذ", body_en: "Deliver programmes and services.", body_ar: "تنفيذ البرامج والخدمات." },
            { en: "Assess", ar: "التقييم", body_en: "Collect evidence and measure.", body_ar: "جمع الأدلة والقياس." },
            { en: "Improve", ar: "التحسين", body_en: "Act on the results.", body_ar: "اتخاذ إجراءات بناءً على النتائج." },
          ] },
      ],
    },
  ];
}

/* ---------------------------------------------------------------------------
 * Other collections
 * -------------------------------------------------------------------------*/

function socialLinks(): Item[] {
  const keys: [string, string, string][] = [["facebook", "Facebook", "فيسبوك"], ["instagram", "Instagram", "إنستغرام"], ["youtube", "YouTube", "يوتيوب"], ["tiktok", "TikTok", "تيك توك"]];
  const rows = keys.map(([k, en, ar], i) => {
    const s = INST.SITE_SETTINGS.find((x) => x.key === `social.${k}`);
    return { id: `social-${k}`, platform: k, label: lt(en, ar), url: s?.value_en ?? "", visible: !!s?.value_en, order: i + 1, verification: s?.verification ?? "pending_approval", status: "active" };
  });
  rows.push({ id: "social-linkedin", platform: "linkedin", label: lt("LinkedIn", "لينكدإن"), url: "", visible: false, order: 5, verification: "pending_approval", status: "active" });
  return rows;
}

function committees(): Item[] {
  return [
    { id: "qc", name: lt("Quality Assurance Committee", "لجنة ضمان الجودة"), type: "quality", status: "active",
      memberRefs: [{ staffId: "stf-09", position: "chair" }, { staffId: "stf-06", position: "member" }, { staffId: "stf-10", position: "member" }], illustrative: true },
    { id: "ssc", name: lt("Self-Study Committee", "لجنة الدراسة الذاتية"), type: "quality", status: "active",
      memberRefs: [{ staffId: "stf-13", position: "chair" }, { staffId: "stf-07", position: "member" }, { staffId: "stf-02", position: "member" }], illustrative: true },
    { id: "edu", name: lt("Education and Student Affairs Committee", "لجنة شؤون التعليم والطلاب"), type: "council", status: "active",
      memberRefs: [{ staffId: "stf-01", position: "chair" }, { staffId: "stf-07", position: "member" }], illustrative: true },
  ];
}

function students(): Item[] {
  return [{
    id: "st-demo-1", profileId: "demo-student", studentNo: "2026-0001 (illustrative)", name: lt("Student (demo)", "طالب (تجريبي)"),
    departmentId: "cs", programId: "prog-bsc-cit", track: "Artificial Intelligence", level: 2, advisorId: "stf-07", status: "active", illustrative: true,
  }];
}

/** All illustrative collections for the demo store (replace sample keys). */
export function buildIllustrativeCollections(): Record<string, Item[]> {
  return {
    departments: departments(),
    programs: programs(),
    staff_members: staffMembers(),
    labs: labs(),
    research_projects: researchProjects(),
    publications: publications(),
    partnership_categories: partnershipCategories(),
    partnerships: partnerships(),
    academic_documents: academicDocuments(),
    blog_categories: blogCategories(),
    news: news(),
    events: events(),
    announcements: announcements(),
    student_activities: studentActivities(),
    pages: pages(),
    social_links: socialLinks(),
    committees: committees(),
    students: students(),
    hero_slides: INST.HERO_SLIDES.map((h) => ({
      id: h.id, title: lt(h.title_en, h.title_ar), subtitle: h.subtitle_en ? lt(h.subtitle_en, h.subtitle_ar ?? "") : null,
      image: h.image_url, imageAlt: h.image_alt_en ? lt(h.image_alt_en, h.image_alt_ar ?? "") : null,
      ctaLabel: h.cta_label_en ? lt(h.cta_label_en, h.cta_label_ar ?? "") : null, ctaHref: h.cta_href, order: h.sort_order, status: "published",
    })),
  };
}

export const RANK_LABELS = RANK_LABEL;
