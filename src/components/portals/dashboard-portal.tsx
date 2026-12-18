"use client";

/* ============================================================
 * Executive Dashboard (Dean) + switch to the role dashboards
 * ------------------------------------------------------------
 * Every figure is COMPUTED — from the live database (server
 * action, RLS-scoped to the viewer) or, in demonstration mode,
 * from the sample data in this browser. The data source is
 * stated at the top; nothing is hard-coded. Figures the viewer
 * may not see show "not available". Cards and charts link to
 * the underlying records.
 * ============================================================ */

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, BookOpen, Building2, CheckCircle2, ClipboardList, Database, FileClock, FlaskConical, GraduationCap,
  Inbox, MessageSquareWarning, RefreshCw, ShieldCheck, Target, Users, CalendarClock, ListTodo, Bell,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";
import type { PortalProps } from "@/components/platform/portal-content";
import { useUI } from "@/lib/store";
import { useLang, L, fmtDateTime, fmtNum, statusMeta, type LText, type StatusKey } from "@/lib/i18n";
import { useCollections } from "@/lib/collections";
import { DATA_MODE } from "@/lib/config";
import { computeDemoMetrics, type ExecutiveMetrics } from "@/lib/dashboard-metrics";
import { getExecutiveMetrics } from "@/server/actions/dashboard";
import { useCurrentUser, roleMeta } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, LinkButton, Tile, useGo } from "./dashboard-ui";
import { ROLE_DASHBOARDS } from "./role-dashboards";

const isLive = false;
const RANK_LABELS: Record<string, LText> = {
  professor: L("Professor", "أستاذ"), associate_professor: L("Associate Prof.", "أستاذ مشارك"),
  assistant_professor: L("Assistant Prof.", "أستاذ مساعد"), lecturer: L("Lecturer", "مدرس"),
  assistant_lecturer: L("Asst. Lecturer", "مدرس مساعد"), teaching_assistant: L("Teaching Asst.", "معيد"), other: L("Other", "أخرى"),
};

const STATUS_COLORS: Record<string, string> = {
  pending_submission: "#8a94a6", submitted: "#2f63b3", under_review: "#b7791f", revision_required: "#b42335", approved: "#1f7a55",
};

function useMetrics() {
  const data = useCollections((s) => s.data);
  const [live, setLive] = useState<ExecutiveMetrics | null>(null);
  const [loading, setLoading] = useState(isLive);
  const load = () => {
    if (!isLive) return;
    setLoading(true);
    void getExecutiveMetrics().then((m) => { setLive(m); setLoading(false); });
  };
  useEffect(load, []);
  const demo = useMemo(() => (isLive ? null : computeDemoMetrics(data)), [data]);
  return { metrics: isLive ? live : demo, loading, reload: load };
}

/** /portal/dashboard/<page>: the executive dashboard or a role dashboard. */
export function DashboardPortal({ page }: PortalProps) {
  const Role = ROLE_DASHBOARDS[page];
  if (Role) return <Role />;
  return <ExecutiveDashboard />;
}

function ExecutiveDashboard() {
  const { t, lang } = useLang();
  const navigate = useUI((s) => s.navigate);
  const go = useGo();
  const user = useCurrentUser();
  const { metrics: m, loading, reload } = useMetrics();
  const na = t(L("Not available", "غير متاح"));
  const n = (v: number | null | undefined) => (v === null || v === undefined ? "—" : fmtNum(v, lang));

  if (loading || !m) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-20 w-full" />
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const q = m.quality;
  const readiness = q.total ? Math.round((q.evidence.approved / q.total) * 100) : null;
  const pendingReviews = q.evidence.submitted + q.evidence.under_review;
  const standardsChart = q.byStandard.filter((s) => s.total > 0).map((s) => ({
    id: s.id, code: s.code, title: t(s.title), pct: Math.round((s.approved / s.total) * 100), approved: s.approved, total: s.total,
  }));
  const kpis = [...m.strategy.kpis].sort((a, b) => (a.progress ?? -1) - (b.progress ?? -1));

  return (
    <div className="space-y-6">
      {/* Header + data source */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-brand">{t(L("Executive overview", "نظرة تنفيذية"))}</p>
          <h1 className="mt-1 font-display text-[1.75rem] font-semibold text-brand-ink">{t(L("Dean's Dashboard", "لوحة العميد"))}</h1>
          <p className="mt-1 text-[13.5px] text-muted-foreground">
            {user ? `${t(user.name)} · ${t(roleMeta[user.role]?.label)}` : ""}
          </p>
        </div>
        <div className={cn("flex items-center gap-3 rounded-lg border px-4 py-2.5 text-[12.5px]",
          m.source === "live" ? "border-success/30 bg-success/5 text-success" : "border-warning/40 bg-warning/10 text-warning")}>
          {m.source === "live" ? <Database className="size-4" aria-hidden /> : <FlaskConical className="size-4" aria-hidden />}
          <span className="font-semibold">
            {m.source === "live"
              ? t(L(`Live database · ${fmtDateTime(m.generatedAt, "en")}`, `قاعدة البيانات الفعلية · ${fmtDateTime(m.generatedAt, "ar")}`))
              : t(L("Demonstration data — sample figures, not institutional statistics", "بيانات تجريبية — أرقام نموذجية وليست إحصاءات مؤسسية"))}
          </span>
          {m.source === "live" && (
            <button type="button" onClick={reload} className="rounded p-1 hover:bg-success/10" aria-label={t(L("Refresh", "تحديث"))}>
              <RefreshCw className="size-3.5" aria-hidden />
            </button>
          )}
        </div>
      </div>

      {/* Pending approvals & institutional alerts (computed, each links to its queue) */}
      <section className="rounded-lg border border-border bg-card" data-testid="executive-alerts" aria-labelledby="alerts-title">
        <header className="flex items-center gap-2 border-b border-border px-5 py-3">
          <AlertTriangle className="size-4 text-cta" aria-hidden />
          <h2 id="alerts-title" className="text-[15px] font-semibold text-brand-ink">{t(L("Pending approvals & alerts", "اعتمادات معلقة وتنبيهات"))}</h2>
        </header>
        {(() => {
          const alerts = [
            { key: "content", n: m.operations.pendingContent, label: L("content items await your approval", "عنصر محتوى بانتظار اعتمادك"), go: go("college", "cms") },
            { key: "reviews", n: pendingReviews, label: L("evidence items await review", "دليل بانتظار المراجعة"), go: go("quality", "review") },
            { key: "revision", n: q.evidence.revision_required, label: L("evidence items returned for revision", "دليل أُعيد للتعديل"), go: go("quality", "review") },
            { key: "capa", n: q.overdueActions, label: L("corrective actions are overdue", "إجراء تصحيحي متأخر"), go: go("quality", "improvement") },
            { key: "initiatives", n: m.strategy.delayedInitiatives ?? 0, label: L("strategic initiatives delayed or at risk", "مبادرة استراتيجية متأخرة أو معرضة للخطر"), go: go("quality", "strategic") },
            { key: "requests", n: m.operations.openRequests, label: L("requests are open", "طلب مفتوح"), go: go("forms", "requests") },
          ].filter((a) => a.n > 0);
          return alerts.length === 0 ? (
            <p className="px-5 py-4 text-[13px] text-muted-foreground">{t(L("No pending approvals or alerts.", "لا توجد اعتمادات معلقة أو تنبيهات."))}</p>
          ) : (
            <ul className="grid sm:grid-cols-2 xl:grid-cols-3">
              {alerts.map((a) => (
                <li key={a.key} className="border-b border-border last:border-b-0 sm:border-e">
                  <button type="button" onClick={a.go} className="flex w-full items-center gap-3 px-5 py-3 text-start text-[13.5px] hover:bg-brand-soft">
                    <span className="min-w-[2.25rem] rounded-md bg-cta/10 px-2 py-0.5 text-center font-semibold text-cta">{fmtNum(a.n, lang)}</span>
                    <span className="text-ink">{t(a.label)}</span>
                  </button>
                </li>
              ))}
            </ul>
          );
        })()}
      </section>

      {/* Academic & headline tiles */}
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Tile icon={GraduationCap} label={t(L("Students", "الطلاب"))} value={m.academic.students === null ? "—" : n(m.academic.students)}
          hint={m.academic.students === null ? na : undefined} onClick={go("students", "advising")} />
        <Tile icon={Users} label={t(L("Academic staff", "أعضاء هيئة التدريس"))} value={n(m.academic.staff)} onClick={go("staff", "directory")} />
        <Tile icon={Building2} label={t(L("Departments", "الأقسام"))} value={n(m.academic.departments)} onClick={go("college", "cms", { section: "departments" })} />
        <Tile icon={BookOpen} label={t(L("Programmes", "البرامج"))} value={n(m.academic.programs)} onClick={go("college", "cms", { section: "programs" })} />
        <Tile icon={ShieldCheck} label={t(L("Evidence readiness", "جاهزية الأدلة"))} value={readiness === null ? "—" : `${readiness}%`}
          hint={q.available ? t(L(`${q.evidence.approved} of ${q.total} approved`, `${q.evidence.approved} من ${q.total} معتمدة`)) : na}
          onClick={go("quality", "review")} />
        <Tile icon={Target} label={t(L("KPI progress", "تقدم المؤشرات"))} value={m.strategy.avgProgress === null ? "—" : `${m.strategy.avgProgress}%`}
          hint={t(L(`${m.strategy.kpis.length} indicators`, `${m.strategy.kpis.length} مؤشراً`))} onClick={go("quality", "kpis")} />
      </div>

      {/* Quality assurance */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card title={t(L("Evidence by review status", "الأدلة حسب حالة المراجعة"))}
          subtitle={t(L(`${q.total} evidence items`, `${q.total} عنصر دليل`))}
          action={<LinkButton onClick={go("quality", "review")}>{t(L("Open review", "فتح المراجعة"))}</LinkButton>}>
          {q.total === 0 ? (
            <p className="text-[13px] text-muted-foreground">{q.available ? t(L("No evidence recorded yet.", "لم تُسجَّل أدلة بعد.")) : na}</p>
          ) : (
            <>
              <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded" role="img"
                aria-label={(Object.keys(q.evidence) as (keyof typeof q.evidence)[]).map((s) => `${t(statusMeta[s as StatusKey].label)} ${q.evidence[s]}`).join(", ")}>
                {(Object.keys(q.evidence) as (keyof typeof q.evidence)[]).filter((s) => q.evidence[s] > 0).map((s) => (
                  <span key={s} style={{ width: `${(q.evidence[s] / q.total) * 100}%`, background: STATUS_COLORS[s] }} title={`${t(statusMeta[s as StatusKey].label)}: ${q.evidence[s]}`} />
                ))}
              </div>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {(Object.keys(q.evidence) as (keyof typeof q.evidence)[]).map((s) => (
                  <li key={s}>
                    <button type="button" onClick={go("quality", "review")} className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-[13px] hover:bg-muted">
                      <span className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: STATUS_COLORS[s] }} aria-hidden />{t(statusMeta[s as StatusKey].label)}</span>
                      <span className="font-semibold text-brand-ink">{q.evidence[s]}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 text-[13px] sm:grid-cols-4">
            {[
              { icon: FileClock, label: L("Pending reviews", "مراجعات معلقة"), value: pendingReviews },
              { icon: MessageSquareWarning, label: L("Revision required", "تتطلب تعديلاً"), value: q.evidence.revision_required },
              { icon: ClipboardList, label: L("Criteria without evidence", "بنود بلا أدلة"), value: q.criteriaWithoutEvidence },
              { icon: CheckCircle2, label: L("Open corrective actions", "إجراءات تصحيحية مفتوحة"), value: q.openActions, extra: q.overdueActions },
            ].map((x) => (
              <div key={x.label.en}>
                <dt className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground"><x.icon className="size-3.5" aria-hidden />{t(x.label)}</dt>
                <dd className="mt-0.5 text-lg font-semibold text-brand-ink">{x.value}
                  {x.extra ? <span className="ms-1.5 text-[11.5px] font-semibold text-danger">{t(L(`${x.extra} overdue`, `${x.extra} متأخر`))}</span> : null}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card title={t(L("Approved evidence by standard", "الأدلة المعتمدة حسب المعيار"))}
          subtitle={t(L("Share of each standard's evidence that is approved", "نسبة الأدلة المعتمدة لكل معيار"))}
          action={<LinkButton onClick={go("quality", "standards")}>{t(L("Standards", "المعايير"))}</LinkButton>}>
          {standardsChart.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">{t(L("No evidence linked to standards yet.", "لا توجد أدلة مرتبطة بالمعايير بعد."))}</p>
          ) : (
            <div className="h-64" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={standardsChart} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke="var(--line)" vertical={false} />
                  <XAxis dataKey="code" tick={{ fontSize: 11, fill: "var(--ink-soft)" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "var(--ink-soft)" }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip cursor={{ fill: "var(--muted)" }} formatter={(v, _n, p) => [`${v}% (${p.payload.approved}/${p.payload.total})`, p.payload.title]} />
                  <Bar isAnimationActive={false} dataKey="pct" radius={[4, 4, 0, 0]} maxBarSize={28} onClick={(d) => navigate("quality", "standards", { std: String((d as { id?: string }).id ?? "") })} className="cursor-pointer">
                    {standardsChart.map((s) => <Cell key={s.id} fill="var(--chart-1)" />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Strategy + research */}
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={t(L("Strategic KPIs — lowest progress first", "المؤشرات الاستراتيجية — الأقل تقدماً أولاً"))}
          subtitle={t(L("Progress = (latest actual − baseline) ÷ (target − baseline)", "التقدم = (آخر قيمة − الأساس) ÷ (المستهدف − الأساس)"))}
          action={<LinkButton onClick={go("quality", "kpis")}>{t(L("All KPIs", "كل المؤشرات"))}</LinkButton>}>
          {kpis.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">{t(L("No KPIs defined.", "لا توجد مؤشرات معرّفة."))}</p>
          ) : (
            <ul className="space-y-3">
              {kpis.slice(0, 7).map((k) => (
                <li key={k.code}>
                  <div className="flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="min-w-0 truncate"><span className="font-semibold text-brand">{k.code}</span> · {t(k.name)}</span>
                    <span className="shrink-0 font-semibold text-brand-ink">{k.progress === null ? "—" : `${k.progress}%`}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full" style={{ width: `${k.progress ?? 0}%`, background: (k.progress ?? 0) >= 60 ? "var(--chart-1)" : "var(--chart-2)" }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          {m.strategy.delayedInitiatives !== null && (
            <p className="mt-4 text-[12.5px] text-muted-foreground">{t(L(`${m.strategy.delayedInitiatives} initiatives delayed or at risk`, `${m.strategy.delayedInitiatives} مبادرة متأخرة أو معرضة للخطر`))}</p>
          )}
        </Card>

        <Card title={t(L("Research publications by year", "المنشورات البحثية حسب السنة"))}
          subtitle={t(L(`${m.research.publications} publications · ${m.research.projects} research projects`, `${m.research.publications} منشوراً · ${m.research.projects} مشروعاً بحثياً`))}
          action={<LinkButton onClick={go("research", "publications")}>{t(L("Research", "البحث"))}</LinkButton>}>
          {m.research.byYear.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">{t(L("No publications recorded.", "لا توجد منشورات مسجلة."))}</p>
          ) : (
            <div className="h-60" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={m.research.byYear} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="var(--line)" vertical={false} />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: "var(--ink-soft)" }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--ink-soft)" }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "var(--muted)" }} formatter={(v) => [v, t(L("Publications", "منشورات"))]} />
                  <Bar isAnimationActive={false} dataKey="count" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Staff + operations */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card title={t(L("Academic staff", "أعضاء هيئة التدريس"))} subtitle={t(L("By department and by rank", "حسب القسم والدرجة"))}
          action={<LinkButton onClick={go("staff", "directory")}>{t(L("Directory", "الدليل"))}</LinkButton>}>
          <div className="grid gap-6 sm:grid-cols-2">
            <ul className="space-y-2.5">
              {m.academic.staffByDepartment.map((d) => (
                <li key={d.label.en} className="text-[13px]">
                  <div className="flex justify-between"><span>{t(d.label)}</span><span className="font-semibold text-brand-ink">{d.value}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-[var(--chart-1)]" style={{ width: `${m.academic.staff ? (d.value / m.academic.staff) * 100 : 0}%` }} /></div>
                </li>
              ))}
            </ul>
            <ul className="space-y-2.5">
              {m.academic.staffByRank.map((r) => (
                <li key={r.key} className="flex justify-between border-b border-border pb-2 text-[13px] last:border-0">
                  <span>{t(RANK_LABELS[r.key] ?? RANK_LABELS.other)}</span><span className="font-semibold text-brand-ink">{r.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card title={t(L("Operations", "العمليات"))} subtitle={t(L("Items waiting for action", "عناصر بانتظار إجراء"))}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Inbox, label: L("Content awaiting approval", "محتوى بانتظار الاعتماد"), value: m.operations.pendingContent, go: go("college", "cms") },
              { icon: ClipboardList, label: L("Open requests", "طلبات مفتوحة"), value: m.operations.openRequests, go: go("forms", "requests") },
              { icon: MessageSquareWarning, label: L("Complaints & tickets", "الشكاوى والطلبات"), value: m.operations.openTickets, go: go("students", "requests") },
              { icon: CalendarClock, label: L("Upcoming meetings", "اجتماعات قادمة"), value: m.operations.upcomingMeetings },
              { icon: ListTodo, label: L("Open tasks", "مهام مفتوحة"), value: m.operations.openTasks },
              { icon: Bell, label: L("Unread notifications", "إشعارات غير مقروءة"), value: m.operations.unreadNotifications },
            ].map((x) => (
              <button key={x.label.en} type="button" onClick={x.go} disabled={!x.go}
                className="rounded-md border border-border p-3 text-start transition-colors enabled:hover:border-brand/30 enabled:hover:bg-brand-soft disabled:cursor-default">
                <span className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground"><x.icon className="size-3.5" aria-hidden />{t(x.label)}</span>
                <span className="mt-1 block text-xl font-semibold text-brand-ink">{x.value === null ? "—" : x.value}</span>
                {x.value === null && <span className="text-[11px] text-muted-foreground">{m.source === "demo" ? t(L("Live mode only", "في الوضع الفعلي فقط")) : na}</span>}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
