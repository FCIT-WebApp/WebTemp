"use client";

import React, { useState } from "react";
import { FlaskConical, Users, BookOpen, Award, Lightbulb, TrendingUp, ArrowRight, Settings2, Eye } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";
import type { PortalProps } from "@/components/platform/portal-content";
import { useUI } from "@/lib/store";
import { useLang, L, common, fmtDate, fmtM, type LText } from "@/lib/i18n";
import { PortalTabs } from "@/components/platform/portal-tabs";
import { PageHeader } from "@/components/platform/page-header";
import { ChartCard, tooltipStyle, axisProps } from "@/components/platform/chart-card";
import { SectionCard, StatusBadge, MiniProgress, Chip, InfoItem, DemoNote, SelectFilter } from "@/components/platform/ui-bits";
import { DataTable, type Column } from "@/components/platform/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useCollection } from "@/lib/collections";
import { canAct, useRole } from "@/lib/rbac";
import { CrudManager } from "@/components/platform/crud-manager";
import { researchProjectsEntity, publicationsEntity } from "@/components/platform/entity-schemas";
import {
  researchTeamsSummary, patents, fundingSources, researchKpis, innovationActivities,
  type ResearchProject, type PublicationItem,
} from "@/lib/data/research";

const TABS = [
  { value: "projects", label: { en: "Research Projects", ar: "المشاريع البحثية" } },
  { value: "publications", label: { en: "Publications & Patents", ar: "الأبحاث وبراءات الاختراع" } },
  { value: "innovation", label: { en: "Innovation & Funding", ar: "الابتكار والتمويل" } },
];

/* Live portfolio figures derived from the research_projects collection. */
function useResearchFunding() {
  const { items } = useCollection<ResearchProject>("research_projects");
  const activeProjects = items.filter((p) => (p as any).stage !== "completed");
  const activeFunding = activeProjects.reduce((sum, p) => sum + (Number(p.budget) || 0), 0);
  return { projects: items, activeProjects, activeFunding };
}

export function ResearchPortal({ page }: PortalProps) {
  const active = TABS.some((x) => x.value === page) ? page : "projects";
  const { activeFunding } = useResearchFunding();
  const fundingM = (activeFunding / 1_000_000).toFixed(1);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={{ en: `EGP ${fundingM}M active funding`, ar: `تمويل نشط ${fundingM} مليون ج.م` }}
        title={{ en: "Research & Innovation Portal", ar: "بوابة البحث والابتكار" }}
        description={{
          en: "Research projects and teams, indexed publications, patents, funding portfolio and the innovation ecosystem.",
          ar: "المشاريع والفرق البحثية والأبحاث المفهرسة وبراءات الاختراع ومحفظة التمويل ومنظومة الابتكار.",
        }}
      />
      <PortalTabs portal="research" tabs={TABS} />
      <div className="pt-1">
        {active === "projects" && <ProjectsPage />}
        {active === "publications" && <PublicationsPage />}
        {active === "innovation" && <InnovationPage />}
      </div>
    </div>
  );
}

/* ---------- Manage / view toggle (RBAC-gated) ---------- */

function ManageModeBar({
  enabled,
  active,
  onToggle,
  manageLabel,
  viewLabel,
}: {
  enabled: boolean;
  active: boolean;
  onToggle: (v: boolean) => void;
  manageLabel: LText;
  viewLabel: LText;
}) {
  const { t } = useLang();
  if (!enabled) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm">
      <p className="flex items-center gap-2 text-[12.5px] font-semibold text-muted-foreground">
        <Settings2 className="size-4 shrink-0 text-primary" />
        {active
          ? t(L(
              "Management mode — create, edit and archive records. Switch back to see the updated overview.",
              "وضع الإدارة — أضف وعدّل وأرشف السجلات. عُد إلى النظرة العامة لرؤية التحديثات."
            ))
          : t(L(
              "You hold management permission for this content — switch to management mode to add or edit records.",
              "تملك صلاحية إدارة هذا المحتوى — انتقل إلى وضع الإدارة لإضافة السجلات أو تعديلها."
            ))}
      </p>
      <Button variant={active ? "default" : "outline"} size="sm" className="gap-2" onClick={() => onToggle(!active)}>
        {active ? <Eye className="size-4" /> : <Settings2 className="size-4" />}
        {active ? t(viewLabel) : t(manageLabel)}
      </Button>
    </div>
  );
}

/* ================= Projects ================= */

function ProjectsPage() {
  const { t, lang } = useLang();
  const role = useRole();
  const canManage = canAct(role ?? undefined, "edit", "research_projects");
  const [editMode, setEditMode] = useState(false);
  const { items } = useCollection<ResearchProject>("research_projects");
  const { items: publications } = useCollection<PublicationItem>("publications");
  const [status, setStatus] = useState("__all__");
  // Project lifecycle is `stage` (ongoing / completed); `status` is the publishing workflow.
  const rows = items.filter((p) => status === "__all__" || ((p as any).stage ?? "ongoing") === status);

  const activeProjects = items.filter((p) => ((p as any).stage ?? "ongoing") === "ongoing").length;
  const papers2026 = publications.filter((p) => Number(p.year) === 2026).length;

  const columns: Column<ResearchProject>[] = [
    {
      key: "title",
      header: { en: "Project", ar: "المشروع" },
      sortValue: (p) => p.title.en,
      render: (p) => (
        <div className="min-w-0">
          <p className="max-w-[240px] truncate text-[13px] font-bold">{t(p.title)}</p>
          <p className="text-[11px] text-muted-foreground">{t(p.theme)} · {t(p.pi)}</p>
        </div>
      ),
    },
    { key: "funder", header: { en: "Funder", ar: "الجهة الممولة" }, render: (p) => <span className="text-[12px]">{t(p.funder)}</span> },
    {
      key: "budget",
      header: { en: "Budget", ar: "الموازنة" },
      sortValue: (p) => p.budget ?? 0,
      render: (p) => <span className="text-[12.5px] font-bold tabular-nums">{fmtM(p.budget ?? 0, lang)}</span>,
    },
    { key: "team", header: { en: "Team", ar: "الفريق" }, headerClassName: "text-center", className: "text-center", sortValue: (p) => p.team ?? 0, render: (p) => <Badge variant="outline" className="tabular-nums">{p.team ?? 0}</Badge> },
    {
      key: "period",
      header: { en: "Period", ar: "المدة" },
      render: (p) => (
        <span className="text-[11.5px] tabular-nums text-muted-foreground">
          {p.start ? `${p.start.slice(0, 7)} → ${(p.end ?? "").slice(0, 7)}` : "—"}
        </span>
      ),
    },
    {
      key: "progress",
      header: { en: "Progress", ar: "التقدم" },
      sortValue: (p) => p.progress ?? 0,
      render: (p) => (
        <div className="flex w-24 items-center gap-2">
          <MiniProgress value={p.progress ?? 0} color={(p as any).stage === "completed" ? "#26966D" : "#17365D"} />
          <span className="text-[11.5px] font-extrabold tabular-nums">{p.progress ?? 0}%</span>
        </div>
      ),
    },
    { key: "stage", header: { en: "Stage", ar: "المرحلة" }, render: (p) => <StatusBadge status={(p as any).stage === "completed" ? "completed" : "in_progress"} /> },
    { key: "status", header: { en: "Website", ar: "الموقع" }, render: (p) => <StatusBadge status={p.status} /> },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { l: L("Active projects", "مشاريع نشطة"), v: activeProjects, c: "text-primary" },
          { l: L("Papers 2026", "أبحاث 2026"), v: papers2026, c: "text-secondary" },
          { l: L("Citations 2026", "استشهادات 2026"), v: researchKpis.citations2026, c: "text-success" },
          { l: L("Patents", "براءات اختراع"), v: researchKpis.patents, c: "text-gold" },
        ].map((s, i) => (
          <div key={i} className="rounded-xl border border-border bg-card px-4 py-3.5 shadow-sm">
            <p className={cn("text-2xl font-extrabold tabular-nums", s.c)}>{s.v}</p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-muted-foreground">{t(s.l)}</p>
          </div>
        ))}
      </div>

      <ManageModeBar
        enabled={canManage}
        active={editMode}
        onToggle={setEditMode}
        manageLabel={L("Manage projects", "إدارة المشاريع")}
        viewLabel={L("Back to overview", "العودة إلى النظرة العامة")}
      />

      {editMode && canManage ? (
        <CrudManager entity={researchProjectsEntity} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            searchValue={(p) => `${p.title.en} ${p.title.ar} ${p.pi.en} ${p.funder.en}`}
            searchPlaceholder={{ en: "Search projects, PIs, funders…", ar: "ابحث بالمشروع أو الباحث أو الممول…" }}
            pageSize={7}
            toolbarExtra={
              <SelectFilter
                value={status}
                onChange={setStatus}
                allLabel={common.allStatuses}
                options={[
                  { value: "ongoing", label: { en: "Ongoing", ar: "جارٍ" } },
                  { value: "completed", label: { en: "Completed", ar: "مكتمل" } },
                ]}
              />
            }
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { l: { en: "Faculty researchers", ar: "باحثو الكلية" }, v: researchTeamsSummary.totalResearchers, icon: Users },
              { l: { en: "Research teams", ar: "فرق بحثية" }, v: researchTeamsSummary.activeTeams, icon: FlaskConical },
              { l: { en: "Postgraduate researchers", ar: "باحثو الدراسات العليا" }, v: researchTeamsSummary.postgradResearchers, icon: BookOpen },
              { l: { en: "Industry co-authored", ar: "مشاركة صناعية في التأليف" }, v: `${researchTeamsSummary.coAuthoredIndustryPct}%`, icon: TrendingUp },
            ].map((s, i) => (
              <div key={i} className="flex items-center gap-3.5 rounded-xl border border-border bg-card p-4 shadow-sm">
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <s.icon className="size-5" />
                </span>
                <div>
                  <p className="text-xl font-extrabold tabular-nums">{s.v}</p>
                  <p className="text-[11.5px] font-semibold text-muted-foreground">{t(s.l)}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ================= Publications & patents ================= */

function PublicationsPage() {
  const { t } = useLang();
  const role = useRole();
  const canManage = canAct(role ?? undefined, "edit", "publications");
  const [editMode, setEditMode] = useState(false);
  const { items } = useCollection<PublicationItem>("publications");

  const columns: Column<PublicationItem>[] = [
    {
      key: "title",
      header: { en: "Publication", ar: "البحث" },
      sortValue: (p) => p.title.en,
      render: (p) => (
        <div className="min-w-0">
          <p className="max-w-[280px] truncate text-[13px] font-bold">{t(p.title)}</p>
          <p className="text-[11px] text-muted-foreground">{t(p.authors)}</p>
        </div>
      ),
    },
    { key: "venue", header: { en: "Venue", ar: "الجهة" }, render: (p) => <span className="text-[12px]">{t(p.venue)}</span> },
    { key: "year", header: { en: "Year", ar: "السنة" }, sortValue: (p) => p.year, headerClassName: "text-center", className: "text-center", render: (p) => <span className="text-[12.5px] font-bold tabular-nums">{p.year}</span> },
    { key: "type", header: common.type, render: (p) => <Badge variant="outline" className="text-[10.5px]">{t(p.type)}</Badge> },
    {
      key: "quartile",
      header: { en: "Class", ar: "التصنيف" },
      render: (p) => (
        <Badge className={cn(p.quartile?.en === "Q1" ? "bg-success/10 text-success border border-success/30 hover:bg-success/10" : p.quartile?.en === "Local" ? "bg-muted text-muted-foreground border border-border hover:bg-muted" : "bg-primary/10 text-primary border border-primary/30 hover:bg-primary/10")}>
          {t(p.quartile)}
        </Badge>
      ),
    },
    { key: "doi", header: "DOI", render: (p) => <span className="text-[11px] text-muted-foreground">{p.doi}</span> },
  ];

  return (
    <div className="space-y-4">
      <ManageModeBar
        enabled={canManage}
        active={editMode}
        onToggle={setEditMode}
        manageLabel={L("Manage publications", "إدارة الأبحاث")}
        viewLabel={L("Back to overview", "العودة إلى النظرة العامة")}
      />

      {editMode && canManage ? (
        <CrudManager entity={publicationsEntity} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={items}
            searchValue={(p) => `${p.title.en} ${p.title.ar} ${p.authors.en} ${p.venue.en}`}
            searchPlaceholder={{ en: "Search publications…", ar: "ابحث في الأبحاث…" }}
            pageSize={8}
          />

          <SectionCard title={{ en: "Patents & Intellectual Property", ar: "براءات الاختراع والملكية الفكرية" }}>
            <div className="grid gap-4 md:grid-cols-3">
              {patents.map((p) => (
                <div key={p.id} className="rounded-xl border border-border bg-background p-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-primary">
                      <Award className="size-5" />
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="mt-3 text-[13px] font-bold leading-snug">{t(p.title)}</p>
                  <p className="mt-1.5 text-[11.5px] text-muted-foreground">{t(p.inventors)}</p>
                  <div className="mt-3 border-t border-border pt-2.5 text-[11px] text-muted-foreground">
                    <p>{t({ en: "Filed", ar: "تاريخ الإيداع" })}: {p.filed} · {p.number}</p>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </>
      )}
    </div>
  );
}

/* ================= Innovation & funding ================= */

function InnovationPage() {
  const { t, lang } = useLang();
  const navigate = useUI((s) => s.navigate);
  const { activeProjects, activeFunding } = useResearchFunding();
  const fundingData = fundingSources.map((f) => ({ name: t(f.source), amount: f.amount / 1e6, projects: f.projects }));
  const colors = ["#17365D", "#246B8E", "#D5AD61", "#26966D"];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <ChartCard title={{ en: "Research Funding by Source", ar: "التمويل البحثي حسب المصدر" }} description={{ en: "EGP millions — active portfolio", ar: "مليون ج.م — المحفظة النشطة" }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={fundingData} layout="vertical" margin={{ top: 4, right: 42, bottom: 4, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#EDF1F6" />
              <XAxis type="number" {...axisProps} />
              <YAxis type="category" dataKey="name" {...axisProps} tick={{ fontSize: 10, fill: "#5B6B80" }} width={110} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#F0F4F9" }} formatter={(v: number) => [`${v.toFixed(1)}M EGP`, t({ en: "Funding", ar: "التمويل" })]} />
              <Bar dataKey="amount" radius={[0, 6, 6, 0]} maxBarSize={26}>
                {fundingData.map((_, i) => (
                  <Cell key={i} fill={colors[i % colors.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <SectionCard title={{ en: "Funding KPIs", ar: "مؤشرات التمويل" }}>
          <div className="space-y-4">
            <InfoItem label={{ en: "Total active funding", ar: "إجمالي التمويل النشط" }} value={<span className="text-xl font-extrabold text-primary">{fmtM(activeFunding, lang)}</span>} />
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-muted/50 px-3 py-2.5 text-center">
                <p className="text-xl font-extrabold tabular-nums text-primary">{researchKpis.successRate}%</p>
                <p className="text-[10.5px] font-semibold text-muted-foreground">{t({ en: "Proposal success rate", ar: "نسبة نجاح المقترحات" })}</p>
              </div>
              <div className="rounded-lg bg-muted/50 px-3 py-2.5 text-center">
                <p className="text-xl font-extrabold tabular-nums text-primary">{activeProjects.length}</p>
                <p className="text-[10.5px] font-semibold text-muted-foreground">{t({ en: "Funded projects", ar: "مشاريع ممولة" })}</p>
              </div>
            </div>
            <div className="rounded-xl border border-gold/40 bg-gold/[0.07] p-3.5">
              <p className="flex items-center gap-2 text-[12px] font-bold text-primary">
                <Lightbulb className="size-4" />
                {t({ en: "2030 target: EGP 50M cumulative external funding", ar: "مستهدف 2030: 50 مليون ج.م تمويلاً خارجياً تراكمياً" })}
              </p>
              <MiniProgress value={(16.2 / 50) * 100} color="#D5AD61" className="mt-2.5" />
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title={{ en: "Innovation & Entrepreneurship Activities", ar: "أنشطة الابتكار وريادة الأعمال" }}
        description={{ en: "Hackathons, incubation and community programs", ar: "هاكاثونات وحاضنات وبرامج مجتمعية" }}
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {innovationActivities.map((a) => (
            <div key={a.id} className="flex flex-col rounded-xl border border-border bg-background p-4">
              <div className="flex items-center justify-between">
                <Chip>{fmtDate(a.date, lang)}</Chip>
                <StatusBadge status={a.status} />
              </div>
              <p className="mt-2.5 flex-1 text-[13px] font-bold leading-snug">{t(a.title)}</p>
              <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-[11px] text-muted-foreground">
                <span>{a.participants} {t({ en: "participants", ar: "مشاركاً" })}</span>
                <span className="font-semibold text-primary">{t(a.outcome)}</span>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <div className="flex items-center justify-between rounded-xl border border-border bg-card px-5 py-4 shadow-sm">
        <p className="text-[12.5px] text-muted-foreground">{t({ en: "Publishing in the faculty journal?", ar: "تنشر في مجلة الكلية؟" })}</p>
        <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate("journal", "submit")}>
          {t({ en: "Submit to IUJCIT", ar: "قدّم إلى المجلة" })} <ArrowRight className="size-4 rtl:rotate-180" />
        </Button>
      </div>
      <DemoNote
        text={L(
          "Funding KPIs are computed live from the research projects registry; the funding-by-source chart and the innovation activities are illustrative samples in this prototype.",
          "تُحسب مؤشرات التمويل مباشرة من سجل المشاريع البحثية؛ أما رسم التمويل حسب المصدر وأنشطة الابتكار فهما عينتان توضيحيتان في هذا النموذج."
        )}
      />
    </div>
  );
}
