/* ============================================================================
 * ILLUSTRATIVE CONTENT (V3.2) — demo store seed for the public website
 * ----------------------------------------------------------------------------
 * Official facts (department names, the BSc programme, 145 credit hours,
 * English instruction, the three specialisations, vision, mission and
 * strategic objectives, the Dean's verified biography, contact details,
 * social links) come from src/content/institution.ts, verified on iu.edu.eg.
 *
 * EVERYTHING ELSE here is ILLUSTRATIVE: fictional people, units, laboratories,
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

/* ---------------------------------------------------------------------------
 * Units & centres (illustrative — the faculty has not published its official
 * list; heads are the fictional staff above and contact details stay empty)
 * -------------------------------------------------------------------------*/

type U = {
  id: string; slug: string; kind: "unit" | "centre" | "office"; group: string; name: LText; summary: LText; overview: LText;
  vision: LText; mission: LText; goals: LText[]; services: LText[]; audience: LText[]; headId: string; memberIds: string[];
  link?: [string, LText]; tools: string[]; image: string; gallery?: string[];
};

const STUDENTS = lt("Students", "الطلاب");
const STAFF = lt("Faculty members", "أعضاء هيئة التدريس");
const TEACHING_ASSISTANTS = lt("Teaching assistants", "الهيئة المعاونة");
const EMPLOYEES = lt("Administrative staff", "العاملون بالكلية");
const GRADUATES = lt("Graduates", "الخريجون");
const EMPLOYERS = lt("Employers and partners", "جهات التوظيف والشركاء");

const UNITS: U[] = [
  {
    id: "unit-quality", slug: "quality-assurance-unit", kind: "unit", group: "quality",
    name: lt("Quality Assurance Unit", "وحدة ضمان الجودة"),
    summary: lt("Supports departments in documenting, reviewing and improving their programmes and courses.", "تساند الأقسام في توثيق برامجها ومقرراتها ومراجعتها وتحسينها."),
    overview: lt(
      "The unit is the faculty's reference point for quality work. It helps each department describe its programmes and courses clearly, collect evidence as the year goes on, and turn review findings into practical improvements.\n\nIt works with the faculty's committees rather than in place of them: departments own their evidence, and the unit provides the templates, training and follow-up.",
      "الوحدة هي المرجع في أعمال الجودة بالكلية، فهي تساعد كل قسم على توصيف برامجه ومقرراته بوضوح، وجمع الأدلة على مدار العام، وتحويل نتائج المراجعة إلى تحسينات عملية.\n\nوتعمل الوحدة مع لجان الكلية ولا تحل محلها: فالأدلة مسؤولية الأقسام، بينما توفر الوحدة النماذج والتدريب والمتابعة."),
    vision: lt("Quality as a daily habit in teaching, research and services.", "أن تكون الجودة ممارسة يومية في التدريس والبحث والخدمات."),
    mission: lt("Give every department simple tools and timely support to assess its work and improve it.", "تزويد كل قسم بأدوات سهلة ودعم في الوقت المناسب لتقييم عمله وتحسينه."),
    goals: [
      lt("Keep programme and course specifications complete and up to date", "استكمال توصيف البرامج والمقررات وتحديثه بانتظام"),
      lt("Build a culture of self-assessment in all departments", "ترسيخ ثقافة التقييم الذاتي في جميع الأقسام"),
      lt("Follow improvement plans until they are completed", "متابعة خطط التحسين حتى اكتمالها"),
    ],
    services: [
      lt("Templates and guidance for programme and course files", "نماذج وإرشادات لملفات البرامج والمقررات"),
      lt("Internal review of documents before submission", "مراجعة داخلية للوثائق قبل تقديمها"),
      lt("Workshops on preparing evidence", "ورش عمل عن إعداد الأدلة"),
      lt("Follow-up of improvement plans", "متابعة خطط التحسين"),
    ],
    audience: [STAFF, TEACHING_ASSISTANTS, EMPLOYEES], headId: "stf-09", memberIds: ["stf-06", "stf-10"],
    link: ["/quality-assurance", lt("Quality assurance & accreditation", "ضمان الجودة والاعتماد")],
    tools: ["/portal/quality/dashboard", "/portal/quality/standards", "/portal/quality/review", "/portal/quality/committees", "/portal/quality/improvement"],
    image: IMG("quality/quality-hero"),
  },
  {
    id: "unit-strategic", slug: "strategic-planning-unit", kind: "unit", group: "quality",
    name: lt("Strategic Planning Unit", "وحدة التخطيط الاستراتيجي"),
    summary: lt("Turns the faculty's strategic objectives into yearly plans with clear indicators.", "تحوّل الأهداف الاستراتيجية للكلية إلى خطط سنوية بمؤشرات واضحة."),
    overview: lt(
      "The unit coordinates how the strategic plan is prepared, carried out and reviewed. It brings departments and services together to agree on yearly priorities, assigns each initiative to an owner, and reports progress in a form that decision makers can use.",
      "تنسق الوحدة إعداد الخطة الاستراتيجية وتنفيذها ومراجعتها، فتجمع الأقسام والإدارات للاتفاق على أولويات كل عام، وتحدد مسؤولاً عن كل مبادرة، وتعرض مدى التقدم بصورة تساعد متخذي القرار."),
    vision: lt("Decisions guided by a shared plan and reliable data.", "قرارات تستند إلى خطة مشتركة وبيانات موثوقة."),
    mission: lt("Help the faculty choose its priorities, plan for them and learn from the results.", "مساعدة الكلية على تحديد أولوياتها والتخطيط لها والتعلم من نتائجها."),
    goals: [
      lt("Link department plans to the faculty's strategic objectives", "ربط خطط الأقسام بالأهداف الاستراتيجية للكلية"),
      lt("Define measurable indicators for every initiative", "تحديد مؤشرات قابلة للقياس لكل مبادرة"),
      lt("Review progress regularly and adjust plans", "مراجعة التقدم دورياً وتعديل الخطط عند الحاجة"),
    ],
    services: [
      lt("Planning sessions with departments", "جلسات تخطيط مع الأقسام"),
      lt("Analysis of strengths, weaknesses, opportunities and risks", "تحليل نقاط القوة والضعف والفرص والمخاطر"),
      lt("Progress reports on indicators", "تقارير متابعة المؤشرات"),
    ],
    audience: [STAFF, EMPLOYEES], headId: "stf-13", memberIds: ["stf-01", "stf-05"],
    link: ["/faculty-identity", lt("Vision, mission and strategic objectives", "الرؤية والرسالة والأهداف الاستراتيجية")],
    tools: ["/portal/quality/strategic", "/portal/quality/kpis"], image: IMG("academic/academic-hero"),
  },
  {
    id: "unit-measurement", slug: "measurement-and-evaluation-unit", kind: "unit", group: "quality",
    name: lt("Measurement & Evaluation Unit", "وحدة القياس والتقويم"),
    summary: lt("Advises on fair assessment and analyses exam results and survey feedback.", "تقدم المشورة في بناء تقييم عادل، وتحلل نتائج الامتحانات وآراء الاستبيانات."),
    overview: lt(
      "The unit helps faculty members design assessments that measure the intended learning outcomes. After each examination period it studies the results, and it runs the surveys through which students and staff share their views.",
      "تساعد الوحدة أعضاء هيئة التدريس على تصميم تقييمات تقيس مخرجات التعلم المستهدفة، وتدرس النتائج بعد كل فترة امتحانات، وتدير الاستبيانات التي يعبر من خلالها الطلاب والعاملون عن آرائهم."),
    vision: lt("Assessment that is fair, clear and useful for learning.", "تقييم عادل وواضح يفيد عملية التعلم."),
    mission: lt("Improve how learning is measured, and make sure the results lead to better teaching.", "تطوير أساليب قياس التعلم والاستفادة من نتائجها في تحسين التدريس."),
    goals: [
      lt("Align examinations with learning outcomes", "مواءمة الامتحانات مع مخرجات التعلم"),
      lt("Help develop question banks", "المساعدة في إعداد بنوك الأسئلة"),
      lt("Report survey results to departments in good time", "إبلاغ الأقسام بنتائج الاستبيانات في الوقت المناسب"),
    ],
    services: [
      lt("Review of examination papers against a checklist", "مراجعة الأوراق الامتحانية وفق قائمة معايير"),
      lt("Statistical analysis of results", "التحليل الإحصائي للنتائج"),
      lt("Course and service surveys", "استبيانات المقررات والخدمات"),
      lt("Training on writing questions and rubrics", "التدريب على كتابة الأسئلة ومعايير التصحيح"),
    ],
    audience: [STAFF, TEACHING_ASSISTANTS, STUDENTS], headId: "stf-10", memberIds: ["stf-02", "stf-11"],
    tools: ["/portal/surveys/my", "/portal/surveys/library"], image: IMG("labs/lab-data"),
  },
  {
    id: "unit-advising", slug: "academic-advising-and-student-support-unit", kind: "unit", group: "students",
    name: lt("Academic Advising & Student Support Unit", "وحدة الإرشاد الأكاديمي ودعم الطلاب"),
    summary: lt("Helps students plan their studies, choose courses and find support when they need it.", "تساعد الطلاب على تخطيط دراستهم واختيار مقرراتهم والحصول على الدعم عند الحاجة."),
    overview: lt(
      "Every student has an academic adviser; the unit makes sure that this relationship works. It prepares advisers, follows students who need extra help, and explains the academic regulations in plain language.\n\nStudents can also turn to the unit when personal circumstances affect their studies. Conversations are treated with respect for privacy.",
      "لكل طالب مرشد أكاديمي، والوحدة هي التي تتابع نجاح هذه العلاقة: فهي تهيئ المرشدين، وتتابع الطلاب الذين يحتاجون إلى مساعدة إضافية، وتشرح اللائحة الأكاديمية بلغة بسيطة.\n\nويمكن للطلاب اللجوء إلى الوحدة أيضاً عندما تؤثر ظروفهم الشخصية في دراستهم، مع احترام خصوصيتهم."),
    vision: lt("No student faces a study problem alone.", "ألا يواجه أي طالب صعوبة دراسية بمفرده."),
    mission: lt("Offer timely advice that helps each student progress with confidence.", "تقديم مشورة في وقتها تساعد كل طالب على التقدم بثقة."),
    goals: [
      lt("Regular contact between students and their advisers", "تواصل منتظم بين الطلاب ومرشديهم"),
      lt("Early support for students at risk of falling behind", "دعم مبكر للطلاب المعرضين للتعثر"),
      lt("Clear information about regulations and study plans", "معلومات واضحة عن اللائحة والخطط الدراسية"),
    ],
    services: [
      lt("Advice on course registration", "المشورة عند تسجيل المقررات"),
      lt("Help in choosing a specialisation", "المساعدة في اختيار التخصص"),
      lt("Follow-up plans for students who need support", "خطط متابعة للطلاب المحتاجين إلى دعم"),
      lt("Welcome programme for new students", "برنامج استقبال الطلاب الجدد"),
    ],
    audience: [STUDENTS], headId: "stf-07", memberIds: ["stf-04", "stf-12", "stf-16"],
    link: ["/academic/regulations", lt("Academic regulations", "اللائحة الأكاديمية")],
    tools: ["/portal/dashboard/student", "/portal/students/advising", "/portal/forms/submit", "/portal/forms/requests"], image: IMG("events/event-4"),
  },
  {
    id: "unit-careers", slug: "field-training-and-career-guidance-unit", kind: "unit", group: "students",
    name: lt("Field Training & Career Guidance Unit", "وحدة التدريب الميداني والتوجيه المهني"),
    summary: lt("Connects students with training places and prepares them for their first job.", "تصل الطلاب بفرص التدريب وتؤهلهم لأول وظيفة."),
    overview: lt(
      "The unit organises field training from the first announcement to the final report. It agrees training plans with host organisations, supervises students together with their departments, and collects feedback from both sides.\n\nDuring the year it also offers practical sessions on writing a CV, preparing for interviews and presenting project work.",
      "تنظم الوحدة التدريب الميداني من الإعلان عنه حتى التقرير النهائي، فتتفق على خطط التدريب مع الجهات المستضيفة، وتشرف على الطلاب بالتعاون مع أقسامهم، وتجمع الملاحظات من الطرفين.\n\nكما تقدم خلال العام جلسات عملية عن كتابة السيرة الذاتية والاستعداد للمقابلات وعرض المشروعات."),
    vision: lt("Graduates who are ready for work before they graduate.", "طلاب جاهزون لسوق العمل قبل تخرجهم."),
    mission: lt("Link what students learn in class to real professional experience.", "ربط ما يتعلمه الطلاب في قاعات الدراسة بخبرة مهنية حقيقية."),
    goals: [
      lt("Offer suitable training places in every specialisation", "توفير فرص تدريب مناسبة في كل تخصص"),
      lt("Assess training against clear outcomes", "تقييم التدريب وفق مخرجات واضحة"),
      lt("Develop job-search and communication skills", "تنمية مهارات البحث عن عمل والتواصل"),
    ],
    services: [
      lt("Announcement of training opportunities", "الإعلان عن فرص التدريب"),
      lt("Supervision and assessment of field training", "الإشراف على التدريب الميداني وتقييمه"),
      lt("CV and interview preparation", "إعداد السيرة الذاتية والاستعداد للمقابلات"),
      lt("Meetings with employers", "لقاءات مع جهات التوظيف"),
    ],
    audience: [STUDENTS, GRADUATES, EMPLOYERS], headId: "stf-03", memberIds: ["stf-08", "stf-12"],
    link: ["/partnerships", lt("Partnerships", "الشراكات")],
    tools: ["/portal/students/requests", "/portal/forms/submit"], image: IMG("events/event-5"),
  },
  {
    id: "unit-alumni", slug: "alumni-office", kind: "office", group: "students",
    name: lt("Alumni Office", "مكتب شؤون الخريجين"),
    summary: lt("Keeps graduates in touch with the faculty and with one another.", "يحافظ على تواصل الخريجين مع الكلية ومع بعضهم."),
    overview: lt(
      "The office is the graduates' contact point after they leave. It keeps their contact details up to date with their consent, invites them to faculty events and asks for their opinion on how well their studies prepared them for work.",
      "المكتب هو حلقة الوصل مع الخريجين بعد مغادرتهم الكلية، فهو يحدّث بيانات التواصل معهم بموافقتهم، ويدعوهم إلى فعاليات الكلية، ويستطلع آراءهم في مدى إعداد الدراسة لهم لسوق العمل."),
    vision: lt("An active community that lasts beyond graduation.", "مجتمع خريجين نشط يستمر بعد التخرج."),
    mission: lt("Support graduates and bring their experience back to current students.", "دعم الخريجين ونقل خبراتهم إلى الطلاب الحاليين."),
    goals: [
      lt("Maintain contact with every graduating class", "استمرار التواصل مع كل دفعة"),
      lt("Use graduates' feedback to improve programmes", "الاستفادة من آراء الخريجين في تطوير البرامج"),
      lt("Encourage graduates to mentor students", "تشجيع الخريجين على توجيه الطلاب"),
    ],
    services: [
      lt("Graduate surveys", "استبيانات الخريجين"),
      lt("Alumni meetings", "لقاءات الخريجين"),
      lt("Sharing job openings with graduates", "إطلاع الخريجين على فرص العمل"),
    ],
    audience: [GRADUATES, STUDENTS], headId: "stf-15", memberIds: ["stf-16"],
    tools: ["/portal/surveys/my"], image: IMG("news/news-7"),
  },
  {
    id: "unit-projects", slug: "graduation-projects-unit", kind: "unit", group: "community",
    name: lt("Applied & Graduation Projects Unit", "وحدة المشروعات التطبيقية ومشروعات التخرج"),
    summary: lt("Coordinates graduation projects from the first idea to the final presentation.", "تنسق مشروعات التخرج من الفكرة الأولى حتى العرض النهائي."),
    overview: lt(
      "The unit publishes the project calendar, collects ideas from departments and partners, and helps teams find a supervisor and the laboratory resources they need. It also organises the final presentations and keeps a record of completed projects so that new teams can build on earlier work.",
      "تعلن الوحدة الجدول الزمني للمشروعات، وتجمع الأفكار من الأقسام والشركاء، وتساعد الفرق في الوصول إلى المشرف المناسب والموارد المعملية المطلوبة. كما تنظم العروض النهائية، وتحتفظ بسجل للمشروعات المكتملة لتبني عليها الفرق الجديدة."),
    vision: lt("Projects that solve problems people actually have.", "مشروعات تحل مشكلات حقيقية."),
    mission: lt("Help student teams deliver well-planned, well-documented and useful projects.", "مساعدة فرق الطلاب على إنجاز مشروعات مخططة وموثقة ومفيدة."),
    goals: [
      lt("Fair and transparent project allocation", "توزيع المشروعات بعدالة وشفافية"),
      lt("More projects based on needs of the community and industry", "زيادة المشروعات المبنية على احتياجات المجتمع والصناعة"),
      lt("Consistent supervision and assessment", "توحيد أسس الإشراف والتقييم"),
    ],
    services: [
      lt("Project calendar and guidelines", "الجدول الزمني للمشروعات وإرشاداتها"),
      lt("Registration of teams and supervisors", "تسجيل الفرق والمشرفين"),
      lt("Organisation of final presentations and exhibitions", "تنظيم العروض النهائية والمعارض"),
      lt("Archive of completed projects", "أرشيف المشروعات المكتملة"),
    ],
    audience: [STUDENTS, STAFF, EMPLOYERS], headId: "stf-02", memberIds: ["stf-03", "stf-08", "stf-11"],
    link: ["/academic/laboratories", lt("Laboratories", "المعامل")],
    tools: ["/portal/research/projects", "/portal/labs/directory"], image: IMG("activities/activity-projects"),
    gallery: ["activities/activity-projects", "activities/activity-workshop"],
  },
  {
    id: "unit-innovation", slug: "innovation-and-entrepreneurship-unit", kind: "unit", group: "community",
    name: lt("Innovation & Entrepreneurship Unit", "وحدة الابتكار وريادة الأعمال"),
    summary: lt("Helps students and staff test an idea, build a first version and find mentors.", "تساعد الطلاب والعاملين على اختبار أفكارهم وبناء نموذج أولي والوصول إلى موجهين."),
    overview: lt(
      "The unit gives promising ideas a place to grow. Teams learn to describe the problem they want to solve, build and test a first version, and present it to people who can give useful advice. Hackathons and competitions are the usual starting point; mentoring sessions follow for teams that want to continue.",
      "تمنح الوحدة الأفكار الواعدة مساحة للنمو، حيث تتعلم الفرق صياغة المشكلة التي تريد حلها، وبناء نموذج أولي واختباره، وعرضه على من يستطيع تقديم نصيحة مفيدة. وتبدأ الرحلة عادة بهاكاثون أو مسابقة، ثم تليها جلسات توجيه للفرق الراغبة في الاستمرار."),
    vision: lt("A faculty where ideas become working products.", "كلية تتحول فيها الأفكار إلى منتجات فعلية."),
    mission: lt("Encourage initiative and give teams the skills and contacts to carry it through.", "تشجيع المبادرة وتزويد الفرق بالمهارات والعلاقات اللازمة لاستكمالها."),
    goals: [
      lt("Spread a culture of innovation among students", "نشر ثقافة الابتكار بين الطلاب"),
      lt("Support teams from idea to first version", "دعم الفرق من الفكرة إلى النموذج الأولي"),
      lt("Bring mentors from industry closer to students", "تقريب الموجهين من قطاع الصناعة إلى الطلاب"),
    ],
    services: [
      lt("Hackathons and competitions", "هاكاثونات ومسابقات"),
      lt("Mentoring sessions", "جلسات توجيه"),
      lt("Workshops on business models and product design", "ورش عن نماذج الأعمال وتصميم المنتجات"),
      lt("Guidance on protecting intellectual property", "إرشادات عن حماية الملكية الفكرية"),
    ],
    audience: [STUDENTS, STAFF, GRADUATES], headId: "stf-06", memberIds: ["stf-04", "stf-08"],
    link: ["/student-activities", lt("Student activities", "الأنشطة الطلابية")],
    tools: ["/portal/research/projects"], image: IMG("activities/activity-hackathon"),
    gallery: ["activities/activity-hackathon", "activities/activity-competition"],
  },
  {
    id: "unit-training", slug: "computing-training-and-consultancy-centre", kind: "centre", group: "community",
    name: lt("Computing Training & Consultancy Centre", "مركز التدريب والاستشارات الحاسوبية"),
    summary: lt("Offers short courses and technical advice to organisations and the local community.", "يقدم دورات قصيرة ومشورة تقنية للمؤسسات والمجتمع المحلي."),
    overview: lt(
      "The centre opens the faculty's expertise to people outside it. It runs short practical courses, helps organisations study their technical needs, and brings together the right specialists from the departments for each request.",
      "يتيح المركز خبرات الكلية لمن هم خارجها، فيقدم دورات عملية قصيرة، ويساعد المؤسسات على دراسة احتياجاتها التقنية، ويجمع لكل طلب المتخصصين المناسبين من الأقسام."),
    vision: lt("A trusted source of computing advice for the region.", "مصدر موثوق للمشورة الحاسوبية في المنطقة."),
    mission: lt("Put academic knowledge at the service of organisations and individuals.", "توظيف المعرفة الأكاديمية في خدمة المؤسسات والأفراد."),
    goals: [
      lt("Offer training that follows the needs of the labour market", "تقديم تدريب يواكب احتياجات سوق العمل"),
      lt("Support small organisations in going digital", "دعم المؤسسات الصغيرة في التحول الرقمي"),
      lt("Involve students in supervised practical work", "إشراك الطلاب في أعمال تطبيقية تحت إشراف"),
    ],
    services: [
      lt("Short courses and workshops", "دورات قصيرة وورش عمل"),
      lt("Studies of technical requirements", "دراسة المتطلبات التقنية"),
      lt("Reviews of systems and data practices", "مراجعة الأنظمة وأساليب إدارة البيانات"),
      lt("Tailored training for organisations", "تدريب مصمم حسب احتياج المؤسسات"),
    ],
    audience: [EMPLOYERS, GRADUATES, lt("Local community", "المجتمع المحلي")], headId: "stf-01", memberIds: ["stf-09", "stf-14"],
    link: ["/partnerships", lt("Partnerships", "الشراكات")],
    tools: [], image: IMG("partnerships/partnerships-hero"),
  },
  {
    id: "unit-it", slug: "information-technology-unit", kind: "unit", group: "operations",
    name: lt("Information Technology & Digital Services Unit", "وحدة تكنولوجيا المعلومات والخدمات الرقمية"),
    summary: lt("Runs the faculty's networks, accounts and digital services, and answers support requests.", "تدير شبكات الكلية وحساباتها وخدماتها الرقمية، وتستجيب لطلبات الدعم."),
    overview: lt(
      "The unit keeps the faculty's digital services available and secure. It looks after networks and classroom equipment, supports the laboratories, helps users with their accounts and advises on the safe use of data.",
      "تحافظ الوحدة على إتاحة الخدمات الرقمية بالكلية وأمانها، فتتولى الشبكات وتجهيزات القاعات، وتدعم المعامل، وتساعد المستخدمين في حساباتهم، وتقدم المشورة في الاستخدام الآمن للبيانات."),
    vision: lt("Digital services that simply work.", "خدمات رقمية تعمل دون عناء."),
    mission: lt("Provide reliable technology and friendly support for teaching, research and administration.", "توفير تقنية موثوقة ودعم ودود للتدريس والبحث والإدارة."),
    goals: [
      lt("High availability of networks and services", "إتاحة عالية للشبكات والخدمات"),
      lt("Quick response to support requests", "استجابة سريعة لطلبات الدعم"),
      lt("Awareness of information security", "التوعية بأمن المعلومات"),
    ],
    services: [
      lt("Accounts and access support", "دعم الحسابات والوصول إلى الخدمات"),
      lt("Maintenance of networks and classroom equipment", "صيانة الشبكات وتجهيزات القاعات"),
      lt("Technical support for laboratories", "الدعم الفني للمعامل"),
      lt("Security advice and awareness sessions", "إرشادات أمنية وجلسات توعية"),
    ],
    audience: [STUDENTS, STAFF, EMPLOYEES], headId: "stf-11", memberIds: ["stf-12", "stf-04"],
    link: ["/academic/laboratories", lt("Laboratories", "المعامل")],
    tools: ["/portal/labs/directory", "/portal/forms/submit", "/portal/forms/requests"], image: IMG("labs/lab-networks"),
  },
  {
    id: "unit-safety", slug: "safety-and-crisis-management-unit", kind: "unit", group: "operations",
    name: lt("Safety & Crisis Management Unit", "وحدة السلامة وإدارة الأزمات"),
    summary: lt("Prepares the faculty to prevent accidents and to act calmly in an emergency.", "تهيئ الكلية للوقاية من الحوادث والتصرف بهدوء في حالات الطوارئ."),
    overview: lt(
      "The unit studies possible risks in buildings and laboratories, prepares response plans and trains people to use them. After every drill or incident it records what was learned and updates the plans.",
      "تدرس الوحدة المخاطر المحتملة في المباني والمعامل، وتعد خطط الاستجابة لها، وتدرب العاملين والطلاب على تنفيذها. وبعد كل تدريب أو حادث تسجل الدروس المستفادة وتحدّث الخطط."),
    vision: lt("A safe place to study and work.", "بيئة آمنة للدراسة والعمل."),
    mission: lt("Reduce risks and make sure everyone knows what to do in an emergency.", "الحد من المخاطر والتأكد من معرفة الجميع بكيفية التصرف في الطوارئ."),
    goals: [
      lt("Assess risks in buildings and laboratories regularly", "تقييم المخاطر في المباني والمعامل دورياً"),
      lt("Keep emergency plans up to date", "تحديث خطط الطوارئ باستمرار"),
      lt("Train students and staff", "تدريب الطلاب والعاملين"),
    ],
    services: [
      lt("Safety rules for laboratories", "قواعد السلامة في المعامل"),
      lt("Evacuation plans and drills", "خطط الإخلاء والتدريب عليها"),
      lt("First-aid and fire-safety awareness", "التوعية بالإسعافات الأولية والسلامة من الحريق"),
    ],
    audience: [STUDENTS, STAFF, EMPLOYEES], headId: "stf-14", memberIds: ["stf-12", "stf-16"],
    tools: ["/portal/forms/submit"], image: IMG("labs/lab-systems"),
  },
];

/** News, events and documents shown on a unit's page (record id → unit id). */
const UNIT_OF: Record<string, string> = {
  "n-hackathon": "unit-innovation", "n-security-week": "unit-it", "n-industry-day": "unit-careers", "n-orientation": "unit-advising", "n-quality-workshop": "unit-quality",
  "ev-hackathon": "unit-innovation", "ev-security-week": "unit-it", "ev-industry-day": "unit-careers", "ev-orientation": "unit-advising", "ev-capstone-expo": "unit-projects",
  "doc-quality-policy": "unit-quality", "doc-self-study": "unit-quality",
};
const withUnit = (list: Item[]): Item[] => list.map((x) => (UNIT_OF[String(x.id)] ? { ...x, unitId: UNIT_OF[String(x.id)] } : x));

function units(): Item[] {
  return UNITS.map(({ link, gallery, ...u }, i) => ({
    ...u, location: null, hours: null, email: null, phone: null, website: null,
    link: link?.[0] ?? null, linkLabel: link?.[1] ?? null,
    media: (gallery ?? []).map((p, j) => img(`${u.id}-m${j + 1}`, IMG(p), lt(`${u.name.en} — illustration ${j + 1}`, `${u.name.ar} — رسم توضيحي ${j + 1}`))),
    order: i + 1, ...PUBLISHED,
  }));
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
    academic_documents: withUnit(academicDocuments()),
    units: units(),
    blog_categories: blogCategories(),
    news: withUnit(news()),
    events: withUnit(events()),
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
