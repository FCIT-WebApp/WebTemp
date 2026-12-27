import "server-only";

/* ============================================================================
 * Collection ↔ database mapping (live mode)
 * ----------------------------------------------------------------------------
 * The portals address data by collection key (`useCollection("news")`).
 * Each key maps either to
 *   - a normalised table (spec below): known fields → typed columns,
 *     bilingual { en, ar } values → *_en / *_ar columns, anything else →
 *     the `attributes` jsonb column (forward compatible, nothing is lost), or
 *   - the transitional `module_records` table (legacy modules).
 * ==========================================================================*/

export type FieldType = "text" | "ltext" | "date" | "timestamp" | "number" | "bool" | "json" | "tags";

export type FieldSpec = { col: string; type: FieldType };

export type TableSpec = {
  kind: "table";
  table: string;
  /** Permission module checked by the server and by RLS. */
  module: string;
  /** Primary-key column name (default "id"). */
  pk?: string;
  workflow: boolean;
  softDelete: boolean;
  fields: Record<string, FieldSpec>;
  /** App field whose English value seeds the slug on create. */
  slugFrom?: string;
  /** PostgREST select expression (embeds allowed). */
  select?: string;
  order?: { col: string; ascending: boolean }[];
  /** Extra row → app transformation. */
  fromDb?: (row: Record<string, unknown>, item: Record<string, unknown>) => Record<string, unknown>;
  /** Extra app → row transformation (applied after the generic mapping). */
  toDb?: (values: Record<string, unknown>, row: Record<string, unknown>, isCreate: boolean) => Record<string, unknown>;
  /** Department column used for scoped permission checks. */
  departmentField?: string;
  ownerField?: string;
};

export type ModuleSpec = { kind: "module"; module: string };

export type CollectionSpec = TableSpec | ModuleSpec;

const f = (col: string, type: FieldType = "text"): FieldSpec => ({ col, type });

const WORKFLOW_FIELDS: Record<string, FieldSpec> = {
  status: f("status"),
  publishAt: f("publish_at", "timestamp"),
  expiresAt: f("expires_at", "timestamp"),
  reviewNote: f("review_note"),
};

const RANKS: Record<string, string> = {
  professor: "professor", associate: "associate_professor", assistant: "assistant_professor",
  lecturer: "lecturer", ta: "teaching_assistant",
};
const RANKS_BACK = Object.fromEntries(Object.entries(RANKS).map(([k, v]) => [v, k]));

export const COLLECTION_SPECS: Record<string, CollectionSpec> = {
  news: {
    kind: "table", table: "cms_news", module: "news", workflow: true, softDelete: true, slugFrom: "title",
    departmentField: "departmentId",
    fields: {
      ...WORKFLOW_FIELDS,
      slug: f("slug"), title: f("title", "ltext"), excerpt: f("excerpt", "ltext"), body: f("body", "ltext"),
      image: f("cover_image_url"), categoryId: f("category_id"), departmentId: f("department_id"),
      author: f("author_name"), tags: f("tags", "tags"), featured: f("is_featured", "bool"), date: f("published_on", "date"),
      media: f("media", "json"), eventId: f("related_event_id"),
    },
    order: [{ col: "published_on", ascending: false }, { col: "created_at", ascending: false }],
  },
  events: {
    kind: "table", table: "cms_events", module: "events", workflow: true, softDelete: true, slugFrom: "title",
    departmentField: "departmentId",
    fields: {
      ...WORKFLOW_FIELDS,
      slug: f("slug"), title: f("title", "ltext"), description: f("description", "ltext"), location: f("location", "ltext"),
      image: f("image_url"), registrationUrl: f("registration_url"), departmentId: f("department_id"),
      startsAt: f("starts_at", "timestamp"), endsAt: f("ends_at", "timestamp"),
      media: f("media", "json"), agenda: f("agenda", "json"), speakers: f("speakers", "json"),
    },
    order: [{ col: "starts_at", ascending: false }],
    fromDb: (row) => ({ date: typeof row.starts_at === "string" ? row.starts_at.slice(0, 10) : undefined }),
    toDb: (values, row) => {
      if (typeof values.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(values.date) && !values.startsAt) {
        row.starts_at = `${values.date}T09:00:00+02:00`;
      }
      return row;
    },
  },
  announcements: {
    kind: "table", table: "cms_announcements", module: "announcements", workflow: true, softDelete: true,
    fields: {
      ...WORKFLOW_FIELDS,
      title: f("title", "ltext"), body: f("body", "ltext"), audience: f("audience"),
      pinned: f("is_pinned", "bool"), link: f("link_href"),
    },
    order: [{ col: "is_pinned", ascending: false }, { col: "created_at", ascending: false }],
    fromDb: (row) => ({
      date: typeof (row.publish_at ?? row.created_at) === "string" ? String(row.publish_at ?? row.created_at).slice(0, 10) : undefined,
      priority: row.priority === "urgent" || row.priority === "important" ? "high" : "normal",
    }),
    toDb: (values, row) => {
      if (values.priority === "high") row.priority = "important";
      else if (values.priority === "normal") row.priority = "normal";
      return row;
    },
  },
  departments: {
    kind: "table", table: "departments", module: "departments", workflow: true, softDelete: true, slugFrom: "name",
    // A department's own id is its department (department-scoped editing).
    departmentField: "id",
    fields: {
      vision: f("vision", "ltext"), mission: f("mission", "ltext"), researchAreas: f("research_areas", "json"), email: f("contact_email"),
      ...WORKFLOW_FIELDS,
      slug: f("slug"), code: f("code"), name: f("name", "ltext"), focus: f("summary", "ltext"),
      description: f("description", "ltext"), image: f("image_url"), order: f("sort_order", "number"),
      verification: f("verification"),
    },
    order: [{ col: "sort_order", ascending: true }],
  },
  programs: {
    kind: "table", table: "academic_programs", module: "programs", workflow: true, softDelete: true, slugFrom: "name",
    departmentField: "dep",
    fields: {
      ...WORKFLOW_FIELDS,
      slug: f("slug"), name: f("name", "ltext"), summary: f("summary", "ltext"), description: f("description", "ltext"),
      dep: f("department_id"), credits: f("credit_hours", "number"), years: f("duration_years", "number"),
      degreeLevel: f("degree_level"), language: f("language_of_instruction"), image: f("image_url"),
      tracks: f("tracks", "json"), careerPaths: f("career_paths", "json"), verification: f("verification"),
    },
    order: [{ col: "sort_order", ascending: true }],
    toDb: (values, row, isCreate) => {
      if (isCreate && !row.degree_level) row.degree_level = "bachelor";
      return row;
    },
  },
  staff_members: {
    kind: "table", table: "faculty_profiles", module: "staff_members", workflow: true, softDelete: true,
    departmentField: "dep", ownerField: "profileId",
    fields: {
      ...WORKFLOW_FIELDS,
      name: f("full_name", "ltext"), dep: f("department_id"), email: f("email"), specialization: f("research_interests", "ltext"),
      bio: f("bio", "ltext"), photo: f("photo_url"), scholar: f("scholar_url"), orcid: f("orcid"),
      position: f("position", "ltext"), leadership: f("is_leadership", "bool"), profileId: f("profile_id"),
      slug: f("slug"), qualifications: f("qualifications", "json"), publications: f("publications", "json"),
      courses: f("courses", "json"), links: f("links", "json"), council: f("is_council_member", "bool"),
      councilRole: f("council_role", "ltext"), office: f("office", "ltext"), order: f("sort_order", "number"),
    },
    order: [{ col: "sort_order", ascending: true }, { col: "full_name_en", ascending: true }],
    fromDb: (row) => ({ rank: RANKS_BACK[String(row.academic_rank)] ?? "lecturer" }),
    toDb: (values, row) => {
      if (typeof values.rank === "string") row.academic_rank = RANKS[values.rank] ?? "other";
      return row;
    },
  },
  gallery: {
    kind: "table", table: "cms_gallery_items", module: "gallery", workflow: true, softDelete: true,
    fields: {
      ...WORKFLOW_FIELDS,
      title: f("title", "ltext"), image: f("image_url"), alt: f("alt", "ltext"), date: f("taken_on", "date"),
      albumKey: f("album"), order: f("sort_order", "number"),
    },
    order: [{ col: "taken_on", ascending: false }],
  },
  blog_categories: {
    kind: "table", table: "cms_categories", module: "blog_categories", workflow: false, softDelete: false, slugFrom: "name",
    fields: { slug: f("slug"), name: f("name", "ltext"), order: f("sort_order", "number") },
    order: [{ col: "sort_order", ascending: true }],
    fromDb: () => ({ status: "active" }),
  },
  hero_slides: {
    kind: "table", table: "cms_hero_slides", module: "hero_slides", workflow: true, softDelete: true,
    fields: {
      ...WORKFLOW_FIELDS,
      title: f("title", "ltext"), subtitle: f("subtitle", "ltext"), image: f("image_url"), imageAlt: f("image_alt", "ltext"),
      ctaLabel: f("cta_label", "ltext"), ctaHref: f("cta_href"), order: f("sort_order", "number"),
    },
    order: [{ col: "sort_order", ascending: true }],
  },
  pages: {
    kind: "table", table: "cms_pages", module: "pages", workflow: true, softDelete: true, slugFrom: "title",
    fields: {
      ...WORKFLOW_FIELDS,
      slug: f("slug"), title: f("title", "ltext"), summary: f("summary", "ltext"), body: f("body", "ltext"),
      sections: f("sections", "json"), heroImage: f("hero_image_url"), verification: f("verification"), sourceUrl: f("source_url"),
    },
    order: [{ col: "slug", ascending: true }],
  },
  research_highlights: {
    kind: "table", table: "cms_research_highlights", module: "research_highlights", workflow: true, softDelete: true,
    departmentField: "departmentId",
    fields: {
      ...WORKFLOW_FIELDS,
      title: f("title", "ltext"), summary: f("summary", "ltext"), image: f("image_url"), link: f("link_href"),
      departmentId: f("department_id"), order: f("sort_order", "number"),
    },
    order: [{ col: "sort_order", ascending: true }],
  },
  site_settings: {
    kind: "table", table: "cms_site_settings", module: "site_settings", pk: "key", workflow: false, softDelete: false,
    fields: { group: f("group_key"), value: f("value", "ltext"), verification: f("verification"), sourceUrl: f("source_url") },
    order: [{ col: "group_key", ascending: true }, { col: "key", ascending: true }],
  },
  navigation: {
    kind: "table", table: "cms_navigation_items", module: "navigation", workflow: false, softDelete: false,
    fields: {
      menu: f("menu"), parentId: f("parent_id"), label: f("label", "ltext"), href: f("href"),
      external: f("is_external", "bool"), visible: f("is_visible", "bool"), order: f("sort_order", "number"),
    },
    order: [{ col: "menu", ascending: true }, { col: "sort_order", ascending: true }],
  },
  frameworks: {
    kind: "table", table: "accreditation_frameworks", module: "standards", workflow: false, softDelete: true,
    fields: {
      code: f("code"), scope: f("scope"), programId: f("program_id"), name: f("name", "ltext"),
      issuingBody: f("issuing_body", "ltext"), version: f("version"), description: f("description", "ltext"),
      active: f("is_active", "bool"), order: f("sort_order", "number"),
    },
    order: [{ col: "sort_order", ascending: true }],
  },
  standards: {
    kind: "table", table: "accreditation_standards", module: "standards", workflow: false, softDelete: true,
    select: "*, accreditation_frameworks(scope), accreditation_criteria(id, code, title_en, title_ar, deleted_at, accreditation_indicators(title_en, title_ar, deleted_at))",
    fields: {
      frameworkId: f("framework_id"), code: f("code"), title: f("title", "ltext"), description: f("description", "ltext"),
      weight: f("weight", "number"), order: f("sort_order", "number"),
    },
    order: [{ col: "sort_order", ascending: true }, { col: "code", ascending: true }],
    fromDb: (row) => {
      const fw = row.accreditation_frameworks as { scope?: string } | null;
      const crit = ((row.accreditation_criteria as Record<string, unknown>[] | null) ?? []).filter((c) => !c.deleted_at);
      return {
        track: fw?.scope ?? "institutional",
        subs: crit.map((c) => ({
          code: c.code,
          title: { en: c.title_en, ar: c.title_ar },
          indicators: ((c.accreditation_indicators as Record<string, unknown>[] | null) ?? [])
            .filter((i) => !i.deleted_at).map((i) => ({ en: i.title_en, ar: i.title_ar })),
        })),
        accreditation_frameworks: undefined,
        accreditation_criteria: undefined,
      };
    },
  },
  criteria: {
    kind: "table", table: "accreditation_criteria", module: "standards", workflow: false, softDelete: true,
    fields: {
      standardId: f("standard_id"), code: f("code"), title: f("title", "ltext"),
      description: f("description", "ltext"), order: f("sort_order", "number"),
    },
    order: [{ col: "code", ascending: true }],
    fromDb: (row) => ({
      name: { en: `${row.code} — ${row.title_en}`, ar: `${row.code} — ${row.title_ar}` },
    }),
  },
  evidence: {
    kind: "table", table: "quality_evidence", module: "evidence", workflow: false, softDelete: true,
    departmentField: "departmentId", ownerField: "responsibleId",
    fields: {
      title: f("title", "ltext"), description: f("description", "ltext"), standardId: f("standard_id"),
      criterionId: f("criterion_id"), indicatorId: f("indicator_id"), departmentId: f("department_id"),
      responsibleId: f("responsible_id"), reviewerId: f("reviewer_id"), academicYear: f("academic_year_id"),
      status: f("status"), reviewNote: f("review_note"), dueOn: f("due_on", "date"),
      submittedAt: f("submitted_at", "timestamp"), reviewedAt: f("reviewed_at", "timestamp"),
      approvedAt: f("approved_at", "timestamp"), approvedBy: f("approved_by"),
      confidential: f("is_confidential", "bool"),
    },
    order: [{ col: "updated_at", ascending: false }],
  },
  users: {
    kind: "table", table: "profiles", module: "users", workflow: false, softDelete: false,
    departmentField: "departmentId",
    fields: {
      name: f("full_name", "ltext"), email: f("email"), departmentId: f("department_id"),
      title: f("title", "ltext"), phone: f("phone"),
    },
    order: [{ col: "full_name_en", ascending: true }],
    // role_key is derived from user_roles (multi-role assignments) and read-only here.
    fromDb: (row) => ({ role: row.role_key ?? null, status: row.is_active ? "active" : "inactive", unit: row.department_id ?? null }),
    toDb: (values, row) => {
      if (values.status === "active" || values.status === "inactive") row.is_active = values.status === "active";
      delete row.email; // e-mail changes go through Supabase Auth, never a direct profile edit
      return row;
    },
  },
  tasks: {
    kind: "table", table: "tasks", module: "tasks", workflow: false, softDelete: true,
    departmentField: "departmentId", ownerField: "assigneeId",
    fields: {
      title: f("title", "ltext"), description: f("description"), assigneeId: f("assignee_id"), departmentId: f("department_id"),
      priority: f("priority"), dueOn: f("due_on", "date"), status: f("status"), progress: f("progress_pct", "number"),
      sourceType: f("source_type"), sourceId: f("source_id"),
    },
    order: [{ col: "due_on", ascending: true }],
  },
  meetings: {
    kind: "table", table: "meetings", module: "meetings", workflow: false, softDelete: true,
    departmentField: "departmentId",
    fields: {
      title: f("title", "ltext"), committeeId: f("committee_id"), departmentId: f("department_id"),
      scheduledAt: f("scheduled_at", "timestamp"), location: f("location"), agenda: f("agenda"), status: f("status"),
    },
    order: [{ col: "scheduled_at", ascending: true }],
  },
  documents: {
    kind: "table", table: "documents", module: "documents", workflow: true, softDelete: true,
    departmentField: "departmentId",
    fields: {
      title: f("title", "ltext"), description: f("description", "ltext"), category: f("category"),
      departmentId: f("department_id"), visibility: f("visibility"), version: f("current_version", "number"),
      ...WORKFLOW_FIELDS,
    },
    order: [{ col: "updated_at", ascending: false }],
  },
  tickets: {
    kind: "table", table: "tickets", module: "tickets", workflow: false, softDelete: true,
    departmentField: "departmentId", ownerField: "assignedTo",
    fields: {
      reference: f("reference"), kind: f("kind"), category: f("category"), subject: f("subject"), description: f("description"),
      submittedBy: f("submitted_by"), departmentId: f("department_id"), assignedTo: f("assigned_to"),
      priority: f("priority"), status: f("status"), resolution: f("resolution"),
    },
    order: [{ col: "created_at", ascending: false }],
  },
  internal_audits: {
    kind: "table", table: "internal_audits", module: "internal_audits", workflow: false, softDelete: true,
    departmentField: "departmentId", ownerField: "leadAuditorId",
    fields: {
      title: f("title", "ltext"), scope: f("scope", "ltext"), departmentId: f("department_id"), leadAuditorId: f("lead_auditor_id"),
      plannedOn: f("planned_on", "date"), conductedOn: f("conducted_on", "date"), findings: f("findings"), status: f("status"),
    },
    order: [{ col: "planned_on", ascending: true }],
  },
  quality_reports: {
    kind: "table", table: "quality_reports", module: "quality_reports", workflow: true, softDelete: true,
    departmentField: "departmentId",
    fields: {
      reportType: f("report_type"), title: f("title", "ltext"), summary: f("summary", "ltext"),
      programId: f("program_id"), departmentId: f("department_id"), ...WORKFLOW_FIELDS,
    },
    order: [{ col: "updated_at", ascending: false }],
  },
  kpis: {
    kind: "table", table: "kpis", module: "kpis", workflow: false, softDelete: true,
    departmentField: "departmentId", ownerField: "responsibleId",
    select: "*, kpi_measurements(id, period_label, period_end, actual_value, note, deleted_at)",
    fields: {
      code: f("code"), objectiveId: f("objective_id"), name: f("name", "ltext"), unit: f("unit"),
      direction: f("direction"), baseline: f("baseline_value", "number"), target: f("target_value", "number"),
      frequency: f("frequency"), departmentId: f("department_id"), responsibleId: f("responsible_id"),
      dataSource: f("data_source", "ltext"),
    },
    order: [{ col: "code", ascending: true }],
    fromDb: (row) => ({
      measurements: ((row.kpi_measurements as Record<string, unknown>[] | null) ?? [])
        .filter((m) => !m.deleted_at)
        .map((m) => ({ id: m.id, period: m.period_label, periodEnd: m.period_end, actual: Number(m.actual_value), note: m.note }))
        .sort((a, b) => String(a.periodEnd).localeCompare(String(b.periodEnd))),
      kpi_measurements: undefined,
    }),
  },
  students: {
    kind: "table", table: "students", module: "students", workflow: false, softDelete: true,
    departmentField: "departmentId", ownerField: "profileId",
    fields: {
      profileId: f("profile_id"), studentNo: f("student_code"), name: f("full_name", "ltext"), programId: f("program_id"),
      departmentId: f("department_id"), level: f("level", "number"), advisorId: f("advisor_id"), status: f("academic_status"),
      gpa: f("gpa", "number"), credits: f("credits_completed", "number"),
    },
    order: [{ col: "student_code", ascending: true }],
  },
  /* ---------------- V3.2 corrections: forms & surveys ---------------- */
  form_templates: {
    kind: "table", table: "form_templates", module: "form_templates", workflow: false, softDelete: true,
    fields: {
      code: f("code"), category: f("category"), title: f("title", "ltext"), description: f("description", "ltext"),
      fields: f("fields", "json"), status: f("status"), audience: f("audience", "json"),
      availableFrom: f("available_from", "date"), availableUntil: f("available_until", "date"),
      versions: f("versions", "number"), avgDays: f("processing_days", "number"),
    },
    order: [{ col: "code", ascending: true }],
  },
  requests: {
    kind: "table", table: "form_requests", module: "requests", workflow: false, softDelete: true,
    departmentField: "departmentId", ownerField: "requesterId",
    fields: {
      templateId: f("template_id"), requesterId: f("requester_id"), departmentId: f("department_id"), title: f("title", "ltext"),
      requester: f("requester_name", "ltext"), data: f("data", "json"), attachments: f("attachments", "json"),
      step: f("step", "number"), status: f("status"), history: f("history", "json"), submittedAt: f("submitted_at", "timestamp"),
    },
    order: [{ col: "submitted_at", ascending: false }],
    fromDb: (row) => ({ ref: row.id }),
  },
  surveys: {
    kind: "table", table: "surveys", module: "surveys", workflow: false, softDelete: true,
    fields: {
      code: f("code"), category: f("category"), title: f("title", "ltext"), description: f("description", "ltext"),
      questions: f("questions", "json"), status: f("status"), audience: f("audience", "json"),
      opensAt: f("opens_at", "timestamp"), closesAt: f("closes_at", "timestamp"), estimatedMinutes: f("estimated_minutes", "number"),
      anonymous: f("anonymous", "bool"), allowMultiple: f("allow_multiple", "bool"), illustrative: f("illustrative", "bool"),
    },
    order: [{ col: "updated_at", ascending: false }],
  },
  survey_responses: {
    kind: "table", table: "survey_responses", module: "survey_responses", workflow: false, softDelete: false,
    ownerField: "respondentId",
    fields: {
      surveyId: f("survey_id"), respondentId: f("respondent_id"), status: f("status"), answers: f("answers", "json"),
      startedAt: f("started_at", "timestamp"), submittedAt: f("submitted_at", "timestamp"),
    },
    order: [{ col: "started_at", ascending: false }],
  },
  /* ---------------- V3.2 unified website ---------------- */
  labs: {
    kind: "table", table: "laboratories", module: "labs", workflow: true, softDelete: true, slugFrom: "name",
    departmentField: "dep",
    fields: {
      ...WORKFLOW_FIELDS,
      slug: f("slug"), code: f("code"), dep: f("department_id"), name: f("name", "ltext"), overview: f("overview", "ltext"),
      room: f("room"), capacity: f("capacity", "number"), pcs: f("workstations", "number"), responsibleId: f("responsible_profile_id"),
      facilities: f("facilities", "json"), equipment: f("equipment", "json"), applications: f("applications", "json"),
      courses: f("courses", "json"), media: f("media", "json"), image: f("image_url"), order: f("sort_order", "number"),
    },
    order: [{ col: "sort_order", ascending: true }],
    fromDb: (row) => ({ operational: row.is_operational === false ? "maintenance" : "operational" }),
    toDb: (values, row) => {
      if (typeof values.operational === "string") row.is_operational = values.operational !== "maintenance";
      return row;
    },
  },
  research_projects: {
    kind: "table", table: "research_projects", module: "research_projects", workflow: true, softDelete: true, slugFrom: "title",
    departmentField: "departmentId",
    fields: {
      ...WORKFLOW_FIELDS,
      slug: f("slug"), departmentId: f("department_id"), labId: f("laboratory_id"), title: f("title", "ltext"),
      summary: f("summary", "ltext"), description: f("description", "ltext"), area: f("area_en"), stage: f("stage"), leadId: f("lead_profile_id"),
      researcherIds: f("researcher_ids", "tags"), funder: f("funding", "ltext"), image: f("image_url"), media: f("media", "json"),
    },
    order: [{ col: "updated_at", ascending: false }],
    fromDb: (row) => ({ start: row.start_year ? `${row.start_year}-01-01` : null, end: row.end_year ? `${row.end_year}-12-31` : null }),
    toDb: (values, row) => {
      if (typeof values.start === "string" && values.start) row.start_year = Number(values.start.slice(0, 4));
      if (typeof values.end === "string" && values.end) row.end_year = Number(values.end.slice(0, 4));
      return row;
    },
  },
  publications: {
    kind: "table", table: "publications", module: "publications", workflow: true, softDelete: true, slugFrom: "title",
    departmentField: "departmentId",
    fields: {
      ...WORKFLOW_FIELDS,
      departmentId: f("department_id"), projectId: f("research_project_id"), year: f("year", "number"),
      doi: f("doi"), url: f("url"), staffIds: f("author_profile_ids", "tags"), kind: f("kind"),
      slug: f("slug"), abstract: f("abstract", "ltext"), summary: f("summary", "ltext"), scholarUrl: f("scholar_url"), pdfUrl: f("pdf_url"),
    },
    order: [{ col: "year", ascending: false }],
    fromDb: (row) => ({
      title: { en: row.title, ar: row.title_ar ?? row.title }, authors: { en: row.authors, ar: row.authors },
      venue: { en: row.venue ?? "", ar: row.venue_ar ?? row.venue ?? "" },
      pdf: row.pdf_path ? { url: `/api/files/pub/${row.id}`, name: row.pdf_name, size: Number(row.pdf_size ?? 0), type: "application/pdf", path: row.pdf_path } : null,
    }),
    toDb: (values, row) => {
      const plain = (v: unknown, k: "en" | "ar" = "en") => (typeof v === "object" && v ? String((v as Record<string, string>)[k] ?? "") : String(v ?? ""));
      if (values.title !== undefined) { row.title = plain(values.title); row.title_ar = plain(values.title, "ar") || null; }
      if (values.authors !== undefined) row.authors = plain(values.authors);
      if (values.venue !== undefined) { row.venue = plain(values.venue) || null; row.venue_ar = plain(values.venue, "ar") || null; }
      const pdf = values.pdf as { path?: string; url?: string; name?: string; size?: number } | null | undefined;
      if (pdf === null) { row.pdf_path = null; row.pdf_name = null; row.pdf_size = null; }
      else if (pdf && typeof pdf === "object") { row.pdf_path = pdf.path ?? null; row.pdf_name = pdf.name ?? null; row.pdf_size = pdf.size ?? null; if (!pdf.path && pdf.url?.startsWith("https://")) row.pdf_url = pdf.url; }
      return row;
    },
  },
  partnership_categories: {
    kind: "table", table: "partnership_categories", module: "partnership_categories", workflow: false, softDelete: false, slugFrom: "name",
    fields: { slug: f("slug"), name: f("name", "ltext"), order: f("sort_order", "number") },
    order: [{ col: "sort_order", ascending: true }],
  },
  partnerships: {
    kind: "table", table: "cms_partnerships", module: "partnerships", workflow: true, softDelete: true, slugFrom: "name",
    fields: {
      ...WORKFLOW_FIELDS,
      slug: f("slug"), categoryId: f("category_id"), name: f("name", "ltext"), summary: f("summary", "ltext"),
      description: f("description", "ltext"), logo: f("logo_url"), website: f("website_url"), partnerStatus: f("partner_status"),
      startDate: f("starts_on", "date"), endDate: f("ends_on", "date"), benefits: f("benefits", "json"), media: f("media", "json"),
      illustrative: f("is_illustrative", "bool"), order: f("sort_order", "number"),
    },
    order: [{ col: "sort_order", ascending: true }],
  },
  // Faculty units and centres. `module` drives the permission checks; news,
  // events and documents point back to a unit through their `unitId`.
  units: {
    kind: "table", table: "faculty_units", module: "units", workflow: true, softDelete: true, slugFrom: "name",
    fields: {
      ...WORKFLOW_FIELDS,
      slug: f("slug"), kind: f("kind"), group: f("unit_group"), name: f("name", "ltext"), summary: f("summary", "ltext"),
      overview: f("overview", "ltext"), vision: f("vision", "ltext"), mission: f("mission", "ltext"),
      goals: f("goals", "json"), services: f("services", "json"), audience: f("audience", "json"),
      committees: f("committees", "json"), structure: f("structure", "json"), board: f("board", "json"),
      accreditationStatus: f("accreditation_status"), accreditationNote: f("accreditation_note", "ltext"),
      guideUrl: f("guide_url"), guideLabel: f("guide_label", "ltext"), guideNote: f("guide_note", "ltext"),
      headId: f("head_profile_id"), memberIds: f("member_profile_ids", "json"), location: f("location", "ltext"), hours: f("hours", "ltext"),
      email: f("email"), phone: f("phone"), website: f("website_url"), link: f("related_href"), linkLabel: f("related_label", "ltext"),
      tools: f("tools", "json"), image: f("image_url"), media: f("media", "json"),
      illustrative: f("is_illustrative", "bool"), order: f("sort_order", "number"),
    },
    order: [{ col: "sort_order", ascending: true }],
  },
  academic_documents: {
    kind: "table", table: "academic_documents", module: "academic_documents", workflow: true, softDelete: true, slugFrom: "title",
    departmentField: "departmentId",
    fields: {
      ...WORKFLOW_FIELDS,
      slug: f("slug"), category: f("category"), departmentId: f("department_id"), programId: f("program_id"),
      title: f("title", "ltext"), description: f("description", "ltext"), academicYear: f("academic_year"), version: f("version"),
      order: f("sort_order", "number"),
    },
    order: [{ col: "sort_order", ascending: true }],
    fromDb: (row) => ({ file: row.file_path ? { url: `/api/files/doc/${row.id}`, name: row.file_name, size: Number(row.file_size ?? 0), type: row.mime_type, path: row.file_path } : null }),
    toDb: (values, row) => {
      const file = values.file as { path?: string; url?: string; name?: string; size?: number } | null | undefined;
      if (file === null) { row.file_path = null; row.file_name = null; row.file_size = null; }
      else if (file && typeof file === "object") {
        row.file_path = file.path ?? (file.url?.startsWith("https://") ? file.url : null);
        row.file_name = file.name ?? null; row.file_size = file.size ?? null;
      }
      return row;
    },
  },
  student_activities: {
    kind: "table", table: "student_activities", module: "student_activities", workflow: true, softDelete: true, slugFrom: "title",
    departmentField: "departmentId",
    fields: {
      ...WORKFLOW_FIELDS,
      slug: f("slug"), category: f("category"), departmentId: f("department_id"), title: f("title", "ltext"),
      summary: f("summary", "ltext"), body: f("body", "ltext"), date: f("happened_on", "date"), location: f("location", "ltext"),
      image: f("image_url"), media: f("media", "json"),
    },
    order: [{ col: "happened_on", ascending: false }],
  },
  social_links: {
    kind: "table", table: "cms_social_links", module: "social_links", workflow: false, softDelete: false,
    fields: {
      platform: f("platform"), label: f("label", "ltext"), url: f("url"), visible: f("is_visible", "bool"),
      order: f("sort_order", "number"), verification: f("verification"),
    },
    order: [{ col: "sort_order", ascending: true }],
  },
  contact_messages: {
    kind: "table", table: "contact_messages", module: "contact_messages", workflow: false, softDelete: false,
    fields: {
      name: f("full_name"), email: f("email"), phone: f("phone"), topic: f("topic"), subject: f("subject"),
      message: f("message"), status: f("status"), handledBy: f("handled_by"), handledAt: f("handled_at", "timestamp"),
      note: f("internal_note"), receivedAt: f("created_at", "timestamp"),
    },
    order: [{ col: "created_at", ascending: false }],
  },
};

export function specFor(key: string): CollectionSpec {
  return COLLECTION_SPECS[key] ?? { kind: "module", module: key };
}

/* ---------------------------------------------------------------------------
 * Generic mapping
 * -------------------------------------------------------------------------*/

const SYSTEM_APP_KEYS = new Set([
  "id", "archived", "createdAt", "createdBy", "updatedAt", "updatedBy", "attributes",
  "submittedAt", "submittedBy", "reviewedAt", "reviewedBy", "approvedAt", "approvedBy", "publishedAt", "publishedBy",
]);

const SYSTEM_DB_COLS = new Set([
  "created_at", "created_by", "updated_at", "updated_by", "deleted_at", "attributes",
  "submitted_at", "submitted_by", "reviewed_at", "reviewed_by", "approved_at", "approved_by",
  "published_at", "published_by",
]);

function isLText(v: unknown): v is { en?: unknown; ar?: unknown } {
  return typeof v === "object" && v !== null && !Array.isArray(v) && ("en" in v || "ar" in v);
}

function emptyToNull(v: unknown): unknown {
  return v === "" || v === undefined ? null : v;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

/** App values → database row for a table spec. */
export function toRow(spec: TableSpec, values: Record<string, unknown>, isCreate: boolean): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  const extra: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    if (SYSTEM_APP_KEYS.has(key)) continue;
    const field = spec.fields[key];
    if (!field) {
      if (value !== undefined) extra[key] = value;
      continue;
    }
    switch (field.type) {
      case "ltext": {
        const lt = isLText(value) ? value : { en: value, ar: value };
        row[`${field.col}_en`] = emptyToNull(typeof lt.en === "string" ? lt.en.trim() : lt.en);
        row[`${field.col}_ar`] = emptyToNull(typeof lt.ar === "string" ? lt.ar.trim() : lt.ar);
        break;
      }
      case "number":
        row[field.col] = value === "" || value === null || value === undefined ? null : Number(value);
        break;
      case "bool":
        row[field.col] = Boolean(value);
        break;
      case "tags":
        row[field.col] = Array.isArray(value)
          ? value.map(String)
          : typeof value === "string" ? value.split(",").map((s) => s.trim()).filter(Boolean) : [];
        break;
      case "date":
        row[field.col] = typeof value === "string" && value ? value.slice(0, 10) : null;
        break;
      default:
        row[field.col] = emptyToNull(value);
    }
  }
  if (Object.keys(extra).length) row.attributes = extra;
  if (isCreate && spec.slugFrom && !row.slug && "slug" in spec.fields) {
    const src = values[spec.slugFrom];
    const base = slugify(isLText(src) ? String(src.en ?? "") : String(src ?? "")) || "item";
    row.slug = `${base}-${Math.random().toString(36).slice(2, 7)}`;
  }
  return spec.toDb ? spec.toDb(values, row, isCreate) : row;
}

/** Database row → app item for a table spec. */
export function fromRow(spec: TableSpec, row: Record<string, unknown>): Record<string, unknown> {
  const pk = spec.pk ?? "id";
  const attrs = (row.attributes && typeof row.attributes === "object" ? row.attributes : {}) as Record<string, unknown>;
  const item: Record<string, unknown> = { ...attrs };
  for (const [key, field] of Object.entries(spec.fields)) {
    if (field.type === "ltext") {
      const en = row[`${field.col}_en`];
      const ar = row[`${field.col}_ar`];
      if (en != null || ar != null) item[key] = { en: (en as string) ?? "", ar: (ar as string) ?? "" };
    } else if (row[field.col] !== undefined && row[field.col] !== null) {
      item[key] = field.type === "number" ? Number(row[field.col]) : row[field.col];
    }
  }
  item.id = row[pk];
  item.archived = Boolean(row.deleted_at);
  for (const [col, key] of [
    ["created_at", "createdAt"], ["created_by", "createdBy"], ["updated_at", "updatedAt"], ["updated_by", "updatedBy"],
    ["submitted_at", "submittedAt"], ["submitted_by", "submittedBy"], ["reviewed_at", "reviewedAt"], ["reviewed_by", "reviewedBy"],
    ["approved_at", "approvedAt"], ["approved_by", "approvedBy"], ["published_at", "publishedAt"], ["published_by", "publishedBy"],
  ] as const) {
    if (row[col] != null) item[key] = row[col];
  }
  const extra = spec.fromDb ? spec.fromDb(row, item) : {};
  for (const [k, v] of Object.entries(extra)) {
    if (v === undefined) delete item[k];
    else item[k] = v;
  }
  return item;
}

export function isSystemDbColumn(col: string) {
  return SYSTEM_DB_COLS.has(col);
}
