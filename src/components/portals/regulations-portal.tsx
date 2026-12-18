"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen, Scale, FileDown, CircleCheck, CalendarRange, Layers, ListChecks,
  GraduationCap, Upload, Users,
} from "lucide-react";
import type { PortalProps } from "@/components/platform/portal-content";
import { useUI } from "@/lib/store";
import { useLang, common, fmtDate, L, type LText } from "@/lib/i18n";
import { useCollection } from "@/lib/collections";
import { canAct, useRole } from "@/lib/rbac";
import { PortalTabs } from "@/components/platform/portal-tabs";
import { PageHeader } from "@/components/platform/page-header";
import { SectionCard, Chip, SelectFilter, InfoItem, DemoNote, EmptyState, StatusBadge } from "@/components/platform/ui-bits";
import { DataTable, type Column } from "@/components/platform/data-table";
import { CrudManager } from "@/components/platform/crud-manager";
import {
  regulationDocsEntity, studyPlanRowsEntity, cohortsEntity, coursesEntity,
} from "@/components/platform/entity-schemas";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  rules, ruleCategoryLabels, ruleTextForEdition, gradingScale,
  type RuleCategory,
} from "@/lib/data/regulations";
import { departments } from "@/lib/data/core";

const TABS = [
  { value: "overview", label: { en: "Regulations", ar: "اللوائح" } },
  { value: "catalog", label: { en: "Course Catalog", ar: "دليل المقررات" } },
  { value: "plans", label: { en: "Study Plans", ar: "الخطط الدراسية" } },
  { value: "cohorts", label: { en: "Versions & Cohorts", ar: "الإصدارات والدفعات" } },
  { value: "rules", label: { en: "Dynamic Rules Engine", ar: "محرك القواعد" } },
];

const EDITION_LABEL: Record<string, LText> = {
  "2020": L("2020 Edition", "لائحة 2020"),
  "2023": L("2023 Edition", "لائحة 2023"),
  "2026": L("2026 Edition", "لائحة 2026"),
};

const REG_CATEGORY_LABEL: Record<string, LText> = {
  bylaw: L("Bylaw", "لائحة أساسية"),
  executive: L("Executive rules", "قواعد تنفيذية"),
  grading: L("Grading", "التقديرات"),
  transfer: L("Transfer & equivalency", "التحويل والمعادلة"),
  graduation: L("Graduation", "التخرج"),
};

export function RegulationsPortal({ page, params }: PortalProps) {
  const active = TABS.some((x) => x.value === page) ? page : "overview";
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={{ en: "Undergraduate & postgraduate", ar: "الجامعى والدراسات العليا" }}
        title={{ en: "Academic Regulations Portal", ar: "بوابة اللوائح الأكاديمية" }}
        description={{
          en: "Regulation documents with official PDFs, course catalog, study plans, versions & cohorts — all managed through this portal and linked to the applicable student cohorts.",
          ar: "وثائق اللوائح بملفات PDF الرسمية ودليل المقررات والخطط الدراسية والإصدارات والدفعات — تُدار جميعها من هذه البوابة وترتبط بدفعات الطلاب المنطبقة.",
        }}
      />
      <PortalTabs portal="regulations" tabs={TABS} />
      <div className="pt-1">
        {active === "overview" && <OverviewPage />}
        {active === "catalog" && <CatalogPage highlightCourse={params.course} />}
        {active === "plans" && <PlansPage />}
        {active === "cohorts" && <CohortsPage />}
        {active === "rules" && <RulesEnginePage />}
      </div>
    </div>
  );
}

/* ================= Overview — managed regulation documents ================= */

function OverviewPage() {
  const { t, lang } = useLang();
  const role = useRole();
  const canManage = canAct(role ?? undefined, "edit", "regulation_docs");
  const [editMode, setEditMode] = useState(false);
  const { items: docs } = useCollection("regulation_docs");
  const { toast } = useToast();

  const published = [...docs]
    .filter((d: any) => d.status === "active")
    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0) || String(b.effectiveDate ?? "").localeCompare(String(a.effectiveDate ?? "")));

  const openPdf = (d: any) => {
    if (d.file) {
      window.open(d.file, "_blank");
    } else {
      toast({
        title: t(L("No official PDF uploaded for this regulation yet", "لا يوجد ملف PDF رسمي مرفوع لهذه اللائحة بعد")),
        description: t(L("Administrators can upload the official document from the management screen.", "يمكن للإداريين رفع الوثيقة الرسمية من شاشة الإدارة.")),
      });
    }
  };

  return (
    <div className="space-y-5">
      {canManage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5 shadow-sm">
          <span className="text-xs font-semibold text-muted-foreground">
            {t(L("Manage regulation documents — add, edit, upload official PDFs, publish or unpublish.", "إدارة وثائق اللوائح — إضافة وتحرير ورفع ملفات PDF رسمية ونشر أو إيقاف."))}
          </span>
          <Button size="sm" variant={editMode ? "default" : "outline"} className="gap-1.5" onClick={() => setEditMode((s) => !s)}>
            <Upload className="size-3.5" />
            {editMode ? t(L("Back to public view", "العودة للعرض العام")) : t(L("Manage regulations", "إدارة اللوائح"))}
          </Button>
        </div>
      )}

      {editMode && canManage ? (
        <SectionCard title={regulationDocsEntity.title} description={L(
          "Every record supports bilingual titles and descriptions, categories, editions, effective and approval dates, official PDF upload and publish status.",
          "كل سجل يدعم العناوين والأوصاف ثنائية اللغة والفئات والإصدارات وتواريخ السريان والاعتماد ورفع PDF رسمي وحالة النشر."
        )}>
          <CrudManager entity={regulationDocsEntity} />
        </SectionCard>
      ) : (
        <>
          <SectionCard
            title={{ en: "Academic Regulation Documents", ar: "وثائق اللوائح الأكاديمية" }}
            description={{ en: "Official editions and executive rules — download the official PDFs.", ar: "الإصدارات الرسمية والقواعد التنفيذية — نزّل ملفات PDF الرسمية." }}
          >
            {published.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title={L("No published regulations yet", "لا توجد لوائح منشورة بعد")}
                sub={L("Documents added or published in the manager appear here immediately.", "تظهر الوثائق المضافة أو المنشورة من شاشة الإدارة هنا فوراً.")}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {published.map((d: any) => (
                  <div key={d.id} className={cn(
                    "flex flex-col rounded-xl border p-4",
                    d.editionId === "2026" ? "border-gold/50 bg-gold/[0.05]" : "border-border bg-background"
                  )}>
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex items-center gap-2 text-[13.5px] font-extrabold">
                        <BookOpen className="size-4 text-primary" />
                        {t(d.title)}
                      </span>
                      {d.editionId === "2026" && <Badge className="bg-gold text-primary hover:bg-gold">{t(L("CURRENT", "الحالي"))}</Badge>}
                    </div>
                    <p className="mt-2 flex-1 text-[12px] leading-relaxed text-muted-foreground">{t(d.description)}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Chip>{t(REG_CATEGORY_LABEL[d.category] ?? L(d.category, d.category))}</Chip>
                      <Chip>{t(EDITION_LABEL[d.editionId] ?? L(d.editionId, d.editionId))}</Chip>
                    </div>
                    <p className="mt-2.5 text-[11px] text-muted-foreground">
                      {t({ en: "Effective", ar: "سريان" })}: {d.effectiveDate ? fmtDate(d.effectiveDate, lang) : "—"}
                      {d.approvedDate ? <> · {t({ en: "Approved", ar: "اعتماد" })}: {fmtDate(d.approvedDate, lang)}</> : null}
                    </p>
                    {d.publishedBy ? <p className="mt-0.5 text-[11px] text-muted-foreground">{t({ en: "By", ar: "جهة" })}: {t(d.publishedBy)}</p> : null}
                    <Button variant="outline" size="sm" className="mt-3 w-full gap-2" onClick={() => openPdf(d)}>
                      <FileDown className="size-4" /> {t(L("Download official PDF", "تنزيل PDF الرسمي"))}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <div className="grid gap-5 lg:grid-cols-2">
            <SectionCard title={{ en: "Grading System", ar: "نظام التقديرات" }} description={{ en: "Letter grades, percentage ranges and grade points (4.0 scale)", ar: "التقديرات ونسب الدرجات والنقاط (مقياس 4.0)" }}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-[11px] font-bold uppercase text-muted-foreground">
                    <th className="px-3 py-2.5 text-start">{t({ en: "Grade", ar: "التقدير" })}</th>
                    <th className="px-3 py-2.5 text-start">{t({ en: "Range", ar: "النطاق" })}</th>
                    <th className="px-3 py-2.5 text-start">{t({ en: "Points", ar: "النقاط" })}</th>
                    <th className="px-3 py-2.5 text-start">{t({ en: "Label", ar: "الوصف" })}</th>
                  </tr>
                </thead>
                <tbody>
                  {gradingScale.map((g, i) => (
                    <tr key={i} className={cn("border-b border-border/60 last:border-0", g.grade === "F" && "text-danger")}>
                      <td className="px-3 py-2.5 font-extrabold">{g.grade}</td>
                      <td className="px-3 py-2.5 tabular-nums text-muted-foreground">{g.range}</td>
                      <td className="px-3 py-2.5 font-bold tabular-nums">{g.points}</td>
                      <td className="px-3 py-2.5">{t(g.label)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </SectionCard>

            <div className="space-y-5">
              <SectionCard title={{ en: "GPA & CGPA Rules", ar: "قواعد المعدلات" }}>
                <ul className="space-y-2.5">
                  {[
                    { en: "Semester GPA = credit-weighted average of course grade points.", ar: "المعدل الفصلي = متوسط مرجح بالساعات لنقاط المقررات." },
                    { en: "CGPA accumulates across all semesters of the degree.", ar: "المعدل التراكمي يتراكم عبر كل فصول الدرجة." },
                    { en: "Dean's List: semester GPA ≥ 3.70 with ≥ 14 credits (2026 edition).", ar: "قائمة الشرف: معدل فصلي ≥ 3.70 مع 14 ساعة على الأقل (لائحة 2026)." },
                    { en: "Best attempt counts when a course is repeated (since 2023).", ar: "تُحسب المحاولة الأفضل عند إعادة المقرر (منذ 2023)." },
                  ].map((r, i) => (
                    <li key={i} className="flex items-start gap-2.5 rounded-lg border border-border bg-background px-3.5 py-2.5 text-[12.5px]">
                      <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" />
                      {t(r)}
                    </li>
                  ))}
                </ul>
              </SectionCard>

              <SectionCard title={{ en: "Graduation & Registration Highlights", ar: "متطلبات التخرج والتسجيل" }}>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {[
                    { en: "144 credit hours (BSc CS)", ar: "144 ساعة معتمدة (بكالوريوس علوم الحاسب)" },
                    { en: "CGPA ≥ 2.00", ar: "معدل تراكمي ≥ 2.00" },
                    { en: "Passing capstone project", ar: "اجتياز مشروع التخرج" },
                    { en: "200 internship hours", ar: "200 ساعة تدريب" },
                  ].map((r, i) => (
                    <li key={i} className="flex items-start gap-2.5 rounded-lg border border-border bg-background px-3.5 py-2.5 text-[12.5px]">
                      <ListChecks className="mt-0.5 size-4 shrink-0 text-secondary" />
                      {t(r)}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  {t(L("Full editable rules live in the Dynamic Rules Engine tab.", "القواعد الكاملة القابلة للتعديل في تبويب محرك القواعد الديناميكي."))}
                </p>
              </SectionCard>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ================= Catalog — live course collection ================= */

type LiveCourse = {
  id: string;
  code: string;
  title: LText;
  description: LText;
  dep: string;
  level: number;
  credits: number;
  hours?: number;
  type?: LText;
  prereqs?: string[];
  offering?: LText;
};

function CatalogPage({ highlightCourse }: { highlightCourse?: string }) {
  const { t } = useLang();
  const role = useRole();
  const canManage = canAct(role ?? undefined, "edit", "courses");
  const [editMode, setEditMode] = useState(false);
  const { items: courses } = useCollection<LiveCourse>("courses");
  const [dep, setDep] = useState("__all__");
  const [level, setLevel] = useState("__all__");
  const [type, setType] = useState("__all__");

  const rows = useMemo(
    () =>
      courses.filter(
        (c) =>
          (dep === "__all__" || c.dep === dep) &&
          (level === "__all__" || c.level === parseInt(level, 10)) &&
          (type === "__all__" || (c.type ? t(c.type).toLowerCase() === type : false))
      ),
    [courses, dep, level, type, t]
  );

  const columns: Column<LiveCourse>[] = [
    {
      key: "code",
      header: common.code,
      sortValue: (c) => c.code,
      render: (c) => (
        <span className={cn("rounded-md px-2 py-1 text-[11.5px] font-extrabold", highlightCourse === c.code ? "bg-gold text-primary" : "bg-primary/10 text-primary")}>
          {c.code}
        </span>
      ),
    },
    {
      key: "title",
      header: common.title,
      sortValue: (c) => c.title.en,
      render: (c) => (
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold">{t(c.title)}</p>
          <p className="max-w-md truncate text-[11px] text-muted-foreground">{t(c.description)}</p>
        </div>
      ),
    },
    {
      key: "dep",
      header: common.department,
      sortValue: (c) => c.dep,
      render: (c) => <span className="text-[12.5px]">{c.dep === "gen" ? t({ en: "University", ar: "جامعة" }) : t(departments.find((d) => d.id === c.dep)?.name ?? { en: c.dep, ar: c.dep })}</span>,
    },
    {
      key: "level",
      header: common.level,
      sortValue: (c) => c.level,
      headerClassName: "text-center",
      className: "text-center",
      render: (c) => <span className="text-[12.5px] font-semibold tabular-nums">{(c.level ?? 1) * 100}</span>,
    },
    {
      key: "credits",
      header: { en: "Cr", ar: "ساعة" },
      sortValue: (c) => c.credits,
      headerClassName: "text-center",
      className: "text-center",
      render: (c) => <span className="text-[12.5px] font-extrabold tabular-nums">{c.credits}</span>,
    },
    { key: "type", header: common.type, render: (c) => <Badge variant="outline" className="text-[11px]">{t(c.type ?? L("Core", "أساسي"))}</Badge> },
    {
      key: "prereq",
      header: { en: "Prerequisites", ar: "المتطلبات السابقة" },
      render: (c) =>
        (c.prereqs ?? []).length ? (
          <div className="flex flex-wrap gap-1">
            {(c.prereqs ?? []).map((p) => (
              <Chip key={p} className="bg-accent text-primary">{p}</Chip>
            ))}
          </div>
        ) : (
          <span className="text-[11.5px] text-muted-foreground">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      {canManage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5 shadow-sm">
          <span className="text-xs font-semibold text-muted-foreground">
            {t(L("Manage the course catalog — codes, credit hours, descriptions, prerequisites and syllabi.", "إدارة دليل المقررات — الرموز والساعات والأوصاف والمتطلبات وملفات التوصيف."))}
          </span>
          <Button size="sm" variant={editMode ? "default" : "outline"} className="gap-1.5" onClick={() => setEditMode((s) => !s)}>
            <Upload className="size-3.5" />
            {editMode ? t(L("Back to public view", "العودة للعرض العام")) : t(L("Manage catalog", "إدارة الدليل"))}
          </Button>
        </div>
      )}

      {editMode && canManage ? (
        <SectionCard title={coursesEntity.title} description={L(
          "Courses saved here appear in the public catalog and are available to study plans immediately.",
          "المقررات المحفوظة هنا تظهر في الدليل العام وتتاح للخطط الدراسية فوراً."
        )}>
          <CrudManager entity={coursesEntity} />
        </SectionCard>
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            searchValue={(c) => `${c.code} ${c.title.en} ${c.title.ar} ${c.description.en}`}
            searchPlaceholder={{ en: "Search by code or title…", ar: "ابحث بالرمز أو العنوان…" }}
            pageSize={8}
            toolbarExtra={
              <div className="flex flex-wrap items-center gap-2">
                <SelectFilter
                  value={dep}
                  onChange={setDep}
                  allLabel={common.allDepartments}
                  options={[...departments.map((d) => ({ value: d.id, label: d.name })), { value: "gen", label: { en: "University requirements", ar: "متطلبات الجامعة" } }]}
                />
                <SelectFilter
                  value={level}
                  onChange={setLevel}
                  allLabel={t({ en: "All levels", ar: "كل المستويات" })}
                  options={[1, 2, 3, 4].map((l) => ({ value: String(l), label: { en: `Level ${l * 100}`, ar: `المستوى ${l * 100}` } }))}
                />
                <SelectFilter
                  value={type}
                  onChange={setType}
                  allLabel={t({ en: "All types", ar: "كل الأنواع" })}
                  options={[
                    { value: "core", label: { en: "Core", ar: "أساسي" } },
                    { value: "elective", label: { en: "Elective", ar: "اختياري" } },
                    { value: "university", label: { en: "University", ar: "جامعة" } },
                  ]}
                />
              </div>
            }
          />
          <p className="text-[11px] text-muted-foreground">
            {t({ en: `Showing ${rows.length} of ${courses.length} catalog courses (live collection).`, ar: `عرض ${rows.length} من ${courses.length} مقرراً (سجلات مباشرة).` })}
          </p>
        </>
      )}
    </div>
  );
}

/* ================= Study Plans — live study_plans collection ================= */

function PlansPage() {
  const { t } = useLang();
  const role = useRole();
  const canManage = canAct(role ?? undefined, "edit", "study_plans");
  const [editMode, setEditMode] = useState(false);
  const { items: plans } = useCollection("study_plans");
  const { items: programs } = useCollection("programs");
  const [programId, setProgramId] = useState("bsc-cs");
  const [editionId, setEditionId] = useState("2026");

  const rows = (plans as any[])
    .filter((r) => r.programId === programId && r.editionId === editionId)
    .sort((a, b) => (a.semester ?? 0) - (b.semester ?? 0) || (a.order ?? 0) - (b.order ?? 0));

  const semesters = Array.from(new Set(rows.map((r) => r.semester))).sort((a, b) => a - b);
  const totalCredits = rows.reduce((a, r) => a + (r.credits ?? 0), 0);
  const coreCredits = rows.filter((r) => r.type === "core").reduce((a, r) => a + (r.credits ?? 0), 0);
  const electiveCredits = rows.filter((r) => r.type === "elective").reduce((a, r) => a + (r.credits ?? 0), 0);
  const uniCredits = rows.filter((r) => r.type === "university").reduce((a, r) => a + (r.credits ?? 0), 0);

  return (
    <div className="space-y-5">
      {canManage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5 shadow-sm">
          <span className="text-xs font-semibold text-muted-foreground">
            {t(L("Manage study plans per program and edition — levels, semesters, courses, credits and course types.", "إدارة الخطط الدراسية لكل برنامج وإصدار — المستويات والفصول والمقررات والساعات والأنواع."))}
          </span>
          <Button size="sm" variant={editMode ? "default" : "outline"} className="gap-1.5" onClick={() => setEditMode((s) => !s)}>
            <Upload className="size-3.5" />
            {editMode ? t(L("Back to public view", "العودة للعرض العام")) : t(L("Manage study plans", "إدارة الخطط"))}
          </Button>
        </div>
      )}

      {editMode && canManage ? (
        <SectionCard title={studyPlanRowsEntity.title} description={L(
          "Every row places a course in a program, edition, level and semester with its credit hours and type.",
          "كل سطر يضع مقرراً في برنامج وإصدار ومستوى وفصل مع ساعاته المعتمدة ونوعه."
        )}>
          <CrudManager entity={studyPlanRowsEntity} />
        </SectionCard>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            {[
              { l: { en: "Total credits", ar: "إجمالي الساعات" }, v: totalCredits },
              { l: { en: "Core", ar: "أساسي" }, v: coreCredits },
              { l: { en: "Electives", ar: "اختياري" }, v: electiveCredits },
              { l: { en: "University", ar: "جامعة" }, v: uniCredits },
            ].map((s, i) => (
              <div key={i} className="rounded-xl border border-border bg-card px-4 py-3.5 text-center shadow-sm">
                <p className="text-2xl font-extrabold tabular-nums text-primary">{s.v}</p>
                <p className="mt-0.5 text-[11.5px] font-semibold text-muted-foreground">{t(s.l)}</p>
              </div>
            ))}
          </div>

          <SectionCard
            title={{ en: "Study Plan", ar: "الخطة الدراسية" }}
            description={{ en: "Filter by academic program and regulation edition — click a year to expand", ar: "صفِّ حسب البرنامج وإصدار اللائحة — اضغط على السنة للعرض" }}
            action={
              <div className="flex flex-wrap gap-2">
                <SelectFilter
                  value={programId}
                  onChange={setProgramId}
                  allLabel={t({ en: "Program", ar: "البرنامج" })}
                  options={programs.map((p: any) => ({ value: p.id, label: p.name }))}
                />
                <SelectFilter
                  value={editionId}
                  onChange={setEditionId}
                  allLabel={t({ en: "Edition", ar: "الإصدار" })}
                  options={Object.keys(EDITION_LABEL).map((e) => ({ value: e, label: EDITION_LABEL[e] }))}
                />
              </div>
            }
          >
            {rows.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title={L("No plan rows for this program and edition yet", "لا توجد أسطر خطة لهذا البرنامج والإصدار بعد")}
                sub={L("Add courses to the plan from the management screen.", "أضف المقررات إلى الخطة من شاشة الإدارة.")}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {semesters.map((sem) => {
                  const semRows = rows.filter((r) => r.semester === sem);
                  const semCredits = semRows.reduce((a, r) => a + (r.credits ?? 0), 0);
                  return (
                    <div key={sem} className="rounded-xl border border-border bg-background">
                      <div className="flex items-center justify-between border-b border-border px-4 py-3">
                        <p className="text-[13px] font-extrabold">{t({ en: `Semester ${sem}`, ar: `الفصل ${sem}` })}</p>
                        <Chip>{semCredits} {t({ en: "cr", ar: "ساعة" })}</Chip>
                      </div>
                      <ul className="divide-y divide-border/60">
                        {semRows.map((r) => (
                          <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                            <div className="min-w-0">
                              <p className="truncate text-[12.5px] font-semibold">{t(r.courseTitle)}</p>
                              <p className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted-foreground">
                                <span>{r.courseCode}</span>
                                <span>· {t({ en: `Level ${r.level ?? 1}`, ar: `المستوى ${r.level ?? 1}` })}</span>
                                {r.type ? <Badge variant="outline" className="text-[9px]">{t(REG_CATEGORY_LABEL[r.type] ?? L(r.type, r.type))}</Badge> : null}
                              </p>
                            </div>
                            <Badge variant="outline" className="shrink-0 tabular-nums">{r.credits ?? 0}</Badge>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
          <DemoNote text={{ en: "Other programs follow the same structure — add their rows in the management screen.", ar: "تتبع بقية البرامج نفس البنية — أضف أسطرها من شاشة الإدارة." }} />
        </>
      )}
    </div>
  );
}

/* ================= Versions & Cohorts ================= */

function CohortsPage() {
  const { t, lang } = useLang();
  const role = useRole();
  const canManage = canAct(role ?? undefined, "edit", "cohorts");
  const [editMode, setEditMode] = useState(false);
  const { items: cohorts } = useCollection("cohorts");
  const { items: assignments, update } = useCollection("cohort_students");

  return (
    <div className="space-y-5">
      {canManage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2.5 shadow-sm">
          <span className="text-xs font-semibold text-muted-foreground">
            {t(L("Manage regulation versions and student cohorts — effective dates and cohort linkage.", "إدارة إصدارات اللوائح ودفعات الطلاب — تواريخ السريان وربط الدفعات."))}
          </span>
          <Button size="sm" variant={editMode ? "default" : "outline"} className="gap-1.5" onClick={() => setEditMode((s) => !s)}>
            <GraduationCap className="size-3.5" />
            {editMode ? t(L("Back to public view", "العودة للعرض العام")) : t(L("Manage cohorts", "إدارة الدفعات"))}
          </Button>
        </div>
      )}

      {editMode && canManage ? (
        <SectionCard title={cohortsEntity.title} description={L(
          "Each cohort points to the regulation edition that governs its students, with effective dates and status.",
          "كل دفعة تشير إلى إصدار اللائحة الحاكم لطلابها مع تواريخ السريان والحالة."
        )}>
          <CrudManager entity={cohortsEntity} />
        </SectionCard>
      ) : cohorts.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title={L("No cohorts defined yet", "لا توجد دفعات معرفة بعد")}
          sub={L("Cohorts added in the manager appear here immediately.", "تظهر الدفعات المضافة من شاشة الإدارة هنا فوراً.")}
        />
      ) : (
        <>
          <SectionCard
            title={{ en: "Regulation Versions & Student Cohorts", ar: "إصدارات اللوائح ودفعات الطلاب" }}
            description={{ en: "Each cohort is bound to the regulation edition in effect on its admission date — no retroactive changes.", ar: "كل دفعة مرتبطة بإصدار اللائحة الساري عند التحاقها — دون أثر رجعي." }}
          >
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {cohorts.map((c: any) => (
                <div key={c.id} className={cn(
                  "flex flex-col rounded-xl border p-4",
                  c.status === "active" ? "border-border bg-background" : "border-dashed border-border bg-muted/30"
                )}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-[13.5px] font-extrabold">
                      <CalendarRange className="size-4 text-primary" />
                      {t(c.label)}
                    </span>
                    <StatusBadge status={c.status ?? "active"} />
                  </div>
                  <p className="mt-2 text-[12px] font-semibold text-primary">
                    {t(EDITION_LABEL[c.editionId] ?? L(c.editionId, c.editionId))}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {c.effectiveFrom ? fmtDate(c.effectiveFrom, lang) : "—"} → {c.effectiveTo ? fmtDate(c.effectiveTo, lang) : "—"}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-[11.5px]">
                    <span className="text-muted-foreground">{t({ en: "Academic year", ar: "العام الجامعي" })}</span>
                    <b>{c.academicYear ?? "—"}</b>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11.5px]">
                    <span className="text-muted-foreground">{t({ en: "Students", ar: "الطلاب" })}</span>
                    <b className="tabular-nums">{c.studentCount ?? 0}</b>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Student–cohort assignment demo */}
          <SectionCard
            title={{ en: "Student Cohort Assignment", ar: "إسناد الدفعات للطلاب" }}
            description={{ en: "Linking a student to a cohort determines the regulation edition that governs them (demonstration).", ar: "ربط الطالب بدفعة يحدد إصدار اللائحة الحاكم له (عرض توضيحي)." }}
          >
            <ul className="space-y-2.5">
              {assignments.map((a: any) => {
                const cohort = cohorts.find((c: any) => c.id === a.cohortId);
                return (
                  <li key={`${a.studentId}-${a.cohortId}`} className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-background px-4 py-3">
                    <Users className="size-4 text-secondary" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold" dir="ltr">{a.studentId}@iu.edu.eg</p>
                      <p className="text-[11px] text-muted-foreground">
                        {t({ en: "Cohort", ar: "الدفعة" })}: <b>{cohort ? t(cohort.label) : a.cohortId}</b>
                        {cohort ? <> · {t(EDITION_LABEL[cohort.editionId] ?? L("", ""))}</> : null}
                      </p>
                    </div>
                    {canManage ? (
                      <SelectFilter
                        value={a.cohortId}
                        onChange={(v) => update("cohort_students", `${a.studentId}`, { cohortId: v }, L(`Assigned student ${a.studentId} to a cohort`, `إسناد الطالب ${a.studentId} إلى دفعة`))}
                        options={cohorts.map((c: any) => ({ value: c.id, label: c.label }))}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-[11px] text-muted-foreground">
              {t(L("In production, assignment is automatic at admission; this screen demonstrates the cohort → edition linkage.", "في النظام المتكامل يتم الإسناد تلقائياً عند القبول؛ تعرض هذه الشاشة العلاقة بين الدفعة والإصدار."))}
            </p>
          </SectionCard>
        </>
      )}
    </div>
  );
}

/* ================= Rules engine (cohorts from the live collection) ================= */

function RulesEnginePage() {
  const { t, lang } = useLang();
  const [cohortId, setCohortId] = useState<string | null>(null);
  const [category, setCategory] = useState<RuleCategory | "__all__">("__all__");
  const { items: cohorts } = useCollection("cohorts");

  const ordered = [...(cohorts as any[])].sort((a: any, b: any) => String(b.academicYear ?? "").localeCompare(String(a.academicYear ?? "")));
  const cohort = ordered.find((c: any) => c.id === cohortId) ?? ordered[0];
  const edition = (cohort?.editionId ?? "2026") as "2020" | "2023" | "2026";

  const visible = rules.filter((r) => category === "__all__" || r.category === category);
  const changedCount = visible.filter((r) => r.changed).length;

  if (!cohort) {
    return (
      <EmptyState
        icon={Layers}
        title={L("No cohorts defined yet", "لا توجد دفعات معرفة بعد")}
        sub={L("Create cohorts in the Versions & Cohorts tab to resolve their applicable rules.", "أنشئ الدفعات في تبويب الإصدارات والدفعات لتحديد قواعدها المنطبقة.")}
      />
    );
  }

  return (
    <div className="space-y-5">
      <SectionCard
        title={{ en: "Dynamic Rules Engine", ar: "محرك القواعد الديناميكي" }}
        description={{
          en: "Select a student cohort — the engine resolves the applicable regulation edition and displays the exact rules that apply, highlighting differences across editions.",
          ar: "اختر دفعة الطلاب — يحدد المحرك إصدار اللائحة المنطبق ويعرض القواعد الدقيقة مع إبراز الاختلافات بين الإصدارات.",
        }}
      >
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-muted-foreground">
              <CalendarRange className="size-3.5" /> {t({ en: "Student cohort", ar: "دفعة الطلاب" })}
            </p>
            <SelectFilter
              value={cohort.id}
              onChange={setCohortId}
              options={ordered.map((c: any) => ({ value: c.id, label: c.label }))}
            />
            <div className="mt-4 rounded-xl border border-gold/40 bg-gold/[0.07] p-4">
              <p className="text-[11px] font-bold uppercase text-muted-foreground">{t({ en: "Applicable edition", ar: "الإصدار المنطبق" })}</p>
              <p className="mt-1 flex items-center gap-2 text-[15px] font-extrabold text-primary">
                <BookOpen className="size-4.5" />
                {t(EDITION_LABEL[edition] ?? L(edition, edition))}
              </p>
              <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                {t({ en: `Effective ${cohort.effectiveFrom ?? "—"} to ${cohort.effectiveTo ?? "—"}`, ar: `سارٍ من ${cohort.effectiveFrom ?? "—"} إلى ${cohort.effectiveTo ?? "—"}` })}
              </p>
              <div className="mt-3 border-t border-gold/30 pt-3">
                <InfoItem label={{ en: "Cohort size", ar: "حجم الدفعة" }} value={`${cohort.studentCount ?? 0} ${t({ en: "students", ar: "طالباً" })}`} />
              </div>
            </div>
            <div className="mt-3 rounded-xl border border-border bg-background p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-muted-foreground">
                <Layers className="size-3.5" /> {t({ en: "Engine insight", ar: "قراءة المحرك" })}
              </p>
              <p className="mt-2 text-[12px] leading-relaxed">
                {t({
                  en: `${changedCount} of ${visible.length} shown rules differ between editions. Older cohorts keep their original thresholds — no retroactive changes.`,
                  ar: `${changedCount} من ${visible.length} قاعدة معروضة تختلف بين الإصدارات. تحتفظ الدفعات الأقدم بحدودها الأصلية دون أثر رجعي.`,
                })}
              </p>
            </div>
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-muted-foreground">
                <Layers className="size-3.5" /> {t({ en: "Applicable rules", ar: "القواعد المنطبقة" })}
              </p>
              <SelectFilter
                value={category}
                onChange={(v) => setCategory(v as RuleCategory | "__all__")}
                allLabel={t({ en: "All categories", ar: "كل الفئات" })}
                options={(Object.keys(ruleCategoryLabels) as RuleCategory[]).map((c) => ({ value: c, label: ruleCategoryLabels[c] }))}
              />
            </div>
            <div className="space-y-3">
              {visible.map((r) => {
                const text = ruleTextForEdition(r, edition);
                const older = ruleTextForEdition(r, "2020");
                const differs = r.changed && t(text) !== t(older);
                return (
                  <div key={r.id} className={cn("rounded-xl border p-4", differs ? "border-gold/50 bg-gold/[0.05]" : "border-border bg-background")}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[13.5px] font-extrabold">{t(r.title)}</p>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10.5px]">{t(ruleCategoryLabels[r.category])}</Badge>
                        {differs ? (
                          <Badge className="bg-gold text-primary hover:bg-gold">{t({ en: "Differs from 2020 edition", ar: "يختلف عن لائحة 2020" })}</Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[10.5px]">{t({ en: "Unchanged", ar: "دون تغيير" })}</Badge>
                        )}
                      </div>
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed">{t(text)}</p>
                    {differs && (
                      <div className="mt-3 rounded-lg border border-border bg-card px-3.5 py-2.5">
                        <p className="text-[10.5px] font-bold uppercase text-muted-foreground">{t({ en: "2020 edition (for comparison)", ar: "لائحة 2020 (للمقارنة)" })}</p>
                        <p className="mt-1 text-[12px] text-muted-foreground line-through decoration-danger/40">{t(older)}</p>
                      </div>
                    )}
                    <p className="mt-2 text-[10.5px] text-muted-foreground">
                      {t({ en: `Source: regulations ${edition} edition · governing ${t(cohort.label)}`, ar: `المصدر: لائحة ${edition} · تحكم ${t(cohort.label)}` })}
                      {cohort.effectiveFrom ? ` · ${fmtDate(cohort.effectiveFrom, lang)}` : ""}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </SectionCard>
      <DemoNote text={{ en: "The rules engine demonstrates edition resolution — in production it powers registration checks, warnings and graduation audits automatically.", ar: "يعرض المحرك آلية تحديد الإصدار — في النظام المتكامل يشغّل فحوص التسجيل والإنذارات ومراجعات التخرج تلقائياً." }} />
    </div>
  );
}
