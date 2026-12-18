/**
 * Demonstration data for the Forms & Requests and Surveys services
 * (V3.2 corrections): audiences on form templates, surveys with structured
 * bilingual questions, and illustrative responses for analytics. All of it is
 * sample data for the demonstration platform.
 */
import type { LText } from "../lib/i18n-core";
import type { Audience } from "../lib/eligibility";

type Item = Record<string, any>;
const L = (en: string, ar: string): LText => ({ en, ar });

const STAFF_ROLES = [
  "staff",
  "teaching_assistant",
  "dept_head",
  "program_coordinator",
  "vice_dean",
  "dean",
];

/** Audience, availability and bilingual field details per seeded template. */
export const FORM_AUDIENCES: Record<
  string,
  {
    audience: Audience;
    availableFrom?: string;
    availableUntil?: string;
    status?: string;
  }
> = {
  "ft-01": { audience: { roles: ["student"] } }, // course equivalency
  "ft-02": { audience: { roles: STAFF_ROLES } }, // travel funding
  "ft-03": {
    audience: {
      roles: [
        "quality_member",
        "quality_manager",
        "dept_head",
        "program_coordinator",
      ],
    },
  },
  "ft-04": { audience: { roles: ["staff", "dept_head", "vice_dean"] } }, // research
  "ft-05": {
    audience: {
      roles: ["admin_staff", "faculty_admin", "staff", "teaching_assistant"],
    },
  },
  "ft-06": {
    audience: {
      roles: ["student", "staff", "teaching_assistant", "admin_staff"],
    },
  }, // lab access
  "ft-07": { audience: { roles: ["student"] } }, // exam re-scheduling
};

/** Extra student-facing templates showing eligibility by level and dates. */
export function extraFormTemplates(today: Date): Item[] {
  const d = (days: number) =>
    new Date(today.getTime() + days * 86400000).toISOString().slice(0, 10);
  return [
    {
      id: "ft-08",
      code: "F-ST-10",
      category: "student",
      status: "published",
      versions: 1,
      submissions: 0,
      avgDays: 3,
      title: L("Graduation clearance request", "طلب إخلاء طرف للتخرج"),
      description: L(
        "For final-level students preparing to graduate.",
        "لطلاب المستوى الأخير المستعدين للتخرج.",
      ),
      audience: { roles: ["student"], levels: [4] } satisfies Audience,
      fields: [
        {
          id: "g1",
          label: L("Expected graduation term", "فصل التخرج المتوقع"),
          type: "select",
          required: true,
          options: [
            L("Spring 2027", "ربيع 2027"),
            L("Summer 2027", "صيف 2027"),
          ],
        },
        {
          id: "g2",
          label: L("Notes", "ملاحظات"),
          type: "textarea",
          required: false,
          placeholder: L(
            "Anything the faculty should know",
            "أي معلومات تود إبلاغ الكلية بها",
          ),
        },
      ],
    },
    {
      id: "ft-09",
      code: "F-ST-11",
      category: "student",
      status: "published",
      versions: 1,
      submissions: 0,
      avgDays: 2,
      title: L("Enrolment certificate request", "طلب إفادة قيد"),
      description: L(
        "An official certificate stating that you are enrolled at the faculty.",
        "إفادة رسمية بأنك مقيد بالكلية.",
      ),
      audience: { roles: ["student"] } satisfies Audience,
      availableFrom: d(-30),
      availableUntil: d(120),
      fields: [
        {
          id: "c1",
          label: L("Addressed to", "موجهة إلى"),
          type: "text",
          required: true,
          placeholder: L("e.g. Embassy, employer", "مثال: سفارة، جهة عمل"),
        },
        {
          id: "c2",
          label: L("Language of the certificate", "لغة الإفادة"),
          type: "select",
          required: true,
          options: [L("Arabic", "العربية"), L("English", "الإنجليزية")],
        },
        {
          id: "c3",
          label: L("Number of copies", "عدد النسخ"),
          type: "number",
          required: true,
          min: 1,
          max: 5,
        },
      ],
    },
    {
      id: "ft-10",
      code: "F-ST-12",
      category: "student",
      status: "published",
      versions: 1,
      submissions: 0,
      avgDays: 5,
      title: L(
        "Summer training placement (AI students)",
        "طلب تدريب صيفي (طلاب الذكاء الاصطناعي)",
      ),
      description: L(
        "Only for students in the Artificial Intelligence department.",
        "لطلاب قسم الذكاء الاصطناعي فقط.",
      ),
      audience: { roles: ["student"], departments: ["ai"] } satisfies Audience,
      fields: [
        {
          id: "t1",
          label: L("Preferred organisation", "الجهة المفضلة"),
          type: "text",
          required: true,
        },
      ],
    },
    {
      id: "ft-11",
      code: "F-ST-13",
      category: "student",
      status: "published",
      versions: 1,
      submissions: 0,
      avgDays: 3,
      title: L(
        "Late course withdrawal (closed)",
        "الانسحاب المتأخر من مقرر (مغلق)",
      ),
      description: L("The submission window has ended.", "انتهت فترة التقديم."),
      audience: { roles: ["student"] } satisfies Audience,
      availableFrom: d(-90),
      availableUntil: d(-10),
      fields: [
        {
          id: "w1",
          label: L("Course code", "رمز المقرر"),
          type: "text",
          required: true,
        },
      ],
    },
  ];
}

/** Ten question types, bilingual. */
const Q = {
  rating: (id: string, en: string, ar: string, required = true): Item => ({
    id,
    type: "rating",
    required,
    title: L(en, ar),
    scale: {
      min: 1,
      max: 5,
      minLabel: L("Poor", "ضعيف"),
      maxLabel: L("Excellent", "ممتاز"),
    },
  }),
  likert: (id: string, en: string, ar: string): Item => ({
    id,
    type: "likert",
    required: true,
    title: L(en, ar),
  }),
  single: (
    id: string,
    en: string,
    ar: string,
    opts: [string, string][],
    required = true,
  ): Item => ({
    id,
    type: "single_choice",
    required,
    title: L(en, ar),
    options: opts.map(([e, a], i) => ({
      id: `${id}-o${i + 1}`,
      label: L(e, a),
    })),
  }),
  multi: (
    id: string,
    en: string,
    ar: string,
    opts: [string, string][],
  ): Item => ({
    id,
    type: "multi_choice",
    required: false,
    title: L(en, ar),
    options: opts.map(([e, a], i) => ({
      id: `${id}-o${i + 1}`,
      label: L(e, a),
    })),
  }),
  dropdown: (
    id: string,
    en: string,
    ar: string,
    opts: [string, string][],
  ): Item => ({
    id,
    type: "dropdown",
    required: true,
    title: L(en, ar),
    options: opts.map(([e, a], i) => ({
      id: `${id}-o${i + 1}`,
      label: L(e, a),
    })),
  }),
  yesno: (id: string, en: string, ar: string): Item => ({
    id,
    type: "yes_no",
    required: true,
    title: L(en, ar),
  }),
  short: (id: string, en: string, ar: string, required = false): Item => ({
    id,
    type: "short_text",
    required,
    title: L(en, ar),
  }),
  long: (id: string, en: string, ar: string): Item => ({
    id,
    type: "long_text",
    required: false,
    title: L(en, ar),
    description: L(
      "Optional — please do not include personal data.",
      "اختياري — يرجى عدم ذكر بيانات شخصية.",
    ),
  }),
  number: (
    id: string,
    en: string,
    ar: string,
    min: number,
    max: number,
  ): Item => ({
    id,
    type: "number",
    required: true,
    title: L(en, ar),
    number: { min, max },
  }),
  date: (id: string, en: string, ar: string): Item => ({
    id,
    type: "date",
    required: false,
    title: L(en, ar),
  }),
};

export function demoSurveys(today: Date): Item[] {
  const d = (days: number) =>
    new Date(today.getTime() + days * 86400000).toISOString().slice(0, 10);
  const base = { illustrative: true, anonymous: true, allowMultiple: false };
  return [
    {
      ...base,
      id: "sv-01",
      code: "SV-CE-26F",
      category: "course",
      status: "published",
      estimatedMinutes: 5,
      opensAt: d(-14),
      closesAt: d(21),
      title: L("Course evaluation — Fall 2026", "تقييم المقررات — خريف 2026"),
      description: L(
        "Tell us about your courses this term. Your answers are anonymous.",
        "أخبرنا عن مقرراتك هذا الفصل. إجاباتك مجهولة الهوية.",
      ),
      audience: { roles: ["student"] },
      questions: [
        Q.dropdown(
          "q1",
          "Which course are you evaluating?",
          "ما المقرر الذي تقيّمه؟",
          [
            ["Data Structures", "هياكل البيانات"],
            ["Databases", "قواعد البيانات"],
            ["Machine Learning", "تعلم الآلة"],
          ],
        ),
        Q.rating("q2", "Overall quality of the course", "الجودة العامة للمقرر"),
        Q.likert(
          "q3",
          "The course objectives were clear.",
          "كانت أهداف المقرر واضحة.",
        ),
        Q.single(
          "q4",
          "How often did you attend?",
          "ما مدى انتظامك في الحضور؟",
          [
            ["Always", "دائماً"],
            ["Mostly", "غالباً"],
            ["Sometimes", "أحياناً"],
            ["Rarely", "نادراً"],
          ],
        ),
        Q.multi(
          "q5",
          "Which resources helped you most?",
          "ما الموارد الأكثر فائدة لك؟",
          [
            ["Lectures", "المحاضرات"],
            ["Labs", "المعامل"],
            ["Online materials", "المواد الإلكترونية"],
            ["Office hours", "الساعات المكتبية"],
          ],
        ),
        Q.number(
          "q6",
          "Hours of study per week for this course",
          "عدد ساعات المذاكرة أسبوعياً لهذا المقرر",
          0,
          40,
        ),
        Q.yesno(
          "q7",
          "Would you recommend this course to others?",
          "هل توصي بهذا المقرر لغيرك؟",
        ),
        Q.long("q8", "What should be improved?", "ما الذي ينبغي تحسينه؟"),
      ],
    },
    {
      ...base,
      id: "sv-06",
      code: "SV-LAB-26F",
      category: "labs",
      status: "published",
      estimatedMinutes: 3,
      opensAt: d(-7),
      closesAt: d(30),
      title: L(
        "Laboratory evaluation — Fall 2026",
        "تقييم المعامل — خريف 2026",
      ),
      description: L(
        "Rate the laboratories you used this term.",
        "قيّم المعامل التي استخدمتها هذا الفصل.",
      ),
      audience: { roles: ["student", "teaching_assistant"] },
      questions: [
        Q.dropdown("q1", "Laboratory", "المعمل", [
          ["AI Research Lab", "معمل أبحاث الذكاء الاصطناعي"],
          ["Cybersecurity Operations Lab", "معمل عمليات الأمن السيبراني"],
          ["Software Engineering Studio", "استوديو هندسة البرمجيات"],
        ]),
        Q.rating("q2", "Equipment condition", "حالة التجهيزات"),
        Q.rating("q3", "Availability of support", "توفر الدعم"),
        Q.date(
          "q4",
          "Date of your last visit (optional)",
          "تاريخ آخر زيارة (اختياري)",
        ),
        Q.short("q5", "One thing we should add", "شيء واحد تقترح إضافته"),
      ],
    },
    {
      ...base,
      id: "sv-08",
      code: "SV-AI-26",
      category: "other",
      status: "published",
      estimatedMinutes: 4,
      opensAt: d(-3),
      closesAt: d(14),
      title: L(
        "AI students — tools and resources survey",
        "استبيان طلاب الذكاء الاصطناعي — الأدوات والموارد",
      ),
      description: L(
        "Assigned to students of the Artificial Intelligence department, levels 2–3.",
        "موجّه لطلاب قسم الذكاء الاصطناعي في المستويين الثاني والثالث.",
      ),
      audience: { roles: ["student"], departments: ["ai"], levels: [2, 3] },
      questions: [
        Q.multi(
          "q1",
          "Which tools do you use for coursework?",
          "ما الأدوات التي تستخدمها في الدراسة؟",
          [
            ["Python notebooks", "دفاتر بايثون"],
            ["Cloud GPUs", "وحدات GPU سحابية"],
            ["Lab workstations", "محطات المعمل"],
          ],
        ),
        Q.likert(
          "q2",
          "I have enough computing resources for my projects.",
          "لدي موارد حوسبة كافية لمشروعاتي.",
        ),
        Q.short(
          "q3",
          "Which tool should the faculty provide?",
          "ما الأداة التي ينبغي أن توفرها الكلية؟",
          true,
        ),
      ],
    },
    {
      ...base,
      id: "sv-03",
      code: "SV-SAT-26",
      category: "satisfaction",
      status: "closed",
      estimatedMinutes: 6,
      opensAt: d(-120),
      closesAt: d(-60),
      title: L("Student satisfaction — 2026", "رضا الطلاب — 2026"),
      description: L(
        "Annual satisfaction survey (closed).",
        "استبيان الرضا السنوي (مغلق).",
      ),
      audience: { roles: ["student"] },
      questions: [
        Q.rating(
          "q1",
          "Overall satisfaction with the faculty",
          "الرضا العام عن الكلية",
        ),
        Q.long("q2", "Comments", "ملاحظات"),
      ],
    },
    {
      ...base,
      id: "sv-09",
      code: "SV-STAFF-26",
      category: "other",
      status: "published",
      estimatedMinutes: 4,
      opensAt: d(-5),
      closesAt: d(25),
      title: L(
        "Staff workload and development survey",
        "استبيان العبء الوظيفي والتطوير المهني",
      ),
      description: L(
        "For faculty members and teaching assistants.",
        "لأعضاء هيئة التدريس والهيئة المعاونة.",
      ),
      audience: {
        roles: [
          "staff",
          "teaching_assistant",
          "dept_head",
          "program_coordinator",
        ],
      },
      questions: [
        Q.number(
          "q1",
          "Teaching hours per week",
          "ساعات التدريس أسبوعياً",
          0,
          40,
        ),
        Q.likert("q2", "I have time for research.", "لدي وقت كافٍ للبحث."),
        Q.long("q3", "Training you would like", "التدريب الذي تحتاجه"),
      ],
    },
    {
      ...base,
      id: "sv-07",
      code: "SV-WS-27",
      category: "other",
      status: "draft",
      estimatedMinutes: 2,
      opensAt: null,
      closesAt: null,
      title: L(
        "Workshop series feedback (draft)",
        "تقييم سلسلة ورش العمل (مسودة)",
      ),
      description: L(
        "Draft survey — not visible to students.",
        "استبيان مسودة — لا يظهر للطلاب.",
      ),
      audience: { roles: ["student"] },
      questions: [
        Q.rating("q1", "Usefulness of the workshop", "مدى فائدة الورشة"),
      ],
    },
  ];
}

/** Illustrative submitted responses (for the management analytics only). */
export function demoSurveyResponses(today: Date): Item[] {
  const out: Item[] = [];
  const at = (n: number) =>
    new Date(today.getTime() - n * 3600000).toISOString();
  const pick = <T>(arr: T[], i: number) => arr[i % arr.length];
  for (let i = 0; i < 18; i++) {
    out.push({
      id: `svr-ce-${i + 1}`,
      surveyId: "sv-01",
      respondentId: `demo-respondent-${i + 1}`,
      status: "submitted",
      illustrative: true,
      startedAt: at(40 + i),
      submittedAt: at(39 + i),
      role: "student",
      answers: {
        q1: pick(["q1-o1", "q1-o2", "q1-o3"], i),
        q2: 2 + (i % 4),
        q3: 1 + ((i * 3) % 5),
        q4: pick(["q4-o1", "q4-o2", "q4-o3", "q4-o1"], i),
        q5: [
          pick(["q5-o1", "q5-o2", "q5-o3"], i),
          ...(i % 3 === 0 ? ["q5-o4"] : []),
        ],
        q6: 3 + (i % 9),
        q7: i % 4 !== 0,
        q8: i % 5 === 0 ? "More lab time (illustrative answer)" : "",
      },
    });
  }
  for (let i = 0; i < 9; i++) {
    out.push({
      id: `svr-lab-${i + 1}`,
      surveyId: "sv-06",
      respondentId: `demo-respondent-${30 + i}`,
      status: "submitted",
      illustrative: true,
      startedAt: at(20 + i),
      submittedAt: at(19 + i),
      role: "student",
      answers: {
        q1: pick(["q1-o1", "q1-o2", "q1-o3"], i),
        q2: 3 + (i % 3),
        q3: 2 + (i % 4),
        q4: "",
        q5: "",
      },
    });
  }
  return out;
}
