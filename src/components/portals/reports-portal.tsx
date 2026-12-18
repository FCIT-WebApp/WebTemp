"use client";

import React from "react";
import { FileDown, Printer, TrendingUp, Award, Users, FlaskConical, ShieldCheck, Target } from "lucide-react";
import {
  ResponsiveContainer, ComposedChart, Bar, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LabelList,
} from "recharts";
import type { PortalProps } from "@/components/platform/portal-content";
import { useUI } from "@/lib/store";
import { useLang, common } from "@/lib/i18n";
import { PortalTabs } from "@/components/platform/portal-tabs";
import { PageHeader } from "@/components/platform/page-header";
import { ChartCard, tooltipStyle, axisProps } from "@/components/platform/chart-card";
import { SectionCard, StatusBadge, MiniProgress, DemoNote, ProgressRing } from "@/components/platform/ui-bits";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { publicationsTrend, enrollmentTrend, departments, kpis } from "@/lib/data/core";
import { strategicGoals, complianceTrend } from "@/lib/data/quality";
import { researchKpis } from "@/lib/data/research";
import { cn } from "@/lib/utils";

const TABS = [
  { value: "overview", label: { en: "Faculty Performance", ar: "أداء الكلية" } },
  { value: "departments", label: { en: "Department Comparison", ar: "مقارنة الأقسام" } },
];

export function ReportsPortal({ page }: PortalProps) {
  const { t } = useLang();
  const active = TABS.some((x) => x.value === page) ? page : "overview";
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={{ en: "Q4 2026 reporting cycle", ar: "دورة تقارير الربع الرابع 2026" }}
        title={{ en: "Executive Reports", ar: "التقارير التنفيذية" }}
        description={{
          en: "Consolidated dashboards and exportable reports for university leadership — faculty performance, department comparison, strategic plan and quality.",
          ar: "لوحات وتقارير قابلة للتصدير لقيادة الجامعة — أداء الكلية ومقارنة الأقسام والخطة الاستراتيجية والجودة.",
        }}
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-2">
              <Printer className="size-4" /> {t(common.print)}
            </Button>
            <Button size="sm" className="gap-2 bg-gold text-primary hover:bg-gold/90">
              <FileDown className="size-4" /> {t(common.export)}
            </Button>
          </>
        }
      />
      <PortalTabs portal="reports" tabs={TABS} />
      <div className="pt-1">
        {active === "overview" && <OverviewPage />}
        {active === "departments" && <DepartmentsPage />}
      </div>
    </div>
  );
}

/* ================= Overview ================= */

function OverviewPage() {
  const { t } = useLang();
  const { toast } = useToast();

  const reportCards = [
    {
      id: "rpt-1",
      title: { en: "Faculty Performance Report — Q4 2026", ar: "تقرير أداء الكلية — الربع الرابع 2026" },
      desc: { en: "KPIs, academic statistics and semester highlights", ar: "المؤشرات والإحصاءات الأكاديمية وأبرز أحداث الفصل" },
      pages: 24,
      icon: TrendingUp,
      cls: "bg-primary/10 text-primary",
    },
    {
      id: "rpt-2",
      title: { en: "Strategic Plan Progress Report", ar: "تقرير تقدم الخطة الاستراتيجية" },
      desc: { en: "Goal-by-goal progress, KPI gaps and initiative status", ar: "تقدم كل هدف وفجوات المؤشرات وحالة المبادرات" },
      pages: 18,
      icon: Target,
      cls: "bg-secondary/10 text-secondary",
    },
    {
      id: "rpt-3",
      title: { en: "Quality & Accreditation Report", ar: "تقرير الجودة والاعتماد" },
      desc: { en: "Standards completion, evidence readiness, audit findings", ar: "إنجاز المعايير وجاهزية الأدلة ونتائج التدقيق" },
      pages: 31,
      icon: ShieldCheck,
      cls: "bg-success/10 text-success",
    },
    {
      id: "rpt-4",
      title: { en: "Research Analytics Report", ar: "تقرير تحليلات البحث" },
      desc: { en: "Publications, citations, funding and collaboration", ar: "الأبحاث والاستشهادات والتمويل والتعاون" },
      pages: 15,
      icon: FlaskConical,
      cls: "bg-gold/15 text-primary",
    },
    {
      id: "rpt-5",
      title: { en: "Academic Statistics Digest 2026/2027", ar: "ملخص الإحصاءات الأكاديمية 2026/2027" },
      desc: { en: "Enrollment, progression, graduation and employment", ar: "القيد والتقدم والتخرج والتوظيف" },
      pages: 12,
      icon: Users,
      cls: "bg-primary/10 text-primary",
    },
    {
      id: "rpt-6",
      title: { en: "Department Comparison Benchmark", ar: "معيار مقارنة الأقسام" },
      desc: { en: "Cross-department metrics and peer benchmarks", ar: "مقاييس الأقسام ومقارنات الأقران" },
      pages: 9,
      icon: Award,
      cls: "bg-secondary/10 text-secondary",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { l: { en: "Overall performance index", ar: "مؤشر الأداء العام" }, v: "B+", sub: { en: "A in research momentum", ar: "A في الزخم البحثي" }, ring: 82 },
          { l: { en: "Strategic completion", ar: "إنجاز الخطة" }, v: `${kpis.strategicCompletion}%`, sub: { en: "2025–2030", ar: "2025–2030" }, ring: kpis.strategicCompletion },
          { l: { en: "Quality compliance", ar: "التزام الجودة" }, v: `${kpis.qualityCompliance}%`, sub: { en: "visit-ready ≥ 80%", ar: "جاهزية الزيارة ≥ 80%" }, ring: kpis.qualityCompliance },
          { l: { en: "Graduate employment", ar: "توظيف الخريجين" }, v: "79%", sub: { en: "target 90% by 2030", ar: "المستهدف 90% بحلول 2030" }, ring: 79 },
        ].map((s, i) => (
          <div key={i} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-5 shadow-sm">
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">{t(s.l)}</p>
              <p className="mt-2 text-[26px] font-extrabold leading-none text-primary tabular-nums">{s.v}</p>
              <p className="mt-2 text-[11px] text-muted-foreground">{t(s.sub)}</p>
            </div>
            <ProgressRing value={s.ring} size={76} stroke={8} color={i === 0 ? "#D5AD61" : "#17365D"} />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title={{ en: "Academic Statistics — Enrollment", ar: "الإحصاءات الأكاديمية — القيد" }} description={{ en: "Total enrollment and new intake, 6-year view", ar: "إجمالي القيد والالتحاق الجديد خلال 6 سنوات" }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={enrollmentTrend} margin={{ top: 10, right: 8, bottom: 4, left: -12 }}>
              <defs>
                <linearGradient id="rptEnroll" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#17365D" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#17365D" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDF1F6" />
              <XAxis dataKey="year" {...axisProps} />
              <YAxis {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#F0F4F9" }} />
              <Legend iconType="circle" iconSize={8} formatter={(v: string) => <span style={{ fontSize: 11, color: "#263445" }}>{v}</span>} />
              <Area type="monotone" dataKey="students" name={t({ en: "Total students", ar: "إجمالي الطلاب" })} stroke="#17365D" strokeWidth={2.5} fill="url(#rptEnroll)" />
              <Bar dataKey="newIntake" name={t({ en: "New intake", ar: "التحاق جديد" })} fill="#D5AD61" radius={[5, 5, 0, 0]} maxBarSize={32} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title={{ en: "Research Analytics — Output & Impact", ar: "تحليلات البحث — الإنتاج والأثر" }} description={{ en: "Publications vs. citations (right axis)", ar: "الأبحاث مقابل الاستشهادات (المحور الأيمن)" }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={publicationsTrend} margin={{ top: 10, right: -8, bottom: 4, left: -18 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDF1F6" />
              <XAxis dataKey="year" {...axisProps} />
              <YAxis yAxisId="l" {...axisProps} />
              <YAxis yAxisId="r" orientation="right" {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#F0F4F9" }} />
              <Legend iconType="circle" iconSize={8} formatter={(v: string) => <span style={{ fontSize: 11, color: "#263445" }}>{v}</span>} />
              <Bar yAxisId="l" dataKey="papers" name={t({ en: "Papers", ar: "أبحاث" })} fill="#246B8E" radius={[5, 5, 0, 0]} maxBarSize={26} />
              <Line yAxisId="r" type="monotone" dataKey="citations" name={t({ en: "Citations", ar: "استشهادات" })} stroke="#D5AD61" strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title={{ en: "Quality Compliance Trend", ar: "اتجاه التزام الجودة" }} description={{ en: "Semester view", ar: "عرض فصلي" }} className="lg:col-span-2" height={220}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={complianceTrend} margin={{ top: 10, right: 8, bottom: 4, left: -18 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDF1F6" />
              <XAxis dataKey="semester" {...axisProps} />
              <YAxis domain={[40, 100]} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#F0F4F9" }} />
              <Legend iconType="circle" iconSize={8} formatter={(v: string) => <span style={{ fontSize: 11, color: "#263445" }}>{v}</span>} />
              <Line type="monotone" dataKey="compliance" name={t({ en: "Compliance %", ar: "الالتزام %" })} stroke="#17365D" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="evidence" name={t({ en: "Evidence readiness %", ar: "جاهزية الأدلة %" })} stroke="#D5AD61" strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>

        <SectionCard title={{ en: "Strategic Goals Summary", ar: "ملخص الأهداف الاستراتيجية" }}>
          <div className="space-y-3.5">
            {strategicGoals.map((g) => (
              <div key={g.id}>
                <div className="mb-1 flex justify-between text-[11.5px]">
                  <span className="font-semibold">{t(g.title)}</span>
                  <span className="font-extrabold tabular-nums" style={{ color: g.color }}>{g.completion}%</span>
                </div>
                <MiniProgress value={g.completion} color={g.color} />
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <SectionCard title={{ en: "Standard Reports Library", ar: "مكتبة التقارير القياسية" }} description={{ en: "Generated from live platform data — PDF & XLSX", ar: "مولدة من بيانات المنصة — PDF و XLSX" }}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {reportCards.map((r) => (
            <button
              key={r.id}
              onClick={() => toast({ title: t({ en: "Export started", ar: "بدأ التصدير" }), description: `${t(r.title)} — PDF · ${r.pages} pages. (Demo)` })}
              className="group flex items-start gap-3.5 rounded-xl border border-border bg-background p-4 text-start transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", r.cls)}>
                <r.icon className="size-5" />
              </span>
              <span className="min-w-0">
                <p className="text-[13px] font-extrabold leading-snug group-hover:text-primary">{t(r.title)}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{t(r.desc)} · {r.pages} {t({ en: "pages", ar: "صفحة" })}</p>
              </span>
              <FileDown className="ms-auto size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
            </button>
          ))}
        </div>
      </SectionCard>
      <DemoNote text={{ en: "Reports reflect the same simulated data shown across the portals.", ar: "تعكس التقارير البيانات المحاكاة نفسها المعروضة في البوابات." }} />
    </div>
  );
}

/* ================= Departments ================= */

function DepartmentsPage() {
  const { t } = useLang();

  const depMetrics = [
    { code: "CS", name: t(departments[0].name), students: 515, staff: 19, satisfaction: 4.3, papers: 14, employment: 82, labs: 3 },
    { code: "IS", name: t(departments[1].name), students: 372, staff: 15, satisfaction: 4.1, papers: 9, employment: 85, labs: 2 },
    { code: "AI", name: t(departments[2].name), students: 332, staff: 14, satisfaction: 4.4, papers: 13, employment: 88, labs: 2 },
    { code: "CSY", name: t(departments[3].name), students: 241, staff: 12, satisfaction: 4.2, papers: 8, employment: 86, labs: 2 },
    { code: "DS", name: t(departments[4].name), students: 230, staff: 8, satisfaction: 4.0, papers: 6, employment: 78, labs: 1 },
  ];

  return (
    <div className="space-y-5">
      <ChartCard title={{ en: "Students & Staff by Department", ar: "الطلاب وأعضاء التدريس حسب القسم" }} description={{ en: "Headcount comparison across the five departments", ar: "مقارنة الأعداد عبر الأقسام الخمسة" }} height={250}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={depMetrics} margin={{ top: 18, right: 8, bottom: 4, left: -18 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDF1F6" />
            <XAxis dataKey="code" {...axisProps} />
            <YAxis yAxisId="l" {...axisProps} />
            <YAxis yAxisId="r" orientation="right" {...axisProps} />
            <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#F0F4F9" }} labelFormatter={(l: string) => depMetrics.find((d) => d.code === l)?.name ?? l} />
            <Legend iconType="circle" iconSize={8} formatter={(v: string) => <span style={{ fontSize: 11, color: "#263445" }}>{v}</span>} />
            <Bar yAxisId="l" dataKey="students" name={t({ en: "Students", ar: "الطلاب" })} fill="#17365D" radius={[6, 6, 0, 0]} maxBarSize={44}>
              <LabelList dataKey="students" position="top" style={{ fontSize: 11, fontWeight: 700, fill: "#263445" }} />
            </Bar>
            <Line yAxisId="r" type="monotone" dataKey="staff" name={t({ en: "Staff", ar: "أعضاء التدريس" })} stroke="#D5AD61" strokeWidth={2.5} dot={{ r: 4 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <SectionCard title={{ en: "Department Scorecard", ar: "بطاقة أداء الأقسام" }} description={{ en: "Satisfaction (of 5), papers 2026, graduate employment %, student:staff ratio", ar: "الرضا (من 5)، أبحاث 2026، توظيف الخريجين %، نسبة الطالب للعضو" }}>
        <div className="overflow-x-auto scrollbar-slim">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] font-bold uppercase text-muted-foreground">
                <th className="px-4 py-3 text-start">{t(common.department)}</th>
                <th className="px-4 py-3 text-center">{t({ en: "Students", ar: "الطلاب" })}</th>
                <th className="px-4 py-3 text-center">{t({ en: "Staff", ar: "الأعضاء" })}</th>
                <th className="px-4 py-3 text-center">{t({ en: "Ratio", ar: "النسبة" })}</th>
                <th className="px-4 py-3 text-center">{t({ en: "Satisfaction", ar: "الرضا" })}</th>
                <th className="px-4 py-3 text-center">{t({ en: "Papers 2026", ar: "أبحاث 2026" })}</th>
                <th className="px-4 py-3 text-center">{t({ en: "Employment", ar: "التوظيف" })}</th>
              </tr>
            </thead>
            <tbody>
              {depMetrics.map((d) => (
                <tr key={d.code} className="border-b border-border/60 last:border-0 hover:bg-accent/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="size-2.5 rounded-full" style={{ background: departments.find((x) => x.code === d.code)?.color }} />
                      <span className="text-[13px] font-bold">{d.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center font-semibold tabular-nums">{d.students}</td>
                  <td className="px-4 py-3 text-center font-semibold tabular-nums">{d.staff}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant="outline" className="tabular-nums">{Math.round(d.students / d.staff)}:1</Badge>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={cn("font-extrabold tabular-nums", d.satisfaction >= 4.2 ? "text-success" : "text-primary")}>{d.satisfaction}</span>
                  </td>
                  <td className="px-4 py-3 text-center font-semibold tabular-nums">{d.papers}</td>
                  <td className="px-4 py-3 text-center">
                    <div className="mx-auto w-20">
                      <MiniProgress value={d.employment} color={d.employment >= 85 ? "#26966D" : "#D99A35"} />
                      <p className="mt-1 text-[10.5px] font-bold tabular-nums">{d.employment}%</p>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { l: { en: "Best satisfaction", ar: "أعلى رضا" }, v: t({ en: "AI Department — 4.4/5", ar: "قسم الذكاء الاصطناعي — 4.4/5" }) },
          { l: { en: "Best employment", ar: "أعلى توظيف" }, v: t({ en: "AI Department — 88%", ar: "قسم الذكاء الاصطناعي — 88%" }) },
          { l: { en: "Most research output", ar: "أكبر إنتاج بحثي" }, v: t({ en: "CS Department — 14 papers", ar: "قسم علوم الحاسب — 14 بحثاً" }) },
          { l: { en: "Needs attention", ar: "يحتاج انتباهاً" }, v: t({ en: "DS employment 78% — action CA-2", ar: "توظيف علم البيانات 78% — إجراء CA-2" }) },
        ].map((s, i) => (
          <div key={i} className={cn("rounded-xl border p-4", i === 3 ? "border-warning/40 bg-warning/[0.06]" : "border-border bg-card shadow-sm")}>
            <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">{t(s.l)}</p>
            <p className="mt-1.5 text-[13px] font-extrabold leading-snug">{t(s.v)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
