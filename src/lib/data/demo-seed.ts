/* ============================================================================
 * Demonstration data set (demo mode only)
 * ----------------------------------------------------------------------------
 * Built from the V2 sample data PLUS the verified institutional content in
 * src/content/institution.ts. Departments and programmes shown here are the
 * verified ones; everything else (staff, news, evidence, KPIs…) is SAMPLE
 * data for demonstrations and is labelled as such in the UI.
 * Never used in live mode — production data comes from PostgreSQL.
 * ==========================================================================*/

import { L } from "../i18n-core";
import { events, announcements, departments, programs } from "./core";
import { staffMembers } from "./staff";
import { standards, evidenceDocs, strategicGoals, improvement } from "./quality";
import { buildCommitteesSeed } from "./v3-seeds";
import { DEMO_PERSONAS } from "../demo-personas";
import { formTemplates, seedRequests } from "./forms";
import { surveyTemplates } from "./surveys";
import { catalog, rules } from "./regulations";
import { issues } from "./journal";
import { researchProjects, recentPublications } from "./research";
import {
  serviceRequests, internships, labs, equipmentInventory, maintenanceRequests,
} from "./services";
import { users as seedUsers } from "./admin";
void seedUsers; // replaced by DEMO_ACCOUNTS-derived users below (see buildInitialData)
import {
  videoItems, galleryItems, testimonials, studentLife, orgCharts,
} from "./college";
import {
  aboutSections, deanMessageRecord, blogCategories, partnershipCategories,
  swotItems, formSections, surveySections, regulationDocs, planRowsSeed,
  cohortsSeed, studentCohortAssignments, buildPostsSeed, buildPartnersSeed,
  SURVEY_CATEGORY_MAP, aboutVideos, socialLinks,
} from "./v3-seeds";

const unitByRole: Record<string, any> = {
  super_admin: L("IT Directorate", "مديرية تقنية المعلومات"),
  dean: L("Dean's Office", "مكتب العميد"),
  vice_dean: L("Academic Affairs", "شؤون التعليم"),
  quality_manager: L("Quality Center", "مركز الجودة"),
  dept_head: L("Computer Science Dept.", "قسم علوم الحاسب"),
  quality_member: L("Quality Committee", "لجنة الجودة"),
  staff: L("Faculty Member", "عضو هيئة تدريس"),
  admin_staff: L("Student Affairs", "شؤون الطلاب"),
  student: L("Student Body", "الطلاب"),
  editor: L("Media Office", "المكتب الإعلامي"),
  faculty_admin: L("Faculty Administration", "إدارة الكلية"),
  program_coordinator: L("Programme Office", "مكتب البرنامج"),
};

function seedArticles() {
  // Flatten journal articles with an issueId FK for manageable CRUD.
  return issues.flatMap((i) =>
    (i.articles ?? []).map((a) => ({ ...a, issueId: i.id, issueLabel: i.label }))
  );
}

function buildLegacyData(): Record<string, any[]> {
  // V3 migrations on top of the seed files:
  //  - standards get an explicit accreditation track (institutional by default)
  //  - evidence gets standardId + criterion derived from its sub-standard code
  //  - committees use Staff-Directory member refs with terms of office
  //  - news posts and partnerships gain full blog / detail-page fields
  const standardsV3 = standards.map((s: any) => ({ ...s, track: s.track ?? "institutional" }));
  // Flattened criteria (sub-standards) for evidence linking selects.
  const criteriaV3 = standardsV3.flatMap((s: any) =>
    (s.subs ?? []).map((sub: any) => ({
      id: sub.code,
      standardId: s.id,
      code: sub.code,
      name: { en: `${sub.code} — ${sub.title.en}`, ar: `${sub.code} — ${sub.title.ar}` },
    }))
  );
  const evidenceV3 = evidenceDocs.map((e: any) => ({
    ...e,
    criterion: e.criterion ?? e.standard,
    standardId: e.standardId ?? `s${String(e.standard).split(".")[0]}`,
    track: e.track ?? (String(e.standard).startsWith("P") ? "program" : "institutional"),
  }));
  // Surveys: legacy LText categories become managed section ids.
  const surveysV3 = surveyTemplates.map((s: any) => ({
    ...s,
    category: typeof s.category === "object" ? (SURVEY_CATEGORY_MAP[s.category.en] ?? "other") : s.category,
  }));
  return {
    // Sample items that would read as accreditation or ranking claims are
    // left out: the platform never states unverified institutional facts.
    news: buildPostsSeed().filter(noClaims),
    events: [...events].filter(noClaims),
    announcements: [...announcements].filter(noClaims),
    // "csy" was not an official department; sample staff move to Digital Information.
    // stf-07 is the sample profile of the "Faculty member" demo persona (faculty workspace).
    staff_members: staffMembers.map((m: any) => ({ ...m, dep: m.dep === "csy" ? "di" : m.dep, profileId: m.id === "stf-07" ? "demo-staff" : m.id === "stf-01" ? "demo-multi" : undefined })),
    standards: standardsV3,
    criteria: criteriaV3,
    evidence: evidenceV3,
    strategic_goals: [...strategicGoals],
    committees: buildCommitteesSeed(),
    improvement: [...improvement.correctiveActions],
    swot_items: [...swotItems],
    form_templates: [...formTemplates],
    form_sections: [...formSections],
    survey_sections: [...surveySections],
    requests: [...seedRequests],
    surveys: surveysV3,
    courses: catalog.map((c: any) => ({ ...c, id: c.code })),
    rules: [...rules],
    regulation_docs: [...regulationDocs],
    study_plans: [...planRowsSeed],
    cohorts: [...cohortsSeed],
    cohort_students: [...studentCohortAssignments],
    issues: issues.map((i) => ({ ...i, articles: undefined })),
    articles: seedArticles(),
    research_projects: [...researchProjects],
    publications: [...recentPublications],
    service_requests: [...serviceRequests],
    internships: [...internships],
    labs: [...labs],
    equipment: [...equipmentInventory],
    maintenance: [...maintenanceRequests],
    departments: [...departments],
    programs: [...programs],
    partnerships: buildPartnersSeed(),
    partnership_categories: [...partnershipCategories],
    blog_categories: [...blogCategories],
    about_sections: [...aboutSections],
    about_videos: [...aboutVideos],
    social_links: [...socialLinks],
    dean_message: [{ ...deanMessageRecord }],
    videos: [...videoItems],
    gallery: [...galleryItems],
    testimonials: [...testimonials],
    student_life: studentLife.map((x: any, i: number) => ({ ...x, order: x.order ?? i + 1 })),
    org_charts: [...orgCharts],
    users: [
      // The 10 demo role accounts (must match rbac.ts DEMO_ACCOUNTS so the
      // self-lock and last-admin guards bind to the signed-in session).
      ...DEMO_PERSONAS.map((p) => ({
        id: p.id,
        name: p.name,
        email: p.email,
        role: p.assignments[0].role,
        departmentId: p.departmentId,
        roles: p.assignments.map((a, i) => ({ id: `${p.id}-r${i}`, role: a.role, department_id: a.departmentId, is_primary: i === 0, expires_at: null })),
        unit: unitByRole[p.assignments[0].role],
        status: "active",
        lastLogin: "2026-11-22",
      })),
      // Extra sample accounts to demonstrate activation / deactivation.
      { id: "u-extra-1", name: L("Mariam Adel Fouad", "مريم عادل فؤاد"), email: "mariam.adel@demo.invalid", role: "student", unit: L("Information Systems", "نظم المعلومات"), status: "inactive", lastLogin: "2026-10-30" },
      { id: "u-extra-2", name: L("Eng. Salma Nabil", "م. سلمى نبيل"), email: "salma.nabil@demo.invalid", role: "admin_staff", unit: L("Labs Administration", "إدارة المعامل"), status: "inactive", lastLogin: "2026-11-05" },
    ],
  };
}

import * as INST from "../../content/institution";

const DEPT_LEGACY_ID: Record<string, string> = {
  "dept-cs": "cs", "dept-ai": "ai", "dept-is": "is", "dept-di": "di",
};

/** Departments: the four verified departments (legacy ids kept for references). */
function verifiedDepartments() {
  return INST.DEPARTMENTS.map((d) => ({
    id: DEPT_LEGACY_ID[d.id],
    code: d.code,
    slug: d.slug,
    name: L(d.name_en, d.name_ar),
    nameFull: L(`Department of ${d.name_en}`, `قسم ${d.name_ar}`),
    focus: L("", ""),
    order: d.sort_order,
    status: "published",
    verification: d.verification,
    sourceUrl: d.source_url,
  }));
}

function verifiedPrograms() {
  return INST.PROGRAMS.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: L(p.name_en, p.name_ar),
    degree: L("Bachelor", "بكالوريوس"),
    degreeLevel: p.degree_level,
    summary: L(p.summary_en, p.summary_ar),
    description: L(p.description_en, p.description_ar),
    credits: p.credit_hours ?? undefined,
    language: p.language_of_instruction,
    tracks: p.tracks,
    careerPaths: p.career_paths,
    status: "published",
    verification: p.verification,
    sourceUrl: p.source_url,
  }));
}

const EVIDENCE_STATUS: Record<string, string> = {
  approved: "approved", under_review: "under_review", draft: "pending_submission",
  pending: "submitted", rejected: "revision_required", submitted: "submitted",
};

const DEMO_RESPONSIBLE = ["demo-quality_member", "demo-staff", "demo-dept_head", "demo-program_coordinator"];
const DEMO_DEPTS = ["cs", "ai", "is", "di"];

/** Evidence in the V3 workflow shape (statuses, responsible person, history). */
function evidenceV3(legacy: any[], criteria: any[]) {
  return legacy.map((e: any, i: number) => {
    const status = EVIDENCE_STATUS[e.status] ?? "pending_submission";
    const crit = criteria.find((c) => c.code === (e.criterion ?? e.standard));
    const history: any[] = [{ at: "2026-09-15T09:00:00Z", from: null, to: "pending_submission", by: "demo-quality_manager" }];
    if (status !== "pending_submission") history.push({ at: `${e.updated}T10:00:00Z`, from: "pending_submission", to: "submitted", by: DEMO_RESPONSIBLE[i % 4] });
    if (["under_review", "approved", "revision_required"].includes(status)) history.push({ at: `${e.updated}T12:00:00Z`, from: "submitted", to: "under_review", by: "demo-quality_manager" });
    if (status === "revision_required") history.push({ at: `${e.updated}T15:00:00Z`, from: "under_review", to: "revision_required", by: "demo-quality_manager", note: "Please attach the signed version." });
    if (status === "approved") history.push({ at: `${e.updated}T15:00:00Z`, from: "under_review", to: "approved", by: "demo-quality_manager" });
    return {
      id: e.id,
      title: e.title,
      description: e.description ?? e.category,
      standardId: e.standardId,
      criterionId: crit?.id ?? null,
      departmentId: DEMO_DEPTS[i % 4],
      responsibleId: DEMO_RESPONSIBLE[i % 4],
      reviewerId: status === "pending_submission" ? null : "demo-quality_manager",
      academicYear: "2026-2027",
      status,
      reviewNote: status === "revision_required" ? "Please attach the signed version." : null,
      dueOn: "2027-02-20",
      file: e.file,
      kind: e.kind,
      version: e.version,
      size: e.size,
      updatedAt: `${e.updated}T15:00:00Z`,
      history,
    };
  });
}

/** KPIs with baseline / target / measurements, derived from the sample strategic plan. */
function kpisV3(goals: any[]) {
  const out: any[] = [];
  goals.forEach((g: any, gi: number) => {
    (g.kpis ?? []).forEach((k: any, ki: number) => {
      const num = (v: unknown) => parseFloat(String(v).replace(/,/g, ""));
      const baseline = num(k.baseline);
      const target = num(k.target);
      const actual = num(k.actual);
      if (!Number.isFinite(baseline) || !Number.isFinite(target)) return;
      const mid = Number.isFinite(actual) ? +(baseline + (actual - baseline) / 2).toFixed(2) : baseline;
      out.push({
        id: `kpi-${g.id}-${ki + 1}`,
        code: `KPI-${gi + 1}.${ki + 1}`,
        objectiveId: g.id,
        name: k.name,
        unit: k.unit?.en ?? "",
        direction: target >= baseline ? "increase" : "decrease",
        baseline,
        target,
        frequency: "annual",
        departmentId: DEMO_DEPTS[(gi + ki) % 4],
        responsibleId: "demo-quality_manager",
        measurements: Number.isFinite(actual)
          ? [
              { id: `m-${g.id}-${ki}-1`, period: "2024/25", periodEnd: "2025-06-30", actual: mid },
              { id: `m-${g.id}-${ki}-2`, period: "2025/26", periodEnd: "2026-06-30", actual },
            ]
          : [],
      });
    });
  });
  return out;
}

export function buildDemoData(): Record<string, any[]> {
  const legacy = buildLegacyData();
  const criteria = legacy.criteria;
  return {
    ...legacy,
    departments: verifiedDepartments(),
    programs: verifiedPrograms(),
    evidence: evidenceV3(legacy.evidence, criteria),
    frameworks: [
      { id: "fw-inst", code: "SAMPLE-INST", scope: "institutional", name: L("Institutional accreditation framework (sample)", "إطار الاعتماد المؤسسي (نموذج)"), active: true, order: 1 },
      { id: "fw-prog", code: "SAMPLE-PROG", scope: "program", name: L("Programme accreditation framework (sample)", "إطار اعتماد البرامج (نموذج)"), active: true, order: 2 },
    ],
    standards: legacy.standards.map((s: any) => ({ ...s, frameworkId: s.track === "program" ? "fw-prog" : "fw-inst" })),
    kpis: kpisV3(strategicGoals),
    hero_slides: INST.HERO_SLIDES.map((h) => ({
      id: h.id, title: L(h.title_en, h.title_ar), subtitle: L(h.subtitle_en, h.subtitle_ar), image: h.image_url,
      imageAlt: L(h.image_alt_en, h.image_alt_ar), ctaLabel: L(h.cta_label_en, h.cta_label_ar), ctaHref: h.cta_href,
      order: h.sort_order, status: "published",
    })),
    pages: INST.PAGES.map((p) => ({
      id: p.id, slug: p.slug, title: L(p.title_en, p.title_ar),
      summary: p.summary_en ? L(p.summary_en, p.summary_ar ?? "") : undefined,
      body: p.body_en ? L(p.body_en, p.body_ar ?? "") : undefined,
      sections: p.sections, heroImage: p.hero_image_url ?? undefined,
      verification: p.verification, sourceUrl: p.source_url ?? undefined, status: "published",
    })),
    site_settings: INST.SITE_SETTINGS.map((x) => ({
      id: x.key, group: x.group_key, value: L(x.value_en ?? "", x.value_ar ?? x.value_en ?? ""),
      verification: x.verification, sourceUrl: x.source_url ?? undefined,
    })),
    navigation: INST.NAVIGATION.map((n) => ({
      id: n.id, menu: n.menu, parentId: n.parent_id ?? undefined, label: L(n.label_en, n.label_ar),
      href: n.href, external: n.is_external, visible: true, order: n.sort_order,
    })),
    research_highlights: [],
    ...operationsSeed(),
  };
}

/* ---------------------------------------------------------------------------
 * Sample operational records for the role dashboards (DEMO ONLY).
 * Dates are relative to today so "overdue" and "upcoming" stay meaningful.
 * -------------------------------------------------------------------------*/
const CLAIM = /accredit|ranking|اعتماد|تصنيف/i;
function noClaims(x: { title?: unknown }): boolean {
  const t = x.title as { en?: string; ar?: string } | undefined;
  return !CLAIM.test(`${t?.en ?? ""} ${t?.ar ?? ""}`);
}

function day(offset: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}
function at(offset: number, hour: number): string {
  return `${day(offset)}T${String(hour).padStart(2, "0")}:00:00.000Z`;
}

function operationsSeed(): Record<string, any[]> {
  const task = (id: string, en: string, ar: string, assigneeId: string, departmentId: string | null, dueOffset: number, status: string, priority = "medium", sourceType = "manual") =>
    ({ id, title: L(en, ar), assigneeId, departmentId, dueOn: day(dueOffset), status, priority, progress: status === "done" ? 100 : status === "in_progress" ? 40 : 0, sourceType });
  return {
    tasks: [
      task("tsk-01", "Upload signed course specification (sample)", "رفع توصيف المقرر المعتمد (نموذج)", "demo-staff", "cs", -2, "in_progress", "high", "evidence"),
      task("tsk-02", "Review student advising notes (sample)", "مراجعة ملاحظات الإرشاد الأكاديمي (نموذج)", "demo-staff", "cs", 5, "todo"),
      task("tsk-03", "Prepare committee minutes (sample)", "إعداد محضر اللجنة (نموذج)", "demo-multi", "cs", 3, "todo", "medium", "meeting"),
      task("tsk-04", "Collect evidence for criterion 3.2 (sample)", "جمع أدلة البند 3.2 (نموذج)", "demo-quality_member", "cs", -1, "todo", "urgent", "evidence"),
      task("tsk-05", "Archive scanned enrollment letters (sample)", "أرشفة خطابات القيد الممسوحة (نموذج)", "demo-admin_staff", null, 2, "in_progress"),
      task("tsk-06", "Book lab for practical exams (sample)", "حجز معمل للاختبارات العملية (نموذج)", "demo-admin_staff", null, 9, "todo", "low"),
      task("tsk-07", "Department teaching load plan (sample)", "خطة الأعباء التدريسية للقسم (نموذج)", "demo-dept_head", "cs", 12, "todo", "high"),
      task("tsk-08", "Update study plan electives (sample)", "تحديث المقررات الاختيارية بالخطة (نموذج)", "demo-program_coordinator", "cs", 7, "in_progress"),
      task("tsk-09", "Close corrective action follow-up (sample)", "إغلاق متابعة الإجراء التصحيحي (نموذج)", "demo-quality_manager", null, -4, "blocked", "high", "capa"),
      task("tsk-10", "Website news draft for review (sample)", "مسودة خبر للموقع للمراجعة (نموذج)", "demo-faculty_admin", null, 1, "todo"),
    ],
    meetings: [
      { id: "mtg-01", title: L("Quality committee — monthly meeting (sample)", "لجنة الجودة — الاجتماع الشهري (نموذج)"), committeeId: "qc", departmentId: null, scheduledAt: at(3, 9), location: "Meeting room (sample)", status: "scheduled" },
      { id: "mtg-02", title: L("CS department council (sample)", "مجلس قسم علوم الحاسب (نموذج)"), committeeId: null, departmentId: "cs", scheduledAt: at(6, 10), location: "Department office (sample)", status: "scheduled" },
      { id: "mtg-03", title: L("Faculty administration briefing (sample)", "اجتماع الشؤون الإدارية (نموذج)"), committeeId: null, departmentId: null, scheduledAt: at(1, 11), location: "Dean's office (sample)", status: "scheduled" },
      { id: "mtg-04", title: L("Programme review workshop (sample)", "ورشة مراجعة البرنامج (نموذج)"), committeeId: null, departmentId: "cs", scheduledAt: at(-5, 12), location: "Seminar hall (sample)", status: "held" },
    ],
    documents: [
      { id: "doc-01", title: L("Internal procedures handbook (sample)", "دليل الإجراءات الداخلية (نموذج)"), category: "policy", departmentId: null, visibility: "internal", version: 3, status: "published", updatedAt: at(-3, 8) },
      { id: "doc-02", title: L("Exam committee guidelines (sample)", "إرشادات لجان الامتحانات (نموذج)"), category: "guideline", departmentId: null, visibility: "internal", version: 1, status: "under_review", updatedAt: at(-1, 8) },
      { id: "doc-03", title: L("CS department operating plan (sample)", "خطة تشغيل قسم علوم الحاسب (نموذج)"), category: "plan", departmentId: "cs", visibility: "internal", version: 2, status: "draft", updatedAt: at(-6, 8) },
      { id: "doc-04", title: L("Lab safety instructions (sample)", "تعليمات السلامة بالمعامل (نموذج)"), category: "guideline", departmentId: null, visibility: "public", version: 1, status: "published", updatedAt: at(-12, 8) },
    ],
    tickets: [
      { id: "tk-01", reference: "T-SAMPLE-01", kind: "request", category: "documents", subject: "Enrollment letter (sample)", submittedBy: "demo-student", departmentId: "cs", assignedTo: "demo-admin_staff", priority: "normal", status: "in_progress", createdAt: at(-2, 9) },
      { id: "tk-02", reference: "T-SAMPLE-02", kind: "complaint", category: "facilities", subject: "Lab PC not working (sample)", submittedBy: "demo-student", departmentId: "cs", assignedTo: null, priority: "high", status: "submitted", createdAt: at(-1, 9) },
      { id: "tk-03", reference: "T-SAMPLE-03", kind: "suggestion", category: "general", subject: "Extend library hours (sample)", submittedBy: "demo-student", departmentId: null, assignedTo: "demo-faculty_admin", priority: "low", status: "assigned", createdAt: at(-8, 9) },
      { id: "tk-04", reference: "T-SAMPLE-04", kind: "request", category: "academic", subject: "Course equivalency (sample)", submittedBy: "demo-student", departmentId: "cs", assignedTo: "demo-dept_head", priority: "normal", status: "resolved", createdAt: at(-15, 9) },
    ],
    internal_audits: [
      { id: "aud-01", title: L("Internal audit — teaching & learning (sample)", "مراجعة داخلية — التعليم والتعلم (نموذج)"), departmentId: "cs", leadAuditorId: "demo-quality_manager", plannedOn: day(14), status: "planned" },
      { id: "aud-02", title: L("Internal audit — student services (sample)", "مراجعة داخلية — خدمات الطلاب (نموذج)"), departmentId: null, leadAuditorId: "demo-quality_member", plannedOn: day(-10), conductedOn: day(-9), status: "reported" },
    ],
    quality_reports: [
      { id: "qr-01", reportType: "annual_quality", title: L("Annual quality report (sample draft)", "تقرير الجودة السنوي (مسودة نموذجية)"), departmentId: null, status: "draft", updatedAt: at(-4, 8) },
      { id: "qr-02", reportType: "program_review", title: L("Programme review report (sample)", "تقرير مراجعة البرنامج (نموذج)"), departmentId: "cs", status: "under_review", updatedAt: at(-2, 8) },
    ],
  };
}
