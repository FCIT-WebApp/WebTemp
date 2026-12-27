/* ============================================================================
 * Quality Assurance and Accreditation Unit — OFFICIAL content
 * ----------------------------------------------------------------------------
 * Source: «اللائحة الداخلية لوحدة ضمان الجودة والاعتماد», approved by Faculty
 * Council no. (12) on 30 August 2026 (preamble and articles 2–7 and 14).
 * The Arabic follows the regulation; the English is a translation of it.
 *
 * Not in the regulation, so not stated here:
 * telephone, e-mail and working hours. Holders of the posts change every
 * academic year, so the page shows the posts and not the names.
 * ==========================================================================*/

import { L, type LText } from "../lib/i18n-core";

type Committee = { key: string; name: LText; tasks: LText[] };

const COMMITTEES: Committee[] = [
  {
    key: "strategic-planning", name: L("Strategic Planning Committee", "لجنة التخطيط الاستراتيجي"),
    tasks: [
      L("Review the institution's vision, mission and strategic objectives periodically.", "مراجعة الرؤية والرسالة والأهداف الاستراتيجية للمؤسسة بصورة دورية."),
      L("Ensure that the faculty's vision and mission are consistent with those of the university.", "التأكد من اتساق رؤية ورسالة الكلية مع رؤية ورسالة الجامعة."),
      L("Identify stakeholders and involve them in planning.", "تحديد الأطراف المعنية وإشراكها في عمليات التخطيط."),
      L("Design and apply the data-collection tools needed for the environmental analysis.", "تصميم وتنفيذ أدوات جمع البيانات اللازمة للتحليل البيئي."),
      L("Carry out the SWOT analysis periodically.", "إجراء التحليل الرباعي SWOT Analysis بصورة دورية."),
      L("Identify gaps and development priorities.", "تحديد الفجوات والأولويات التطويرية."),
      L("Propose the priority strategic objectives.", "اقتراح الأهداف الاستراتيجية ذات الأولوية."),
      L("Set key performance indicators (KPIs) for each objective, with time-bound targets.", "تحديد مؤشرات الأداء الرئيسية KPIs لكل هدف والمستهدفات الزمنية لمؤشرات الأداء."),
      L("Prepare the strategic plan matrix.", "إعداد مصفوفة الخطة الاستراتيجية."),
      L("Prepare the annual operational plans.", "إعداد الخطط التنفيذية السنوية."),
      L("Define which departments, units and sections are responsible for carrying out activities.", "تحديد مسؤوليات الإدارات والوحدات والأقسام عن تنفيذ الأنشطة."),
      L("Determine the human, material and financial resources required.", "تحديد الموارد البشرية والمادية والمالية المطلوبة."),
      L("Set the implementation timetable.", "تحديد الجدول الزمني للتنفيذ."),
      L("Monitor completion rates periodically.", "متابعة نسب الإنجاز بصورة دورية."),
      L("Analyse deviations between targets and results.", "تحليل الانحرافات بين المستهدف والمتحقق."),
      L("Propose corrective actions.", "اقتراح الإجراءات التصحيحية."),
      L("Prepare half-yearly and annual follow-up reports.", "إعداد تقارير متابعة نصف سنوية/سنوية."),
      L("Use follow-up results in decision-making and in developing the plan.", "استخدام نتائج المتابعة في اتخاذ القرارات وتطوير الخطة."),
      L("Review and update the strategic plan in light of performance results and changes in the internal and external environment.", "مراجعة الخطة الاستراتيجية وتحديثها بناءً على نتائج الأداء والتغيرات في البيئة الداخلية والخارجية."),
      L("Keep and document all evidence related to strategic planning.", "حفظ وتوثيق جميع الأدلة والشواهد المتعلقة بالتخطيط الاستراتيجي."),
    ],
  },
  {
    key: "self-study", name: L("Self-Study Committee", "لجنة الدراسة الذاتية"),
    tasks: [
      L("Set a timetable and methodology for preparing the self-study, and define responsibilities and stages of work.", "وضع خطة زمنية ومنهجية لإعداد الدراسة الذاتية، وتحديد المسؤوليات ومراحل العمل."),
      L("Raise awareness among faculty members, staff and students of the importance of self-evaluation and of their role in providing data and evidence.", "توعية أعضاء هيئة التدريس والعاملين والطلاب بأهمية التقويم الذاتي ودورهم في توفير البيانات والأدلة."),
      L("Assign the accreditation standards and their indicators to specialised teams, with a person responsible for each standard.", "توزيع معايير الاعتماد ومؤشراتها على فرق عمل متخصصة، مع تحديد مسؤول كل معيار."),
      L("Collect the necessary quantitative and qualitative data from departments, sections, units and programmes.", "جمع البيانات الكمية والنوعية اللازمة من الإدارات والأقسام والوحدات والبرامج المختلفة."),
      L("Compile the evidence and documents that prove actual practice, rather than only describing it in the report.", "حصر الأدلة والوثائق التي تثبت الممارسات الفعلية، وليس مجرد وصفها في التقرير."),
      L("Analyse the data and compare it with the targets, standards and relevant performance indicators.", "تحليل البيانات ومقارنتها بالمستهدفات والمعايير ومؤشرات الأداء ذات الصلة."),
      L("Judge objectively how far each standard, indicator and requirement is met.", "الحكم بصورة موضوعية على مدى استيفاء كل معيار ومؤشر ومتطلب."),
      L("Identify good practices and strengths supported by evidence.", "تحديد الممارسات الجيدة ونقاط القوة المدعومة بالأدلة."),
      L("Identify shortcomings, gaps and problems that need development.", "تحديد جوانب القصور والفجوات والمشكلات التي تحتاج إلى تطوير."),
      L("Draft the final self-study report according to the Authority's template and requirements.", "صياغة التقرير النهائي للدراسة الذاتية وفق نموذج ومتطلبات الهيئة."),
      L("Turn the results of the self-study into improvement priorities and actions that can be carried out and measured.", "تحويل نتائج الدراسة الذاتية إلى أولويات وإجراءات تحسين قابلة للتنفيذ والقياس."),
      L("Review the report for consistency and accuracy, and for contradictions between data, evidence and results.", "مراجعة التقرير للتأكد من الاتساق والدقة وعدم وجود تناقضات بين البيانات والأدلة والنتائج."),
      L("Present the self-study to the unit's board and then to the Faculty Council for approval, following institutional procedures.", "عرض الدراسة الذاتية على مجلس إدارة وحدة الجودة ومن ثم على مجلس الكلية لاعتمادها وفق الإجراءات المؤسسية."),
      L("Organise evidence and documents, and prepare teams to answer the external review team's questions.", "تنظيم الأدلة والوثائق وتجهيز فرق العمل للرد على استفسارات فريق المراجعة الخارجية."),
      L("Follow up the corrective and improvement actions resulting from the self-study.", "متابعة تنفيذ الإجراءات التصحيحية والتحسينية الناتجة عن الدراسة الذاتية."),
    ],
  },
  {
    key: "programmes-review", name: L("Academic Programmes Follow-up and Internal Review Committee", "لجنة متابعة البرامج الأكاديمية والمراجعة الداخلية"),
    tasks: [
      L("Follow the delivery of the academic programme according to the approved regulations, the programme specification and the study plan.", "متابعة تنفيذ البرنامج الأكاديمي وفق اللائحة المعتمدة وتوصيف البرنامج والخطة الدراسية."),
      L("Ensure that the intended learning outcomes are clear, measurable and achieved by students.", "التأكد من أن مخرجات التعلم المستهدفة واضحة وقابلة للقياس ومتحققة لدى الطلاب."),
      L("Review the consistency of course specifications with learning outcomes, programme content, teaching strategies and assessment.", "مراجعة اتساق توصيفات المقررات مع مخرجات التعلم، ومحتوى البرنامج، واستراتيجيات التعليم، والتقييم."),
      L("Review the matrices linking courses to learning outcomes, and ensure that all outcomes are adequately covered.", "مراجعة مصفوفات ربط المقررات بمخرجات التعلم، والتأكد من وجود تغطية مناسبة لجميع مخرجات التعلم."),
      L("Review student assessment systems and methods and how well they measure learning outcomes.", "مراجعة نظم وأساليب تقييم الطلاب ومدى قدرتها على قياس مخرجات التعلم."),
      L("Follow the programme's performance indicators and analyse results against targets.", "متابعة مؤشرات الأداء الخاصة بالبرنامج وتحليل النتائج مقارنة بالمستهدفات."),
      L("Carry out periodic internal reviews of the programme, courses and teaching activities, prepare the internal review reports and submit them to the unit's board and then the Faculty Council.", "إجراء مراجعات داخلية دورية للبرنامج والمقررات والأنشطة التعليمية وإعداد تقارير المراجعة الداخلية ورفعها إلى مجلس إدارة وحدة ضمان الجودة والاعتماد ومن ثم مجلس الكلية."),
      L("Follow up the corrective and improvement actions resulting from reviews and reports in developing the programme.", "متابعة تنفيذ الإجراءات التصحيحية والتحسينية الناتجة عن المراجعات والتقارير في تطوير البرنامج."),
    ],
  },
  {
    key: "measurement", name: L("Measurement and Performance Evaluation Committee", "لجنة القياس وتقويم الأداء"),
    tasks: [
      L("Prepare and review the measurement and evaluation policy and procedures in line with the reference standards.", "إعداد ومراجعة سياسة وإجراءات القياس والتقويم بما يتوافق مع المعايير المرجعية."),
      L("Define academic, administrative and institutional performance indicators.", "تحديد مؤشرات الأداء الأكاديمية والإدارية والمؤسسية."),
      L("Design and follow up the mechanisms that measure the achievement of learning outcomes.", "تصميم ومتابعة آليات قياس تحقق مخرجات التعلم."),
      L("Analyse student results and rates of success, underperformance and graduation.", "تحليل نتائج الطلاب، ومعدلات النجاح، والتعثر، والتخرج."),
      L("Measure how far programmes and courses achieve their objectives and learning outcomes.", "قياس مدى تحقيق البرامج والمقررات لأهدافها ومخرجات تعلمها."),
      L("Design, run and analyse surveys of students, faculty members, graduates and employers.", "تصميم وتنفيذ وتحليل استبيانات الطلاب وأعضاء هيئة التدريس والخريجين وأصحاب العمل."),
      L("Analyse course and programme reports.", "إجراء تحليل تقارير المقررات والبرامج."),
      L("Carry out suitable statistical analyses and draw out trends and gaps.", "إجراء التحليلات الإحصائية المناسبة واستخلاص الاتجاهات والفجوات."),
      L("Compare performance across years, and with reference institutions or programmes when data is available.", "مقارنة الأداء عبر السنوات ومع مؤسسات أو برامج مرجعية عند توافر البيانات."),
      L("Measure the performance of units, departments, services and activities.", "قياس أداء الوحدات والإدارات والخدمات والأنشطة المختلفة."),
      L("Provide objective results to the board and then the Faculty Council to support decisions.", "تقديم نتائج موضوعية لمجلس الإدارة ومن ثم مجلس الكلية لدعم القرارات."),
      L("Measure the effect of corrective and improvement actions.", "قياس أثر الإجراءات التصحيحية والتحسينية."),
      L("Issue periodic measurement and performance evaluation reports and submit them to the competent bodies.", "إصدار تقارير دورية للقياس وتقويم الأداء ورفعها للجهات المختصة."),
    ],
  },
  {
    key: "support-training", name: L("Technical Support and Training Committee", "لجنة الدعم الفني والتدريب"),
    tasks: [
      L("Identify the training needs of faculty members, teaching assistants and administrative staff from the analysis of performance and gaps.", "تحديد الاحتياجات التدريبية لأعضاء هيئة التدريس والهيئة المعاونة والجهاز الإداري بناءً على تحليل الأداء والفجوات."),
      L("Prepare an annual training plan linked to the strategic plan and to the needs of quality and the academic programmes.", "إعداد خطة تدريب سنوية مرتبطة بالخطة الاستراتيجية واحتياجات الجودة والبرامج الأكاديمية."),
      L("Give units, departments and programmes technical support in applying quality assurance and accreditation requirements.", "تقديم الدعم الفني للوحدات والأقسام والبرامج في تطبيق متطلبات ضمان الجودة والاعتماد."),
      L("Spread the concepts of quality and accreditation and the NAQAAE standards among the faculty's staff.", "نشر مفاهيم الجودة والاعتماد ومعايير NAQAAE بين العاملين بالكلية."),
      L("Help programme and department coordinators prepare programme and course specifications, their reports and outcome matrices.", "مساعدة منسقي البرامج والأقسام في إعداد توصيفات البرامج والمقررات وتقاريرها ومصفوفات المخرجات."),
      L("Train faculty members to prepare measurement tools, measure learning outcomes and analyse results.", "تدريب أعضاء هيئة التدريس على إعداد أدوات القياس، وقياس مخرجات التعلم وتحليل النتائج."),
      L("Train faculty members in modern teaching strategies, e-learning, active learning and interactive learning.", "تدريب أعضاء هيئة التدريس على استراتيجيات التدريس الحديثة والتعليم الإلكتروني والتعلم النشط والتعلم التفاعلي."),
      L("Support the continuous development of staff's academic and professional skills.", "دعم التطوير المستمر للمهارات الأكاديمية والمهنية للعاملين."),
      L("Measure participants' satisfaction with training programmes and how far the programmes achieve their objectives.", "قياس رضا المشاركين عن البرامج التدريبية ومدى تحقيقها لأهدافها."),
      L("Verify that training carries over into actual practice and improves performance.", "التحقق من انتقال أثر التدريب إلى الممارسة الفعلية وتحسن الأداء."),
      L("Build an integrated database of training, technical support and their results.", "إنشاء قاعدة بيانات متكاملة للتدريب والدعم الفني ونتائجه."),
      L("Develop the training programmes according to evaluation results and the institution's needs.", "تطوير البرامج التدريبية بناءً على نتائج التقييم واحتياجات المؤسسة."),
    ],
  },
];

const lines = (list: LText[], lang: "en" | "ar") => list.map((x) => x[lang]).join("\n");

export const QUALITY_UNIT = {
  id: "unit-quality", slug: "quality-assurance-unit", kind: "unit", group: "quality",
  name: L("Quality Assurance and Accreditation Unit", "وحدة ضمان الجودة والاعتماد"),
  summary: L(
    "Spreads the culture of quality in the faculty, builds its quality system and follows up performance and academic outcomes.",
    "الجهة المسؤولة بالكلية عن نشر ثقافة الجودة وبناء منظومتها ومتابعة الأداء وجودة المخرجات الأكاديمية."),
  // Preamble (part of the regulation under article 1).
  overview: L(
    [
      "The Quality Assurance and Accreditation Unit is one of the faculty's important organisational units. It carries out continuous self-evaluation and plays an important role in spreading the culture of quality among the members of the faculty and developing their skills in managing quality systems.",
      "The faculty drew up internal regulations for the unit, approved by Faculty Council no. (2) on 18 October 2025.",
      "Following developments in the standards of the National Authority for Quality Assurance and Accreditation of Education (NAQAAE) and their requirements, the regulations were updated and approved by Faculty Council no. (12) on 30 August 2026. This is part of Innovation University's commitment to academic excellence and to meeting the requirements of total quality, in line with the legislation governing higher education in the Arab Republic of Egypt.",
      "The unit works within the Private and National Universities Law no. (12) of 2009, its executive regulations and their amendments; the Universities Organisation Law no. (49) of 1972, its executive regulations and the laws and decisions amending and supplementing them; the decision establishing Innovation University; the regulations and decisions governing work at the university; the standards and guides of the National Authority for Quality Assurance and Accreditation of Education; and the approved policies, guides and procedures issued by the university and its Quality Assurance Centre.",
      "The unit is responsible in the Faculty of Computers and Information Technology for spreading the culture of quality, building the quality system, following up performance and the quality of academic outcomes, and keeping all documents and evidence of quality management practice, so that the mission and objectives of the faculty and the university are achieved.",
    ].join("\n\n"),
    [
      "تُعد وحدة ضمان الجودة والاعتماد من الوحدات التنظيمية الهامة في الكلية، حيث تتولى مهام التقويم الذاتي المستمر، كما أنها تلعب دوراً هاماً ومهماً في نشر ثقافة الجودة بين أفراد الكلية وتنمية مهاراتهم فيما يتعلق بإدارة نظم الجودة.",
      "وضعت الكلية لائحة داخلية لوحدة ضمان الجودة والاعتماد وقد تم اعتمادها بمجلس الكلية رقم (2) بتاريخ 18/10/2025م.",
      "واستناداً إلى التطورات ومتطلبات معايير الهيئة القومية لضمان جودة التعليم والاعتماد (NAQAAE) تم تحديث اللائحة واعتمادها بمجلس الكلية رقم (12) بتاريخ 30/8/2026م، وذلك في إطار التزام جامعة الابتكار بالتميز الأكاديمي والوفاء بمتطلبات الجودة الشاملة، وانسجاماً مع التشريعات المنظمة للتعليم العالي في جمهورية مصر العربية.",
      "تعمل وحدة ضمان الجودة والاعتماد في إطار قانون الجامعات الخاصة والأهلية رقم (12) لسنة 2009 ولائحته التنفيذية وتعديلاتهما، وقانون تنظيم الجامعات رقم (49) لسنة 1972م ولائحته التنفيذية والقوانين والقرارات المعدلة والمكملة لهما، وقرار إنشاء جامعة الابتكار، واللوائح والقرارات المنظمة للعمل بالجامعة، ومعايير وأدلة الهيئة القومية لضمان جودة التعليم والاعتماد، وما يصدر عن الجامعة ومركز ضمان الجودة من سياسات وأدلة وإجراءات معتمدة.",
      "وحدة ضمان الجودة والاعتماد بكلية الحاسبات وتكنولوجيا المعلومات هي الجهة المسؤولة عن نشر ثقافة الجودة، بناء منظومة الجودة، متابعة الأداء، جودة المخرجات الأكاديمية والاحتفاظ بجميع الوثائق والأدلة الخاصة بالممارسات التطبيقية لإدارة الجودة بما يضمن تحقيق رسالة وأهداف الكلية والجامعة.",
    ].join("\n\n")),
  // Articles 3 and 4.
  vision: L(
    "Leadership and excellence in applying quality assurance and continuous improvement systems at the Faculty of Computers and Information Technology, in support of institutional and programme accreditation and of competitiveness locally, regionally and internationally.",
    "الريادة والتميز في تطبيق نظم ضمان الجودة والتحسين المستمر بكلية الحاسبات وتكنولوجيا المعلومات، بما يدعم تحقيق الاعتماد المؤسسي والبرامجي ويعزز التنافسية محلياً وإقليمياً ودولياً."),
  mission: L(
    "The unit builds and runs an integrated system of quality assurance and continuous improvement in the academic, research, administrative and community fields, through evidence-based evaluation, analysis of performance indicators, spreading the culture of quality and supporting academic programmes in meeting accreditation requirements, so as to fulfil the mission of the faculty and the university and meet the needs of beneficiaries and the labour market.",
    "تعمل وحدة ضمان الجودة والاعتماد على بناء وتفعيل منظومة متكاملة لضمان الجودة والتحسين المستمر في المجالات الأكاديمية والبحثية والإدارية والمجتمعية، من خلال التقييم المبني على الأدلة، وتحليل مؤشرات الأداء، ونشر ثقافة الجودة، ودعم البرامج الأكاديمية في استيفاء متطلبات الاعتماد، بما يحقق رسالة الكلية والجامعة ويلبي احتياجات المستفيدين وسوق العمل."),
  // Article 5.
  goals: [
    L("Raise awareness of the concepts and standards of quality assurance and of institutional and programme accreditation among all members of the faculty (faculty members, teaching assistants, administrative staff and students), and encourage their active participation in continuous improvement.",
      "نشر الوعي بمفاهيم ومعايير ضمان الجودة والاعتماد المؤسسي والبرامجي بين كافة منسوبي الكلية (أعضاء هيئة التدريس، الهيئة المعاونة، الإداريين، الطلاب)، وتشجيع مشاركتهم الفاعلة في عمليات التحسين المستمر."),
    L("Prepare, manage and follow up the institutional and programme self-studies periodically.",
      "إعداد وإدارة ومتابعة الدراسة الذاتية المؤسسية والبرامجية بصورة دورية."),
    L("Establish and apply an integrated and effective quality management system that agrees with national and international standards, and develop mechanisms for the comprehensive periodic follow-up and evaluation of academic, administrative and research performance.",
      "إنشاء وتطبيق منظومة متكاملة وفعّالة لإدارة الجودة تتوافق مع المعايير الوطنية والدولية، مع تطوير آليات للمتابعة والتقييم الدوري الشامل للأداء الأكاديمي والإداري والبحثي."),
    L("Build, follow up and analyse the key performance indicators (KPIs) of the faculty and its programmes and compare them with the targets.",
      "بناء ومتابعة وتحليل مؤشرات الأداء (KPIs) الرئيسية للكلية وبرامجها ومقارنتها بالمستهدفات."),
    L("Prepare all academic programmes, and the faculty in general, to obtain accreditation from specialised national and international bodies, and ensure that the faculty continues to meet the requirements of institutional accreditation.",
      "تأهيل كافة البرامج الأكاديمية والكلية بشكل عام للحصول على الاعتماد من الهيئات الوطنية والدولية المتخصصة، وضمان استمرارية استيفاء الكلية لمتطلبات الاعتماد المؤسسي."),
    L("Assure and develop the quality of curricula in line with the latest scientific developments and the requirements of the labour market, and improve the quality of teaching, student services, research and its outputs, to strengthen graduates' competitiveness and increase the contribution to knowledge and innovation.",
      "ضمان جودة المناهج الدراسية وتطويرها بما يتلاءم مع أحدث التطورات العلمية ومتطلبات سوق العمل، وتحسين جودة العملية التعليمية والخدمات الطلابية، وتطوير جودة البحث العلمي ومخرجاته، لتعزيز القدرات التنافسية للخريجين وزيادة المساهمة في المعرفة والابتكار."),
    L("Identify, analyse and follow up the risks that affect the quality of academic, administrative, research and community performance, and propose preventive and corrective actions.",
      "تحديد وتحليل ومتابعة المخاطر المؤثرة على جودة الأداء الأكاديمي والإداري والبحثي والمجتمعي، واقتراح الإجراءات الوقائية والتصحيحية."),
    L("Ensure that teaching and research programmes match the needs of the local community and the labour market, and strengthen the faculty's role in offering consultancy, training and innovative technical solutions to community and industrial institutions, so as to reinforce its part in comprehensive development.",
      "ضمان توافق البرامج التعليمية والبحثية مع احتياجات المجتمع المحلي وسوق العمل، وتفعيل دور الكلية في تقديم الاستشارات والتدريب والحلول التقنية المبتكرة للمؤسسات المجتمعية والصناعية، بما يعزز دور الكلية في التنمية الشاملة."),
    L("Follow up improvement plans and close observations within the operational quality cycle (data collection, data analysis, gap identification, improvement plan, implementation, impact measurement, re-evaluation).",
      "متابعة تنفيذ خطط التحسين وإغلاق الملاحظات ضمن الآليات التنفيذية للجودة من (جمع البيانات، تحليل البيانات، تحديد فجوة، خطة تحسين، تنفيذ، قياس أثر، إعادة تقييم)."),
  ],
  services: [], audience: [],
  // Article 14 — same shape as page sections, so the CMS edits them with the same editor.
  committees: COMMITTEES.map((c) => ({ key: c.key, kind: "committee", title_en: c.name.en, title_ar: c.name.ar, body_en: lines(c.tasks, "en"), body_ar: lines(c.tasks, "ar") })),
  // Article 6 — organisational chart; the dashes give the level (see parseOutline).
  structure: [
    L("Board of the unit", "مجلس إدارة الوحدة"),
    L("- Director of the unit", "- مدير الوحدة"),
    L("-- Deputy director of the unit", "-- نائب مدير الوحدة"),
    ...COMMITTEES.map((c) => L(`--- ${c.name.en}`, `--- ${c.name.ar}`)),
    L("-- Quality coordinators of the academic programmes", "-- منسقو الجودة بالبرامج الأكاديمية"),
  ],
  // Article 7.
  board: [
    L("Dean of the Faculty — chair of the board", "عميد الكلية — رئيس مجلس الإدارة"),
    L("Vice Dean for Education and Student Affairs — deputy chair", "وكيل الكلية لشئون التعليم والطلاب — نائب رئيس مجلس الإدارة"),
    L("Director of the unit", "مدير الوحدة"),
    L("Deputy director of the unit", "نائب مدير الوحدة"),
    L("A faculty member from each department or programme", "عضو هيئة تدريس من كل قسم/برنامج"),
    L("A representative of the administrative staff", "ممثل عن الجهاز الإداري"),
    L("A representative of the students", "ممثل عن الطلاب"),
    L("A representative of graduates or the labour market", "ممثل خريجين أو سوق العمل"),
    L("Secretary of the unit", "سكرتير الوحدة"),
  ],
  // Aim: article 5. The status is not in the regulation: it was given by the faculty on 27 December 2026.
  accreditationStatus: "preparing",
  accreditationNote: L(
    "The unit aims to obtain accreditation from the National Authority for Quality Assurance and Accreditation of Education (NAQAAE), followed by international programme accreditation.",
    "تهدف الوحدة إلى الحصول على الاعتماد من الهيئة القومية لضمان جودة التعليم والاعتماد (NAQAAE)، ومن ثم الاعتماد البرامجي الدولي."),
  guideUrl: "https://innovationuniversity-my.sharepoint.com/:b:/r/personal/mohamed_abdulkhaliq_iu_edu_eg/_layouts/15/onedrive.aspx?id=%2Fpersonal%2Fmohamed%5Fabdulkhaliq%5Fiu%5Fedu%5Feg%2FDocuments%2FQuality%20Assurance%2F%D9%84%D8%A7%D8%A6%D8%AD%D8%A9%20%D9%88%D8%AD%D8%AF%D8%A9%20%D8%B6%D9%85%D8%A7%D9%86%20%D8%A7%D9%84%D8%AC%D9%88%D8%AF%D8%A9%20%D9%88%D8%A7%D9%84%D8%A7%D8%B9%D8%AA%D9%85%D8%A7%D8%AF%20%D9%85%D8%B9%D8%AA%D9%85%D8%AF%20%D9%85%D8%AC%D9%84%D8%B3%20%D9%83%D9%84%D9%8A%D8%A9%20%D8%B1%D9%82%D9%85%2012%20%D8%A8%D8%AA%D8%A7%D8%B1%D9%8A%D8%AE%2030%20%D8%A3%D8%BA%D8%B3%D8%B7%D8%B3%202026%2Epdf&parent=%2Fpersonal%2Fmohamed%5Fabdulkhaliq%5Fiu%5Fedu%5Feg%2FDocuments%2FQuality%20Assurance&share=cQo4XgjDgdy9TJ2OubyV0QwnEgUCdPd6zUjjF%2DBFMiHtamYtUw",
  guideLabel: L("Internal regulations of the Quality Assurance and Accreditation Unit", "اللائحة الداخلية لوحدة ضمان الجودة والاعتماد"),
  guideNote: L("Approved by Faculty Council no. (12) on 30 August 2026 · PDF, in Arabic", "معتمدة من مجلس الكلية رقم (12) بتاريخ 30 أغسطس 2026 · ملف PDF"),
  headId: null, memberIds: [] as string[],
  // Article 2.
  location: L("Third floor, room D3.9, faculty building", "الدور الثالث، غرفة D3.9، مبنى الكلية"),
  hours: null, email: null, phone: null, website: null,
  link: "/quality-assurance", linkLabel: L("Quality assurance & accreditation", "ضمان الجودة والاعتماد"),
  tools: ["/portal/quality/dashboard", "/portal/quality/standards", "/portal/quality/review", "/portal/quality/committees", "/portal/quality/improvement"],
  image: "/illustrations/quality/quality-hero.jpg", media: [],
  order: 1, status: "published", illustrative: false,
};
