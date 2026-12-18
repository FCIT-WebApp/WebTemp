"use client";

import React, { useMemo, useState } from "react";
import {
  ShieldCheck, Target, FileCheck2, Users, TrendingUp, CircleCheck, AlertTriangle,
  Upload, ClipboardList, ArrowRight, Eye, Lightbulb, Wrench, Gauge, Pencil, Plus,
  Download, Trash2, X, Check, UserPlus, LayoutGrid, FolderCheck, Crown, ClipboardPen,
} from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  BarChart, Bar, LabelList, Cell,
} from "recharts";
import type { PortalProps } from "@/components/platform/portal-content";
import { useUI } from "@/lib/store";
import { useLang, common, fmtDate, L, loc, type LText, type StatusKey } from "@/lib/i18n";
import { useCollection } from "@/lib/collections";
import { DATA_MODE } from "@/lib/config";
import { EvidenceReviewPage, KpiPage } from "@/components/portals/quality-v3";
import { canAct, useRole } from "@/lib/rbac";
import { PortalTabs } from "@/components/platform/portal-tabs";
import { PageHeader } from "@/components/platform/page-header";
import { ChartCard, tooltipStyle, axisProps } from "@/components/platform/chart-card";
import {
  SectionCard, StatusBadge, MiniProgress, ProgressRing, InfoItem, Chip, InitialAvatar,
  SelectFilter, DemoNote, EmptyState,
} from "@/components/platform/ui-bits";
import { DataTable, type Column } from "@/components/platform/data-table";
import { CrudManager } from "@/components/platform/crud-manager";
import {
  standardsEntity, evidenceEntity, strategicEntity, committeesEntity, improvementEntity, swotEntity,
} from "@/components/platform/entity-schemas";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  complianceTrend, improvement,
  type MainStandard, type SubStandard, type EvidenceDoc, type Committee, type StrategicGoal,
} from "@/lib/data/quality";
import { rankLabels, type RankKey } from "@/lib/data/staff";

const TABS = [
  { value: "dashboard", label: { en: "Quality Dashboard", ar: "لوحة الجودة" } },
  { value: "standards", label: { en: "Accreditation Standards", ar: "معايير الاعتماد" } },
  { value: "review", label: { en: "Evidence Review", ar: "مراجعة الأدلة" } },
  { value: "kpis", label: { en: "Strategic KPIs", ar: "مؤشرات الأداء" } },
  { value: "strategic", label: { en: "Strategic Plan", ar: "الخطة الاستراتيجية" } },
  { value: "committees", label: { en: "Committees", ar: "اللجان" } },
  { value: "improvement", label: { en: "Continuous Improvement", ar: "التحسين المستمر" } },
];

const subStatus = (c: number): StatusKey => (c >= 90 ? "completed" : c >= 70 ? "in_progress" : "overdue");

/** Corrective / preventive action record in the live "improvement" collection. */
type CorrectiveAction = {
  id: string;
  action: LText;
  owner: LText;
  due: string;
  status: StatusKey;
  impact?: { before: number; after: number; metric: LText };
};

const PLAN_PERIOD = "2025–2030";

export function QualityPortal({ page, params }: PortalProps) {
  const { t } = useLang();
  // "evidence" (V2 links and notifications) now opens the V3 review workflow.
  const normalized = page === "evidence" ? "review" : page;
  const active = TABS.some((x) => x.value === normalized) ? normalized : "dashboard";
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={{ en: "Quality management system", ar: "نظام إدارة الجودة" }}
        title={{ en: "Quality Assurance Portal", ar: "بوابة ضمان الجودة" }}
        description={{
          en: "Institutional and programmatic accreditation standards, evidence repository, committees, strategic plan and a fully editable SWOT — one integrated quality ecosystem.",
          ar: "معايير الاعتماد المؤسسية والبرنامجية ومستودع الأدلة واللجان والخطة الاستراتيجية وتحليل رباعي قابل للتحرير بالكامل — منظومة جودة متكاملة.",
        }}
        actions={(
          <Badge className="gap-1.5 border border-warning/30 bg-warning/10 px-3 py-1.5 text-warning hover:bg-warning/10">
            <ShieldCheck className="size-3.5" />
            {t(common.demoData)}
          </Badge>
        )}
      />
      <PortalTabs portal="quality" tabs={TABS} />
      <div className="pt-1">
        {active === "dashboard" && <QualityDashboardPage />}
        {active === "standards" && <StandardsPage initialStd={params.std} />}
        {active === "strategic" && <StrategicPage focusGoal={params.goal} />}
        {active === "review" && <EvidenceReviewPage focusId={params.id} />}
        {active === "kpis" && <KpiPage />}
        {active === "committees" && <CommitteesPage />}
        {active === "improvement" && <ImprovementPage />}
      </div>
    </div>
  );
}

/* ---------- Shared editMode toggle (PATTERNS.md) ---------- */

function ManageBar({
  canManage, editMode, onToggle,
}: {
  canManage: boolean;
  editMode: boolean;
  onToggle: (v: boolean) => void;
}) {
  const { t } = useLang();
  if (!canManage) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/[0.05] px-4 py-3 shadow-sm">
      <p className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0 text-primary" />
        {t(L(
          "Management mode — records are saved to the live demo database with a full audit trail.",
          "وضع الإدارة — تُحفظ السجلات في قاعدة بيانات العرض الحية مع سجل تدقيق كامل."
        ))}
      </p>
      <Button size="sm" variant={editMode ? "default" : "outline"} className="gap-1.5" onClick={() => onToggle(!editMode)}>
        <Pencil className="size-4" />
        {editMode ? t(L("Back to view mode", "العودة لوضع العرض")) : t(L("Manage records", "إدارة السجلات"))}
      </Button>
    </div>
  );
}

/* ================= Quality Dashboard ================= */

function QualityDashboardPage() {
  const { t } = useLang();
  const navigate = useUI((s) => s.navigate);
  const { items: stdItems } = useCollection<MainStandard>("standards");
  const { items: goalItems } = useCollection<StrategicGoal>("strategic_goals");
  const { items: evidence } = useCollection<EvidenceDoc>("evidence");
  const { items: committeeItems } = useCollection<Committee>("committees");
  const { items: actions } = useCollection<CorrectiveAction>("improvement");
  const { items: swot, hardDelete: hardDeleteSwot } = useCollection("swot_items");

  const agg = useMemo(() => {
    const subs = stdItems.flatMap((s) => s.subs ?? []);
    const tasks = committeeItems.flatMap((c) => c.tasks ?? []);
    const initiatives = goalItems.flatMap((g) => g.initiatives ?? []);
    return {
      overall: stdItems.length ? Math.round(stdItems.reduce((a, s) => a + (s.completion ?? 0), 0) / stdItems.length) : 0,
      strategicOverall: goalItems.length ? Math.round(goalItems.reduce((a, g) => a + (g.completion ?? 0), 0) / goalItems.length) : 0,
      totalSubs: subs.length,
      completeSubs: subs.filter((x) => x.completion >= 90).length,
      onTrackSubs: subs.filter((x) => x.completion >= 70 && x.completion < 90).length,
      laggingSubs: subs.filter((x) => x.completion < 70).length,
      initiativeCount: initiatives.length,
      completedInitiatives: initiatives.filter((i) => i.status === "completed").length,
      pendingEvidence: evidence.filter((d) => d.status !== "approved").length,
      openActions: actions.filter((a) => a.status !== "completed").length,
      overdueTasks: tasks.filter((x) => x.status === "overdue").length,
      closedTotal:
        tasks.filter((x) => x.status === "completed").length +
        actions.filter((a) => a.status === "completed").length,
      swotOpen: swot.filter((x: any) => (x.status ?? "pending") !== "completed").length,
    };
  }, [stdItems, goalItems, evidence, committeeItems, actions, swot]);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-5 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase text-muted-foreground">{t({ en: "Overall compliance", ar: "الالتزام العام" })}</p>
            <p className="mt-2 text-[28px] font-extrabold leading-none text-success tabular-nums">{agg.overall}%</p>
            <p className="mt-2 text-xs text-muted-foreground">{t({ en: "target ≥ 80% for visit", ar: "المستهدف ≥ 80% للزيارة" })}</p>
          </div>
          <ProgressRing value={agg.overall} size={84} stroke={9} color="#26966D" />
        </div>
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-5 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase text-muted-foreground">{t({ en: "Strategic plan", ar: "الخطة الاستراتيجية" })}</p>
            <p className="mt-2 text-[28px] font-extrabold leading-none text-primary tabular-nums">{agg.strategicOverall}%</p>
            <p className="mt-2 text-xs text-muted-foreground">
              {t({ en: `${agg.initiativeCount} initiatives tracked`, ar: `${agg.initiativeCount} مبادرة متابعة` })}
            </p>
          </div>
          <ProgressRing value={agg.strategicOverall} size={84} stroke={9} color="#17365D" />
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-muted-foreground">{t({ en: "Sub-standards", ar: "المعايير الفرعية" })}</p>
          <p className="mt-2 text-[28px] font-extrabold leading-none tabular-nums">{agg.completeSubs}<span className="text-base text-muted-foreground">/{agg.totalSubs}</span></p>
          <div className="mt-3 flex gap-1.5 text-[11px] font-bold">
            <span className="rounded bg-success/10 px-1.5 py-0.5 text-success">{agg.completeSubs} {t({ en: "done", ar: "مكتمل" })}</span>
            <span className="rounded bg-primary/10 px-1.5 py-0.5 text-primary">{agg.onTrackSubs} {t({ en: "on track", ar: "جارٍ" })}</span>
            <span className="rounded bg-danger/10 px-1.5 py-0.5 text-danger">{agg.laggingSubs} {t({ en: "lagging", ar: "متأخر" })}</span>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><FileCheck2 className="size-3.5 text-warning" />{t({ en: "Pending evidence", ar: "أدلة معلقة" })}</p>
              <span className="text-lg font-extrabold tabular-nums text-warning">{agg.pendingEvidence}</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><ClipboardList className="size-3.5 text-secondary" />{t({ en: "Open improvement actions", ar: "إجراءات تحسين مفتوحة" })}</p>
              <span className="text-lg font-extrabold tabular-nums text-secondary">{agg.openActions}</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><Lightbulb className="size-3.5 text-gold" />{t({ en: "Open SWOT items", ar: "عناصر SWOT مفتوحة" })}</p>
              <span className="text-lg font-extrabold tabular-nums text-gold">{agg.swotOpen}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title={{ en: "Performance Trends", ar: "اتجاهات الأداء" }} description={{ en: "Compliance, evidence readiness and task completion by semester", ar: "الالتزام وجودة الأدلة وإنجاز المهام حسب الفصل" }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={complianceTrend} margin={{ top: 12, right: 12, bottom: 4, left: -18 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDF1F6" />
              <XAxis dataKey="semester" {...axisProps} />
              <YAxis domain={[40, 100]} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number, n: string) => [`${v}%`, n]} />
              <Legend iconType="circle" iconSize={8} formatter={(v: string) => <span style={{ fontSize: 11, color: "#263445" }}>{v}</span>} />
              <Line type="monotone" dataKey="compliance" name={t({ en: "Compliance", ar: "الالتزام" })} stroke="#17365D" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="evidence" name={t({ en: "Evidence readiness", ar: "جاهزية الأدلة" })} stroke="#D5AD61" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="tasks" name={t({ en: "Tasks on time", ar: "المهام في موعدها" })} stroke="#26966D" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title={{ en: "Standards Completion", ar: "إنجاز المعايير" }}
          description={{ en: "Institutional + programmatic standards — click to inspect", ar: "المعايير المؤسسية والبرنامجية — اضغط للعرض" }}
          action={
            <Button variant="outline" size="sm" onClick={() => navigate("quality", "standards")}>
              {t({ en: "Open standards", ar: "فتح المعايير" })}
            </Button>
          }
        >
          {stdItems.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title={{ en: "No standards records yet", ar: "لا توجد سجلات معايير بعد" }}
              sub={{ en: "Standards added or restored from the management screen appear here.", ar: "تظهر هنا المعايير المضافة أو المسترجعة من شاشة الإدارة." }}
            />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stdItems.map((s) => ({ code: String(s.code ?? "").replace("STD-", ""), completion: s.completion ?? 0 }))}
                layout="vertical"
                margin={{ top: 4, right: 36, bottom: 4, left: -12 }}
                onClick={(s: { activeTooltipIndex?: number }) => { const target = s?.activeTooltipIndex != null ? stdItems[s.activeTooltipIndex] : undefined; if (target) navigate("quality", "standards", { std: target.id }); }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#EDF1F6" />
                <XAxis type="number" domain={[0, 100]} {...axisProps} />
                <YAxis type="category" dataKey="code" {...axisProps} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#F0F4F9" }} formatter={(v: number) => [`${v}%`, t({ en: "Completion", ar: "الإنجاز" })]} />
                <Bar dataKey="completion" radius={[0, 6, 6, 0]} maxBarSize={20} onClick={(_, i: number) => { const target = stdItems[i]; if (target) navigate("quality", "standards", { std: target.id }); }}>
                  {stdItems.map((s, i) => (
                    <Cell key={i} fill={s.completion >= 85 ? "#26966D" : s.completion >= 75 ? "#D5AD61" : "#C74B50"} />
                  ))}
                  <LabelList dataKey="completion" position="right" formatter={(v: number) => `${v}%`} style={{ fontSize: 11, fontWeight: 700, fill: "#263445" }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { label: { en: "Standards", ar: "المعايير" }, value: `${stdItems.length}`, sub: { en: `${stdItems.filter((s) => s.track === "institutional").length} institutional · ${stdItems.filter((s) => s.track === "program").length} programmatic`, ar: `${stdItems.filter((s) => s.track === "institutional").length} مؤسسي · ${stdItems.filter((s) => s.track === "program").length} برنامجي` }, icon: ShieldCheck, cls: "bg-primary/10 text-primary", page: "standards" },
          { label: { en: "Strategic goals", ar: "الأهداف الاستراتيجية" }, value: `${goalItems.length}`, sub: { en: `${agg.completedInitiatives} initiatives completed`, ar: `${agg.completedInitiatives} مبادرات مكتملة` }, icon: Target, cls: "bg-secondary/10 text-secondary", page: "strategic" },
          { label: { en: "Evidence files", ar: "ملفات الأدلة" }, value: `${evidence.length}`, sub: { en: "linked to standards & criteria", ar: "مرتبطة بالمعايير والبنود" }, icon: FileCheck2, cls: "bg-gold/15 text-primary", page: "evidence" },
        ].map((c, i) => (
          <button key={i} onClick={() => navigate("quality", c.page)} className="flex items-center gap-4 rounded-xl border border-border bg-card p-5 text-start shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
            <span className={cn("flex size-12 items-center justify-center rounded-xl", c.cls)}>
              <c.icon className="size-5.5" />
            </span>
            <div>
              <p className="text-2xl font-extrabold tabular-nums">{c.value}</p>
              <p className="text-[13px] font-bold">{t(c.label)}</p>
              <p className="text-[11px] text-muted-foreground">{t(c.sub)}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ================= Standards (institutional + programmatic) ================= */

function StandardsPage({ initialStd }: { initialStd?: string }) {
  const { t, lang } = useLang();
  const navigate = useUI((s) => s.navigate);
  const role = useRole();
  const canManage = canAct(role ?? undefined, "edit", "standards");
  const [editMode, setEditMode] = useState(false);
  const { items: standards } = useCollection<MainStandard>("standards");
  const { items: evidence } = useCollection<EvidenceDoc>("evidence");
  const [track, setTrack] = useState<"all" | "institutional" | "program">("all");
  const [detail, setDetail] = useState<SubStandard | null>(null);
  const [detailParent, setDetailParent] = useState<MainStandard | null>(null);

  const shown = standards.filter((s) => track === "all" || (s.track ?? "institutional") === track);
  const subs = standards.flatMap((s) => s.subs ?? []);
  const completeSubs = subs.filter((x) => x.completion >= 90).length;
  const laggingSubs = subs.filter((x) => x.completion < 70).length;

  const openDetail = (parent: MainStandard, sub: SubStandard) => {
    setDetailParent(parent);
    setDetail(sub);
  };

  return (
    <div className="space-y-4">
      {/* Track switcher */}
      <div className="flex flex-wrap gap-2">
        {([
          { id: "all", label: L("All standards", "كل المعايير"), count: standards.length },
          { id: "institutional", label: L("Institutional Accreditation", "الاعتماد المؤسسي"), count: standards.filter((s) => (s.track ?? "institutional") === "institutional").length },
          { id: "program", label: L("Programmatic Accreditation", "الاعتماد البرنامجي"), count: standards.filter((s) => s.track === "program").length },
        ] as const).map((tb) => (
          <button
            key={tb.id}
            onClick={() => setTrack(tb.id)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition-colors",
              track === tb.id ? "border-primary bg-primary text-white" : "border-border bg-card hover:border-primary/40"
            )}
          >
            {t(tb.label)} ({tb.count})
          </button>
        ))}
      </div>

      <ManageBar canManage={canManage} editMode={editMode} onToggle={setEditMode} />

      {editMode && canManage ? (
        <CrudManager entity={standardsEntity} />
      ) : (
        <SectionCard
          title={{ en: track === "program" ? "Programmatic Accreditation Standards" : track === "institutional" ? "Institutional Accreditation Standards" : "Accreditation Standards", ar: track === "program" ? "معايير الاعتماد البرنامجي" : track === "institutional" ? "معايير الاعتماد المؤسسي" : "معايير الاعتماد" }}
          description={{
            en: `${shown.length} standards · ${subs.length} criteria with performance indicators and evidence links — every criterion shows its linked evidence files.`,
            ar: `${shown.length} معياراً · ${subs.length} بنداً بمؤشرات أداء وروابط أدلة — كل بند يعرض ملفات الأدلة المرتبطة به.`,
          }}
          action={
            <div className="flex items-center gap-2">
              <Chip className="bg-success/10 text-success">{completeSubs} {t({ en: "completed", ar: "مكتمل" })}</Chip>
              <Chip className="bg-danger/10 text-danger">{laggingSubs} {t({ en: "lagging", ar: "متأخر" })}</Chip>
            </div>
          }
        >
          {shown.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title={{ en: "No standards in this track yet", ar: "لا توجد معايير في هذا المسار بعد" }}
              sub={{ en: "Standards added from the management screen appear here immediately.", ar: "تظهر هنا فوراً المعايير المضافة من شاشة الإدارة." }}
            />
          ) : (
            <Accordion
              type="single"
              collapsible
              defaultValue={initialStd ?? shown[0]?.id}
              className="space-y-3"
            >
              {shown.map((std) => (
                <AccordionItem key={std.id} value={std.id} className="rounded-xl border border-border bg-background px-5 data-[state=open]:border-primary/40 data-[state=open]:shadow-sm">
                  <AccordionTrigger className="py-4 hover:no-underline">
                    <div className="flex flex-1 flex-wrap items-center justify-between gap-3 pe-3 text-start">
                      <div className="flex items-center gap-3.5">
                        <span className={cn("rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold text-white", (std.track ?? "institutional") === "program" ? "bg-secondary" : "bg-primary")}>{std.code}</span>
                        <div>
                          <p className="text-[14.5px] font-extrabold">{t(std.title)}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {(std.track ?? "institutional") === "program"
                              ? t({ en: "Programmatic", ar: "برنامجي" })
                              : t({ en: "Institutional", ar: "مؤسسي" })}
                            {" · "}{t(std.description)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
                        <div className="w-28">
                          <div className="mb-1 flex justify-between text-[10.5px] font-bold">
                            <span className="text-muted-foreground">{(std.subs ?? []).length} {t({ en: "subs", ar: "فرعي" })}</span>
                            <span className={std.completion >= 85 ? "text-success" : std.completion >= 75 ? "text-warning" : "text-danger"}>{std.completion}%</span>
                          </div>
                          <MiniProgress value={std.completion} color={std.completion >= 85 ? "#26966D" : std.completion >= 75 ? "#D5AD61" : "#C74B50"} />
                        </div>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-5">
                    <div className="overflow-x-auto scrollbar-slim">
                      <table className="w-full min-w-[820px] text-sm">
                        <thead>
                          <tr className="border-b border-border text-start text-[11px] font-bold uppercase text-muted-foreground">
                            <th className="px-3 py-2.5 text-start">{t({ en: "Sub-standard / criterion", ar: "البند / المعيار الفرعي" })}</th>
                            <th className="px-3 py-2.5 text-start">{t({ en: "Performance indicators", ar: "مؤشرات الأداء" })}</th>
                            <th className="px-3 py-2.5 text-center">{t({ en: "Evidence", ar: "الأدلة" })}</th>
                            <th className="px-3 py-2.5 text-start">{t(common.responsible)}</th>
                            <th className="px-3 py-2.5 text-start">{t(common.completion)}</th>
                            <th className="px-3 py-2.5 text-end">{t({ en: "Inspect", ar: "فحص" })}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(std.subs ?? []).map((sub) => {
                            const st = subStatus(sub.completion);
                            const linked = evidence.filter((d) => d.criterion === sub.code || d.standard === sub.code);
                            return (
                              <tr key={sub.code} className="border-b border-border/60 last:border-0">
                                <td className="px-3 py-3">
                                  <p className="text-[13px] font-bold">{sub.code} {t(sub.title)}</p>
                                </td>
                                <td className="px-3 py-3">
                                  <ul className="space-y-1">
                                    {(sub.indicators ?? []).map((ind, i) => (
                                      <li key={i} className="flex items-start gap-1.5 text-[11.5px] text-muted-foreground">
                                        <Gauge className="mt-0.5 size-3 shrink-0 text-secondary" />
                                        {t(ind)}
                                      </li>
                                    ))}
                                  </ul>
                                </td>
                                <td className="px-3 py-3 text-center">
                                  <Badge variant="outline" className="tabular-nums">{linked.length}</Badge>
                                </td>
                                <td className="px-3 py-3 text-[12px] font-semibold">{t(sub.responsible)}</td>
                                <td className="px-3 py-3">
                                  <div className="flex items-center gap-2">
                                    <MiniProgress value={sub.completion} className="w-16" color={st === "completed" ? "#26966D" : st === "in_progress" ? "#17365D" : "#C74B50"} />
                                    <span className="text-[12px] font-extrabold tabular-nums">{sub.completion}%</span>
                                    <StatusBadge status={st} dot={false} />
                                  </div>
                                </td>
                                <td className="px-3 py-3 text-end">
                                  <Button variant="ghost" size="sm" className="gap-1 text-primary" onClick={() => openDetail(std, sub)}>
                                    <Eye className="size-3.5" /> {t(common.view)}
                                  </Button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </SectionCard>
      )}

      {/* Sub-standard detail dialog — with its linked evidence */}
      <Dialog open={!!detail} onOpenChange={(v) => !v && setDetail(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          {detail && detailParent && (() => {
            const linked = evidence.filter((d) => d.criterion === detail.code || d.standard === detail.code);
            return (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2.5 text-lg">
                    <span className="rounded-lg bg-primary px-2.5 py-1 text-[11px] font-extrabold text-white">{detail.code}</span>
                    {t(detail.title)}
                  </DialogTitle>
                  <DialogDescription>
                    {detailParent.code} — {t(detailParent.title)} · {(detailParent.track ?? "institutional") === "program" ? t({ en: "Programmatic", ar: "برنامجي" }) : t({ en: "Institutional", ar: "مؤسسي" })}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3">
                    <div className="flex items-center gap-4">
                      <ProgressRing value={detail.completion} size={64} stroke={8} color={detail.completion >= 85 ? "#26966D" : "#D5AD61"} />
                      <div>
                        <p className="text-sm font-bold">{t({ en: "Completion status", ar: "حالة الإنجاز" })}</p>
                        <StatusBadge status={subStatus(detail.completion)} />
                      </div>
                    </div>
                    <div className="text-end">
                      <p className="text-xs font-semibold text-muted-foreground">{t({ en: "Linked evidence files", ar: "ملفات الأدلة المرتبطة" })}</p>
                      <p className="text-2xl font-extrabold tabular-nums">{linked.length}</p>
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase text-muted-foreground">{t({ en: "Performance indicators", ar: "مؤشرات الأداء" })}</p>
                    <ul className="space-y-2">
                      {(detail.indicators ?? []).map((ind, i) => (
                        <li key={i} className="flex items-start gap-2 rounded-lg border border-border bg-background px-3.5 py-2.5 text-[13px]">
                          <Gauge className="mt-0.5 size-4 shrink-0 text-secondary" />
                          {t(ind)}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase text-muted-foreground">{t({ en: "Evidence linked to this criterion", ar: "الأدلة المرتبطة بهذا البند" })}</p>
                    {linked.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-border bg-background px-3.5 py-4 text-[12.5px] text-muted-foreground">
                        {t({ en: "No evidence linked yet — link files in Evidence Management.", ar: "لا توجد أدلة مرتبطة بعد — اربط الملفات من شاشة إدارة الأدلة." })}
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {linked.map((d) => (
                          <li key={d.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-background px-3.5 py-2.5">
                            <span className="rounded-md bg-accent px-2 py-1 text-[10px] font-extrabold text-primary">{d.kind ?? "PDF"}</span>
                            <p className="min-w-0 flex-1 truncate text-[12.5px] font-semibold">{t(d.title)}</p>
                            <StatusBadge status={d.status} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <InfoItem label={common.responsible} value={t(detail.responsible)} />
                    <InfoItem label={{ en: "Standard weight", ar: "وزن المعيار" }} value={t({ en: "Equal — accreditation framework", ar: "متساوٍ — إطار الاعتماد" })} />
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      className="gap-2"
                      onClick={() => {
                        setDetail(null);
                        navigate("quality", "evidence", { std: detailParent.id });
                      }}
                    >
                      <FileCheck2 className="size-4" />
                      {t({ en: "Open in Evidence Management", ar: "فتح في إدارة الأدلة" })}
                    </Button>
                    <Button variant="outline" size="sm" className="gap-2" onClick={() => setDetail(null)}>
                      {t(common.close)}
                    </Button>
                  </div>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ================= Strategic Plan ================= */

function StrategicPage({ focusGoal }: { focusGoal?: string }) {
  const { t, lang } = useLang();
  const role = useRole();
  const canManage = canAct(role ?? undefined, "edit", "strategic_goals");
  const [editMode, setEditMode] = useState(false);
  const { items: goals } = useCollection<StrategicGoal>("strategic_goals");
  const [selected, setSelected] = useState<string | null>(focusGoal ?? null);
  const goal = goals.find((g) => g.id === selected) ?? goals[0];

  const overall = goals.length ? Math.round(goals.reduce((a, g) => a + (g.completion ?? 0), 0) / goals.length) : 0;
  const initiatives = goals.flatMap((g) => g.initiatives ?? []);
  const completedInitiatives = initiatives.filter((i) => i.status === "completed").length;

  const gap = (k: { baseline: string; target: string; actual: string }) => {
    const a = parseFloat(k.actual);
    const b = parseFloat(k.target);
    if (isNaN(a) || isNaN(b)) return null;
    return { pct: Math.round((a / b) * 100), diff: (a - b).toFixed(a % 1 ? 1 : 0) };
  };

  return (
    <div className="space-y-5">
      <ManageBar canManage={canManage} editMode={editMode} onToggle={setEditMode} />

      {editMode && canManage ? (
        <CrudManager entity={strategicEntity} />
      ) : !goal ? (
        <EmptyState
          icon={Target}
          title={{ en: "No strategic goals yet", ar: "لا توجد أهداف استراتيجية بعد" }}
          sub={{ en: "Goals added from the management screen appear here immediately.", ar: "تظهر هنا فوراً الأهداف المضافة من شاشة الإدارة." }}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <div className="space-y-3">
            {goals.map((g) => (
              <button
                key={g.id}
                onClick={() => setSelected(g.id)}
                className={cn(
                  "w-full rounded-xl border bg-card p-4 text-start shadow-sm transition-all",
                  g.id === goal.id ? "border-primary ring-2 ring-primary/15 -translate-y-0.5" : "border-border hover:border-primary/40"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-[13.5px] font-extrabold">
                    <span className="size-2.5 rounded-full" style={{ background: g.color || "#17365D" }} />
                    {t(g.title)}
                  </p>
                  <span className="text-sm font-extrabold tabular-nums" style={{ color: g.color || "#17365D" }}>{g.completion}%</span>
                </div>
                <MiniProgress value={g.completion} color={g.color || "#17365D"} className="mt-2.5" />
              </button>
            ))}
            <div className="rounded-xl border border-gold/40 bg-gold/[0.07] p-4">
              <p className="text-xs font-bold text-primary">{t({ en: "Plan period", ar: "مدة الخطة" })}</p>
              <p className="mt-1 text-lg font-extrabold text-primary">{PLAN_PERIOD}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-lg bg-card px-2 py-2">
                  <p className="text-lg font-extrabold tabular-nums">{overall}%</p>
                  <p className="text-[10px] font-semibold text-muted-foreground">{t({ en: "Overall", ar: "الإجمالي" })}</p>
                </div>
                <div className="rounded-lg bg-card px-2 py-2">
                  <p className="text-lg font-extrabold tabular-nums">{completedInitiatives}/{initiatives.length}</p>
                  <p className="text-[10px] font-semibold text-muted-foreground">{t({ en: "Initiatives done", ar: "مبادرات منجزة" })}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <SectionCard title={goal.title} description={goal.description} action={<ProgressRing value={goal.completion} size={72} stroke={8} color={goal.color || "#17365D"} />}>
              <p className="mb-2 text-xs font-bold uppercase text-muted-foreground">{t({ en: "Strategic objectives", ar: "الأهداف الاستراتيجية" })}</p>
              {(goal.objectives ?? []).length === 0 ? (
                <p className="rounded-lg border border-dashed border-border bg-background px-3.5 py-4 text-[12.5px] text-muted-foreground">
                  {t({ en: "No objectives recorded for this goal yet.", ar: "لا توجد مرامٍ مسجلة لهذا الهدف بعد." })}
                </p>
              ) : (
                <ul className="grid gap-2 md:grid-cols-2">
                  {(goal.objectives ?? []).map((o, i) => (
                    <li key={i} className="flex items-start gap-2 rounded-lg border border-border bg-background px-3.5 py-2.5 text-[12.5px]">
                      <CircleCheck className="mt-0.5 size-4 shrink-0" style={{ color: goal.color || "#17365D" }} />
                      {t(o)}
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard title={{ en: "Key Performance Indicators", ar: "مؤشرات الأداء الرئيسية" }} description={{ en: "Baseline → target vs. actual, with gap analysis", ar: "خط الأساس → المستهدف مقابل الفعلي مع تحليل الفجوة" }}>
              {(goal.kpis ?? []).length === 0 ? (
                <p className="rounded-lg border border-dashed border-border bg-background px-3.5 py-4 text-[12.5px] text-muted-foreground">
                  {t({ en: "No KPIs recorded for this goal yet.", ar: "لا توجد مؤشرات مسجلة لهذا الهدف بعد." })}
                </p>
              ) : (
                <div className="space-y-4">
                  {(goal.kpis ?? []).map((k, i) => {
                    const g = gap(k);
                    return (
                      <div key={i} className="rounded-xl border border-border bg-background p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[13.5px] font-bold">{t(k.name)}</p>
                          {g && (
                            <Badge className={g.pct >= 100 ? "bg-success/10 text-success border border-success/30 hover:bg-success/10" : g.pct >= 60 ? "bg-warning/10 text-warning border border-warning/30 hover:bg-warning/10" : "bg-danger/10 text-danger border border-danger/30 hover:bg-danger/10"}>
                              <TrendingUp className="size-3" />
                              {t({ en: `${g.pct}% of target`, ar: `${g.pct}% من المستهدف` })}
                            </Badge>
                          )}
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-3">
                          <div className="rounded-lg bg-muted/50 px-3 py-2 text-center">
                            <p className="text-[10px] font-bold uppercase text-muted-foreground">{t({ en: "Baseline", ar: "خط الأساس" })}</p>
                            <p className="mt-0.5 text-[15px] font-extrabold tabular-nums">{k.baseline}</p>
                          </div>
                          <div className="rounded-lg bg-muted/50 px-3 py-2 text-center">
                            <p className="text-[10px] font-bold uppercase text-muted-foreground">{t({ en: "Target", ar: "المستهدف" })}</p>
                            <p className="mt-0.5 text-[15px] font-extrabold tabular-nums">{k.target}</p>
                          </div>
                          <div className="rounded-lg px-3 py-2 text-center" style={{ background: `${goal.color || "#17365D"}14` }}>
                            <p className="text-[10px] font-bold uppercase" style={{ color: goal.color || "#17365D" }}>{t({ en: "Actual", ar: "الفعلي" })}</p>
                            <p className="mt-0.5 text-[15px] font-extrabold tabular-nums" style={{ color: goal.color || "#17365D" }}>{k.actual}</p>
                          </div>
                        </div>
                        <div className="mt-3">
                          <div className="mb-1 flex justify-between text-[10.5px] font-bold">
                            <span className="text-muted-foreground">{t({ en: "Annual target progress", ar: "تقدم الهدف السنوي" })}</span>
                            <span style={{ color: goal.color || "#17365D" }}>{k.progress}%</span>
                          </div>
                          <MiniProgress value={k.progress} color={goal.color || "#17365D"} />
                        </div>
                        <p className="mt-2 text-[11px] text-muted-foreground">{t(k.unit)} · {t({ en: "updated Q4 2026", ar: "حُدّث في الربع الرابع 2026" })}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </SectionCard>

            <SectionCard title={{ en: "Initiatives & Projects", ar: "المبادرات والمشاريع" }}>
              {(goal.initiatives ?? []).length === 0 ? (
                <p className="rounded-lg border border-dashed border-border bg-background px-3.5 py-4 text-[12.5px] text-muted-foreground">
                  {t({ en: "No initiatives recorded for this goal yet.", ar: "لا توجد مبادرات مسجلة لهذا الهدف بعد." })}
                </p>
              ) : (
                <div className="space-y-3">
                  {(goal.initiatives ?? []).map((ini, i) => (
                    <div key={i} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-4">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold">{t(ini.name)}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{t(ini.owner)} · {ini.year}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-24">
                          <MiniProgress value={ini.progress} color={goal.color || "#17365D"} />
                        </div>
                        <span className="text-[13px] font-extrabold tabular-nums">{ini.progress}%</span>
                        <StatusBadge status={ini.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
            <p className="text-[11px] text-muted-foreground">{t({ en: `Progress data as of ${fmtDate("2026-11-20", "en")} — quarterly refresh.`, ar: `بيانات التقدم حتى ${fmtDate("2026-11-20", "ar")} — تحديث ربع سنوي.` })}{lang === "en" ? "" : ""}</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================= Evidence Management (linked to standards & criteria) ================= */

const FILE_KINDS = ["PDF", "DOCX", "XLSX", "PPTX", "ZIP", "IMAGE"] as const;

/* ================= Committees (members from the Staff Directory) ================= */

const POSITION_LABEL: Record<string, LText> = {
  chair: L("Chairperson", "رئيس اللجنة"),
  coordinator: L("Coordinator / Secretary", "منسق / أمين سر"),
  member: L("Member", "عضو"),
};

function CommitteesPage() {
  const { t, lang } = useLang();
  const role = useRole();
  const canManage = canAct(role ?? undefined, "edit", "committees");
  const [editMode, setEditMode] = useState(false);
  const { items: committees, update } = useCollection<Committee>("committees");
  const { items: staff } = useCollection("staff_members");
  const [activeId, setActiveId] = useState<string | null>(null);
  const c = committees.find((x) => x.id === activeId) ?? committees[0];
  const { toast } = useToast();

  const staffById = (id: string) => staff.find((s: any) => s.id === id);
  const memberRefs = (c?.memberRefs ?? []) as { staffId: string; position: "chair" | "coordinator" | "member"; note?: LText }[];

  const setMemberRefs = (refs: { staffId: string; position: "chair" | "coordinator" | "member"; note?: LText }[]) => {
    if (!c) return;
    const res = update("committees", c.id, { memberRefs: refs }, L(`Updated members of “${c.name.en}”`, `تحديث أعضاء «${c.name.ar}»`));
    if (!res.ok) toast({ title: t(L("Permission denied", "الصلاحية مرفوضة")), description: t(res.error!), variant: "destructive" });
    else toast({ title: t(L("Committee members updated", "تم تحديث أعضاء اللجنة")) });
  };

  return (
    <div className="space-y-5">
      <ManageBar canManage={canManage} editMode={editMode} onToggle={setEditMode} />

      {editMode && canManage ? (
        <CrudManager entity={committeesEntity} />
      ) : !c ? (
        <EmptyState
          icon={Users}
          title={{ en: "No committees yet", ar: "لا توجد لجان بعد" }}
          sub={{ en: "Committees added from the management screen appear here immediately.", ar: "تظهر هنا فوراً اللجان المضافة من شاشة الإدارة." }}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <div className="space-y-3">
            {committees.map((cm) => (
              <button
                key={cm.id}
                onClick={() => setActiveId(cm.id)}
                className={cn(
                  "w-full rounded-xl border bg-card p-4 text-start shadow-sm transition-all",
                  cm.id === c.id ? "border-primary ring-2 ring-primary/15 -translate-y-0.5" : "border-border hover:border-primary/40"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-[13.5px] font-extrabold">
                    <Users className="size-4 text-secondary" />
                    {t(cm.name)}
                  </p>
                  <span className="text-[12px] font-extrabold text-primary tabular-nums">{cm.progress ?? 0}%</span>
                </div>
                <MiniProgress value={cm.progress ?? 0} className="mt-2.5" />
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {(cm.memberRefs?.length ?? cm.members?.length ?? 0)} {t({ en: "members", ar: "أعضاء" })} · {(cm.tasks ?? []).length} {t({ en: "tasks logged", ar: "مهمة مسجلة" })}
                </p>
                {cm.startDate || cm.endDate ? (
                  <p className="mt-1 text-[10.5px] text-muted-foreground">
                    {cm.startDate ? fmtDate(cm.startDate, lang) : "—"} → {cm.endDate ? fmtDate(cm.endDate, lang) : "—"}
                  </p>
                ) : null}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            <SectionCard
              title={c.name}
              description={c.mandate}
              action={
                <div className="flex flex-col items-end gap-1">
                  <ProgressRing value={c.progress ?? 0} size={70} stroke={8} />
                  {(c.startDate || c.endDate) && (
                    <p className="text-[10px] font-semibold text-muted-foreground">
                      {t({ en: "Term", ar: "المدة" })}: {c.startDate ?? "—"} → {c.endDate ?? "—"}
                    </p>
                  )}
                </div>
              }
            >
              {memberRefs.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border bg-background px-3.5 py-4 text-[12.5px] text-muted-foreground">
                  {t({ en: "No members assigned yet — add members from the Staff Directory below.", ar: "لا يوجد أعضاء معينون بعد — أضف الأعضاء من دليل هيئة التدريس أدناه." })}
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {memberRefs.map((m, i) => {
                    const person = staffById(m.staffId);
                    return (
                      <div key={i} className={cn("flex items-start gap-3 rounded-lg border bg-background px-3.5 py-3", m.position === "chair" ? "border-gold/50 bg-gold/[0.04]" : "border-border")}>
                        <InitialAvatar name={person?.name ?? L(m.staffId, m.staffId)} size={36} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-bold">{person ? t(person.name) : m.staffId}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {person ? `${t(rankLabels[person.rank as RankKey] ?? L("—", "—"))} · ${person.dep?.toUpperCase() ?? ""}` : ""}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <Badge className={cn("text-[9.5px] font-bold", m.position === "chair" ? "bg-gold text-primary hover:bg-gold" : m.position === "coordinator" ? "bg-secondary text-white hover:bg-secondary" : "bg-primary/10 text-primary hover:bg-primary/10")}>
                              {m.position === "chair" ? <Crown className="me-1 size-2.5" /> : null}
                              {t(POSITION_LABEL[m.position] ?? L("Member", "عضو"))}
                            </Badge>
                            {m.note ? <span className="text-[10.5px] text-muted-foreground">{t(m.note)}</span> : null}
                          </div>
                        </div>
                        {canManage && (
                          <div className="flex shrink-0 flex-col gap-1">
                            <button
                              className="rounded p-1 text-muted-foreground transition-colors hover:text-danger"
                              title={t(L("Remove member", "إزالة العضو"))}
                              onClick={() => setMemberRefs(memberRefs.filter((_, idx) => idx !== i))}
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Member assignment — from the Staff Directory (no manual re-entry) */}
              {canManage && (
                <CommitteeMemberPicker
                  staff={staff}
                  existingIds={memberRefs.map((m) => m.staffId)}
                  onAdd={(staffId, position, note) =>
                    setMemberRefs([...memberRefs, { staffId, position, note }])
                  }
                />
              )}
            </SectionCard>

            <div className="grid gap-4 lg:grid-cols-2">
              <SectionCard title={{ en: "Tasks & Responsibilities", ar: "المهام والمسؤوليات" }}>
                {(c.tasks ?? []).length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border bg-background px-3.5 py-4 text-[12.5px] text-muted-foreground">
                    {t({ en: "No tasks recorded for this committee yet.", ar: "لا توجد مهام مسجلة لهذه اللجنة بعد." })}
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {(c.tasks ?? []).map((task, i) => (
                      <li key={i} className="rounded-lg border border-border bg-background p-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-[13px] font-bold leading-snug">{t(task.title)}</p>
                          <StatusBadge status={task.status} />
                        </div>
                        <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                          {t({ en: "Owner", ar: "المسؤول" })}: {t(task.owner)} · {t({ en: "Due", ar: "الاستحقاق" })}: {fmtDate(task.due, lang)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </SectionCard>

              <SectionCard title={{ en: "Meeting Minutes", ar: "محاضر الاجتماعات" }}>
                {(c.meetings ?? []).length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border bg-background px-3.5 py-4 text-[12.5px] text-muted-foreground">
                    {t({ en: "No meetings logged for this committee yet.", ar: "لا توجد اجتماعات مسجلة لهذه اللجنة بعد." })}
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {(c.meetings ?? []).map((m, i) => (
                      <li key={i} className="rounded-lg border border-border bg-background p-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-[13px] font-bold leading-snug">{t(m.agenda)}</p>
                          <Badge variant="outline" className="shrink-0 text-[10px]">{m.minutes}</Badge>
                        </div>
                        <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                          {fmtDate(m.date, lang)} · {m.attended}/{memberRefs.length || c.members?.length || 0} {t({ en: "attended", ar: "حضور" })}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </SectionCard>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Pick a staff member from the directory, choose a position, add to the committee. */
function CommitteeMemberPicker({
  staff, existingIds, onAdd,
}: {
  staff: any[];
  existingIds: string[];
  onAdd: (staffId: string, position: "chair" | "coordinator" | "member", note?: LText) => void;
}) {
  const { t } = useLang();
  const [staffId, setStaffId] = useState("");
  const [position, setPosition] = useState<"chair" | "coordinator" | "member">("member");
  const [noteEn, setNoteEn] = useState("");
  const [noteAr, setNoteAr] = useState("");

  const available = staff.filter((s) => !existingIds.includes(s.id));
  const chosen = staff.find((s) => s.id === staffId);

  return (
    <div className="mt-4 rounded-xl border border-primary/25 bg-primary/[0.04] p-4">
      <p className="flex items-center gap-2 text-[12.5px] font-bold text-primary">
        <UserPlus className="size-4" />
        {t(L("Add a member from the Staff Directory", "إضافة عضو من دليل هيئة التدريس"))}
      </p>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
        <Select value={staffId} onValueChange={setStaffId}>
          <SelectTrigger><SelectValue placeholder={t(L("Select staff member…", "اختر عضو هيئة التدريس…"))} /></SelectTrigger>
          <SelectContent>
            {available.length === 0 ? (
              <SelectItem value="__none" disabled>{t(L("All staff are already members", "كل الأعضاء مضافون بالفعل"))}</SelectItem>
            ) : (
              available.map((s) => (
                <SelectItem key={s.id} value={s.id}>{t(s.name)} — {t(rankLabels[s.rank as RankKey] ?? L("", ""))}</SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
        <Select value={position} onValueChange={(v) => setPosition(v as "chair" | "coordinator" | "member")}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="chair">{t(L("Chairperson", "رئيس اللجنة"))}</SelectItem>
            <SelectItem value="coordinator">{t(L("Coordinator / Secretary", "منسق / أمين سر"))}</SelectItem>
            <SelectItem value="member">{t(L("Member", "عضو"))}</SelectItem>
          </SelectContent>
        </Select>
        <Button
          className="gap-1.5"
          disabled={!staffId}
          onClick={() => {
            onAdd(staffId, position, noteEn || noteAr ? { en: noteEn, ar: noteAr } : undefined);
            setStaffId(""); setPosition("member"); setNoteEn(""); setNoteAr("");
          }}
        >
          <Check className="size-4" />
          {t(L("Add to committee", "إضافة إلى اللجنة"))}
        </Button>
      </div>
      <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
        <Input value={noteEn} onChange={(e) => setNoteEn(e.target.value)} placeholder={t(L("Role / responsibilities note (English, optional)", "ملاحظة الدور (إنجليزي، اختياري)"))} dir="ltr" />
        <Input value={noteAr} onChange={(e) => setNoteAr(e.target.value)} placeholder={t(L("ملاحظة الدور (عربي، اختياري)", "ملاحظة الدور (عربي، اختياري)"))} dir="rtl" />
      </div>
      {chosen && (
        <p className="mt-2 text-[11px] text-muted-foreground">
          {t({ en: "Selected", ar: "المحدد" })}: <b>{t(chosen.name)}</b> · {chosen.email} · {t({ en: "no re-typing — record links to the directory entry.", ar: "دون إعادة إدخال — يرتبط السجل ببطاقة الدليل." })}
        </p>
      )}
    </div>
  );
}

/* ================= Continuous Improvement — fully editable SWOT ================= */

const SWOT_CATS: {
  id: "strengths" | "weaknesses" | "opportunities" | "threats";
  label: LText;
  icon: React.ElementType;
  cls: string;
}[] = [
  { id: "strengths", label: L("Strengths", "نقاط القوة"), icon: CircleCheck, cls: "border-success/30 text-success bg-success/[0.04]" },
  { id: "weaknesses", label: L("Weaknesses", "نقاط الضعف"), icon: AlertTriangle, cls: "border-danger/30 text-danger bg-danger/[0.04]" },
  { id: "opportunities", label: L("Opportunities", "الفرص"), icon: Lightbulb, cls: "border-gold/40 text-primary bg-gold/[0.05]" },
  { id: "threats", label: L("Threats", "المخاطر"), icon: Wrench, cls: "border-secondary/30 text-secondary bg-secondary/[0.04]" },
];

function ImprovementPage() {
  const { t, lang } = useLang();
  const role = useRole();
  const canManage = canAct(role ?? undefined, "edit", "swot_items");
  const [editMode, setEditMode] = useState(false);
  const { items: actions } = useCollection<CorrectiveAction>("improvement");
  const { items: swot, hardDelete: hardDeleteSwot } = useCollection("swot_items");
  const { items: goals } = useCollection<StrategicGoal>("strategic_goals");
  const [cycleFilter, setCycleFilter] = useState("__all__");
  const [dialog, setDialog] = useState<{ mode: "create" | "edit"; category: string; item?: any } | null>(null);
  const [deleting, setDeleting] = useState<any | null>(null);
  const { toast } = useToast();

  const cycles = Array.from(new Set(swot.map((x: any) => x.cycle).filter(Boolean))).sort().reverse();
  const inCycle = (x: any) => cycleFilter === "__all__" || x.cycle === cycleFilter;

  return (
    <div className="space-y-5">
      <ManageBar canManage={canManage} editMode={editMode} onToggle={setEditMode} />

      {/* Cycle filter */}
      {cycles.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <ClipboardPen className="size-4 text-muted-foreground" />
          <span className="text-[12px] font-bold text-muted-foreground">{t(L("Planning cycle:", "دورة التخطيط:"))}</span>
          {cycleFilter !== "__all__" && (
            <button onClick={() => setCycleFilter("__all__")} className="text-[12px] font-bold text-secondary hover:underline">
              {t(L("Clear filter", "مسح التصفية"))} ✕
            </button>
          )}
          {cycles.map((cy) => (
            <button
              key={String(cy)}
              onClick={() => setCycleFilter(String(cy))}
              className={cn("rounded-full border px-3 py-1 text-[11.5px] font-bold transition-colors", cycleFilter === cy ? "border-primary bg-primary text-white" : "border-border bg-card hover:border-primary/40")}
            >
              {String(cy)}
            </button>
          ))}
        </div>
      )}

      {/* SWOT quadrants */}
      <div className="grid gap-4 lg:grid-cols-2">
        {SWOT_CATS.map((cat) => {
          const rows = (swot as any[]).filter((x) => x.category === cat.id && inCycle(x)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
          return (
            <SectionCard
              key={cat.id}
              className={cn("border", cat.cls.split(" ")[0])}
              title={t(cat.label)}
              description={L(
                `${rows.length} ${t({ en: "items", ar: "عنصراً" })}${canManage ? " — add, edit or delete" : ""}`,
                `${rows.length} عنصراً`
              )}
              action={
                canManage ? (
                  <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setDialog({ mode: "create", category: cat.id })}>
                    <Plus className="size-3.5" /> {t(L("Add", "إضافة"))}
                  </Button>
                ) : undefined
              }
            >
              {rows.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border bg-background px-3.5 py-4 text-[12.5px] text-muted-foreground">
                  {t(L("No items in this category yet — use the Add button to create the first one.", "لا توجد عناصر في هذه الفئة بعد — استخدم زر الإضافة لإنشاء أول عنصر."))}
                </p>
              ) : (
                <ul className="space-y-3">
                  {rows.map((x) => (
                    <li key={x.id} className="rounded-lg border border-border bg-background p-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <p className="flex items-start gap-2 text-[13px] font-bold leading-snug">
                          <cat.icon className={cn("mt-0.5 size-4 shrink-0", cat.cls.split(" ")[1])} />
                          {t(x.title)}
                        </p>
                        <div className="flex shrink-0 items-center gap-1">
                          {x.status ? <StatusBadge status={x.status} /> : null}
                          {canManage && (
                            <>
                              <button className="rounded p-1 text-muted-foreground transition-colors hover:text-primary" title={t(L("Edit item", "تعديل العنصر"))} onClick={() => setDialog({ mode: "edit", category: cat.id, item: x })}>
                                <Pencil className="size-3.5" />
                              </button>
                              <button className="rounded p-1 text-muted-foreground transition-colors hover:text-danger" title={t(L("Delete item", "حذف العنصر"))} onClick={() => setDeleting(x)}>
                                <Trash2 className="size-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      {x.notes ? <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{t(x.notes)}</p> : null}
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                        {x.cycle ? <span className="font-bold">{x.cycle}</span> : null}
                        {x.objectiveId ? (
                          <span className="inline-flex items-center gap-1">
                            <Target className="size-3 text-primary" />
                            {t(goals.find((g) => g.id === x.objectiveId)?.title ?? L("—", "—"))}
                          </span>
                        ) : null}
                        {x.owner ? <span>{t({ en: "Owner", ar: "المسؤول" })}: <b className="text-foreground">{t(x.owner)}</b></span> : null}
                        {x.completedAt ? <span>{t({ en: "Completed", ar: "أُتم" })}: {fmtDate(x.completedAt, lang)}</span> : null}
                      </div>
                      {x.action ? (
                        <p className="mt-2 rounded-md bg-muted/50 px-2.5 py-1.5 text-[11.5px] leading-relaxed">
                          <b className="text-primary">{t({ en: "Action:", ar: "الإجراء:" })}</b> {t(x.action)}
                        </p>
                      ) : null}
                      {typeof x.progress === "number" && x.status !== "completed" ? (
                        <div className="mt-2 flex items-center gap-2">
                          <MiniProgress value={x.progress} className="flex-1" color="#17365D" />
                          <span className="text-[11px] font-bold tabular-nums">{x.progress}%</span>
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          );
        })}
      </div>

      {editMode && canManage && (
        <SectionCard title={{ en: "SWOT records manager", ar: "مدير سجلات التحليل الرباعي" }} description={L("Full table with search and filters across all four categories.", "جدول كامل ببحث وتصفية عبر الفئات الأربع.")}>
          <CrudManager entity={swotEntity} />
        </SectionCard>
      )}

      {/* SWOT add/edit dialog */}
      <Dialog open={!!dialog} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          {dialog && (
            <SwotDialog
              key={`${dialog.mode}-${dialog.item?.id ?? dialog.category}`}
              mode={dialog.mode}
              category={dialog.category as any}
              item={dialog.item}
              goals={goals}
              onClose={() => setDialog(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* SWOT delete confirm */}
      <AlertDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-danger" />
              {t(L("Delete this SWOT item?", "حذف هذا العنصر؟"))}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(deleting?.title ?? L("", ""))} — {t(L("This cannot be undone.", "لا يمكن التراجع عن هذا الإجراء."))}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t(common.cancel)}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-white hover:bg-danger/90"
              onClick={() => {
                if (deleting) {
                  const r = hardDeleteSwot("swot_items", deleting.id);
                  if (!r.ok) toast({ title: t(L("Permission denied", "الصلاحية مرفوضة")), description: t(r.error!), variant: "destructive" });
                  else toast({ title: t(L("SWOT item deleted", "تم حذف العنصر")) });
                }
                setDeleting(null);
              }}
            >
              {t(L("Delete", "حذف"))}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Corrective actions (unchanged live collection) */}
      <SectionCard
        title={{ en: "Corrective Action Plans", ar: "خطط الإجراءات التصحيحية" }}
        description={{ en: "Tracked actions with before/after impact measurement", ar: "إجراءات متابعة مع قياس الأثر قبل وبعد" }}
      >
        {actions.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title={{ en: "No corrective actions recorded", ar: "لا توجد إجراءات تصحيحية مسجلة" }}
            sub={{ en: "Actions added from the management screen appear here immediately.", ar: "تظهر هنا فوراً الإجراءات المضافة من شاشة الإدارة." }}
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {actions.map((a) => (
              <div key={a.id} className="rounded-xl border border-border bg-background p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="flex items-start gap-2 text-[13.5px] font-bold leading-snug">
                    <Wrench className="mt-0.5 size-4 shrink-0 text-secondary" />
                    {t(a.action)}
                  </p>
                  <StatusBadge status={a.status} />
                </div>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11.5px] text-muted-foreground">
                  <span>{t({ en: "Owner", ar: "المسؤول" })}: <b className="text-foreground">{t(a.owner)}</b></span>
                  <span>{t({ en: "Target", ar: "المستهدف" })}: <b className="text-foreground">{a.due}</b></span>
                </div>
                {a.impact && (
                  <div className="mt-3.5 rounded-lg bg-muted/40 p-3">
                    <p className="mb-2 text-[11px] font-bold uppercase text-muted-foreground">{t(a.impact.metric)}</p>
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <div className="mb-1 flex justify-between text-[10.5px] font-semibold">
                          <span className="text-muted-foreground">{t({ en: "Before", ar: "قبل" })}</span>
                          <span>{a.impact.before}</span>
                        </div>
                        <MiniProgress value={a.impact.before} color="#C74B50" />
                      </div>
                      <ArrowRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
                      <div className="flex-1">
                        <div className="mb-1 flex justify-between text-[10.5px] font-semibold">
                          <span className="text-muted-foreground">{t({ en: "After", ar: "بعد" })}</span>
                          <span className="text-success">{a.impact.after}</span>
                        </div>
                        <MiniProgress value={a.impact.after} color="#26966D" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title={{ en: "Improvement Tracking", ar: "متابعة التحسين" }} description={{ en: "Key quality indicators after corrective actions (semester view)", ar: "مؤشرات الجودة الرئيسية بعد الإجراءات التصحيحية (عرض فصلي)" }}>
        <div className="h-64" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={complianceTrend} margin={{ top: 12, right: 12, bottom: 4, left: -18 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDF1F6" />
              <XAxis dataKey="semester" {...axisProps} />
              <YAxis domain={[40, 100]} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number, n: string) => [`${v}%`, n]} />
              <Legend iconType="circle" iconSize={8} formatter={(v: string) => <span style={{ fontSize: 11, color: "#263445" }}>{v}</span>} />
              <Line type="monotone" dataKey="compliance" name={t({ en: "Compliance", ar: "الالتزام" })} stroke="#17365D" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="evidence" name={t({ en: "Evidence readiness", ar: "جاهزية الأدلة" })} stroke="#D5AD61" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>
      <DemoNote />
    </div>
  );
}

/** SWOT add/edit dialog — category preset, cycle, objective link, action, owner, status, progress. */
function SwotDialog({
  mode, category, item, goals, onClose,
}: {
  mode: "create" | "edit";
  category: "strengths" | "weaknesses" | "opportunities" | "threats";
  item?: any;
  goals: StrategicGoal[];
  onClose: () => void;
}) {
  const { t } = useLang();
  const { toast } = useToast();
  const { create, update } = useCollection("swot_items");
  const [draft, setDraft] = useState<Record<string, any>>(
    item ?? {
      category,
      title: { en: "", ar: "" },
      notes: { en: "", ar: "" },
      cycle: "2026/2027",
      objectiveId: "",
      action: { en: "", ar: "" },
      owner: { en: "", ar: "" },
      status: "pending",
      progress: 0,
      completedAt: "",
      order: 10,
    }
  );
  const [busy, setBusy] = useState(false);

  const set = (k: string, v: any) => setDraft((d) => ({ ...d, [k]: v }));
  const setLang = (k: string, part: "en" | "ar", v: string) => setDraft((d) => ({ ...d, [k]: { ...(d[k] ?? { en: "", ar: "" }), [part]: v } }));

  const save = () => {
    if (!draft.title?.en && !draft.title?.ar) {
      toast({ title: t(L("Title is required", "العنوان مطلوب")), variant: "destructive" });
      return;
    }
    setBusy(true);
    const patch = {
      ...draft,
      completedAt: draft.status === "completed" ? (draft.completedAt || new Date().toISOString().slice(0, 10)) : (draft.completedAt || ""),
      progress: draft.status === "completed" ? 100 : (draft.progress ?? 0),
    };
    const res = mode === "edit" && item
      ? update("swot_items", item.id, patch, L("Updated SWOT item", "تحديث عنصر التحليل الرباعي"))
      : create("swot_items", patch, L("Added SWOT item", "إضافة عنصر تحليل رباعي"));
    setBusy(false);
    if (!res.ok) {
      toast({ title: t(L("Permission denied", "الصلاحية مرفوضة")), description: t(res.error!), variant: "destructive" });
      return;
    }
    toast({ title: t(L("SWOT item saved", "تم حفظ العنصر")), description: t(L("The quadrant and dashboards reflect the change immediately.", "تعكس الأرباع ولوحات القيادة التغيير فوراً.")) });
    onClose();
  };

  const catLabel = SWOT_CATS.find((x) => x.id === draft.category)?.label ?? L("", "");

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <LayoutGrid className="size-5 text-primary" />
          {mode === "edit" ? t(L("Edit SWOT item", "تعديل عنصر التحليل")) : t(L("New SWOT item", "عنصر تحليل جديد"))}
          <Badge variant="outline" className="text-[10.5px] font-bold">{t(catLabel)}</Badge>
        </DialogTitle>
        <DialogDescription>
          {t(L("Items can be linked to strategic objectives and carry improvement actions with owners, status and progress.", "يمكن ربط العناصر بالأهداف الاستراتيجية وحمل إجراءات تحسين بمسؤولين وحالات وتقدم."))}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">{t(L("Item title", "عنوان العنصر"))} <span className="text-danger">*</span></Label>
          <Input value={draft.title?.en ?? ""} onChange={(e) => setLang("title", "en", e.target.value)} placeholder="English title" dir="ltr" />
          <Input value={draft.title?.ar ?? ""} onChange={(e) => setLang("title", "ar", e.target.value)} placeholder="العنوان بالعربية" dir="rtl" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">{t(L("SWOT category", "فئة التحليل"))}</Label>
          <Select value={draft.category} onValueChange={(v) => set("category", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {SWOT_CATS.map((x) => <SelectItem key={x.id} value={x.id}>{t(x.label)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Label className="mt-1 text-xs font-bold">{t(L("Academic year / cycle", "العام الجامعي / الدورة"))}</Label>
          <Input value={draft.cycle ?? ""} onChange={(e) => set("cycle", e.target.value)} placeholder="2026/2027" />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label className="text-xs font-bold">{t(L("Description & supporting notes", "الوصف والملاحظات الداعمة"))} <span className="text-danger">*</span></Label>
          <Textarea rows={2} value={draft.notes?.en ?? ""} onChange={(e) => setLang("notes", "en", e.target.value)} placeholder="English notes" dir="ltr" />
          <Textarea rows={2} value={draft.notes?.ar ?? ""} onChange={(e) => setLang("notes", "ar", e.target.value)} placeholder="الملاحظات بالعربية" dir="rtl" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">{t(L("Linked strategic objective", "الهدف الاستراتيجي المرتبط"))}</Label>
          <Select value={draft.objectiveId || "__none"} onValueChange={(v) => set("objectiveId", v === "__none" ? "" : v)}>
            <SelectTrigger><SelectValue placeholder={t(L("Optional", "اختياري"))} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">{t(L("Not linked", "غير مرتبط"))}</SelectItem>
              {goals.map((g) => <SelectItem key={g.id} value={g.id}>{t(g.title)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">{t(L("Implementation status", "حالة التنفيذ"))}</Label>
          <Select value={draft.status ?? "pending"} onValueChange={(v) => set("status", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">{t(L("Pending", "قيد الانتظار"))}</SelectItem>
              <SelectItem value="in_progress">{t(L("In progress", "جارٍ التنفيذ"))}</SelectItem>
              <SelectItem value="completed">{t(L("Completed", "مكتمل"))}</SelectItem>
              <SelectItem value="overdue">{t(L("Overdue", "متأخر"))}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label className="text-xs font-bold">{t(L("Proposed improvement action", "إجراء التحسين المقترح"))}</Label>
          <Input value={draft.action?.en ?? ""} onChange={(e) => setLang("action", "en", e.target.value)} placeholder="Improvement action (English)" dir="ltr" />
          <Input value={draft.action?.ar ?? ""} onChange={(e) => setLang("action", "ar", e.target.value)} placeholder="إجراء التحسين (عربي)" dir="rtl" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">{t(L("Responsible person / committee", "الشخص أو اللجنة المسؤولة"))}</Label>
          <Input value={draft.owner?.en ?? ""} onChange={(e) => setLang("owner", "en", e.target.value)} placeholder="Owner (English)" dir="ltr" />
          <Input value={draft.owner?.ar ?? ""} onChange={(e) => setLang("owner", "ar", e.target.value)} placeholder="المسؤول (عربي)" dir="rtl" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">{t(L("Progress %", "نسبة التقدم %"))}</Label>
            <Input type="number" value={draft.progress ?? 0} onChange={(e) => set("progress", Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">{t(L("Completion date", "تاريخ الإتمام"))}</Label>
            <Input type="date" value={draft.completedAt ?? ""} onChange={(e) => set("completedAt", e.target.value)} />
          </div>
        </div>
      </div>
      <DialogFooter className="gap-2">
        <Button variant="outline" onClick={onClose} className="gap-1.5">
          <X className="size-4" /> {t(common.cancel)}
        </Button>
        <Button onClick={save} disabled={busy} className="gap-1.5">
          <Check className="size-4" /> {mode === "edit" ? t(L("Save changes", "حفظ التغييرات")) : t(L("Add item", "إضافة العنصر"))}
        </Button>
      </DialogFooter>
    </>
  );
}
