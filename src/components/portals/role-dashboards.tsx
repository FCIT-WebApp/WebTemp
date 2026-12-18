"use client";

/* ============================================================================
 * Role dashboards (V3.1). Each workspace gets its own landing page, built
 * from records the viewer may actually read:
 *   live  → collections loaded through server actions with the user's own
 *           session (PostgreSQL RLS decides what is returned),
 *   demo  → the labelled sample data in this browser.
 * Figures owned by systems that are not integrated (SIS grades, course
 * registration) are reported as not available — never estimated.
 * The server route guard decides who may open each dashboard.
 * ==========================================================================*/

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, BookOpen, CalendarClock, CheckCircle2, ClipboardCheck, ClipboardList, FileClock, FileText,
  FlaskConical, GraduationCap, Inbox, ListTodo, MessageSquareWarning, Target, Users, UserX, ShieldCheck, ExternalLink,
} from "lucide-react";
import { useUI } from "@/lib/store";
import { useLang, L, fmtDate, fmtDateTime, fmtNum, type LText } from "@/lib/i18n";
import { useCollection, useCollections } from "@/lib/collections";
import { useCurrentUser, useSession, roleMeta, canOpenPage } from "@/lib/rbac";
import { DEMO_NOTIFICATIONS } from "@/lib/data/demo-notifications";
import { listMyNotifications, type NotificationItem } from "@/server/actions/notifications";
import { EXTERNAL_SYSTEMS } from "@/lib/nav";
import { departmentName } from "@/lib/workspace-label";
import { computeDemoMetrics, type ExecutiveMetrics } from "@/lib/dashboard-metrics";
import { getExecutiveMetrics } from "@/server/actions/dashboard";
import {
  Card, DashHeader, Empty, LinkButton, Loading, NotIntegrated, RowList, Tile, dueLabel, inDays, useGo, isLiveMode, isOpenTask, isOverdue, text,
  type RowItem,
} from "./dashboard-ui";

/* ---------------------------------------------------------------------------
 * Shared hooks
 * -------------------------------------------------------------------------*/

function useMe() {
  const user = useCurrentUser();
  const ws = useSession((s) => s.workspace);
  return { me: user, ws, deptId: ws?.departmentId ?? user?.departmentId ?? null };
}

/** Same aggregate as the executive dashboard (RLS-scoped in live mode). */
function useMetrics() {
  const data = useCollections((s) => s.data);
  const [live, setLive] = useState<ExecutiveMetrics | null>(null);
  useEffect(() => { if (isLiveMode) void getExecutiveMetrics().then(setLive); }, []);
  const demo = useMemo(() => (isLiveMode ? null : computeDemoMetrics(data)), [data]);
  return isLiveMode ? live : demo;
}

type Notice = { id: string; title: LText; at: string | null; read: boolean };

function useNotifications(): Notice[] | null {
  const wsKey = useSession((s) => s.workspace?.key);
  const demo = useMemo<Notice[]>(() => (isLiveMode || !wsKey ? [] :
    DEMO_NOTIFICATIONS.filter((n) => !n.page || canOpenPage(n.portal, n.page)).map((n) => ({ id: n.id, title: n.title, at: null, read: false }))), [wsKey]);
  const [live, setLive] = useState<Notice[] | null>(null);
  useEffect(() => {
    if (!isLiveMode) return;
    void listMyNotifications().then((xs: NotificationItem[]) =>
      setLive(xs.map((n) => ({ id: String(n.id), title: { en: n.title_en, ar: n.title_ar }, at: n.created_at, read: !!n.read_at }))));
  }, []);
  return isLiveMode ? live : demo;
}

const n = (v: number | null | undefined, lang: "en" | "ar") => (v === null || v === undefined ? "—" : fmtNum(v, lang));

/* ---------------------------------------------------------------------------
 * Reusable sections
 * -------------------------------------------------------------------------*/

function TasksCard({ tasks, title }: { tasks: any[]; title?: LText }) {
  const { t, lang } = useLang();
  const rows: RowItem[] = tasks
    .filter((x) => isOpenTask(x.status))
    .sort((a, b) => String(a.dueOn ?? "9999").localeCompare(String(b.dueOn ?? "9999")))
    .map((x) => ({
      id: x.id, title: text(x.title, lang), status: x.status,
      meta: [isOverdue(x.dueOn) ? t(L("Overdue", "متأخرة")) : "", dueLabel(x.dueOn, lang)].filter(Boolean).join(" · "),
      alert: isOverdue(x.dueOn),
    }));
  return (
    <Card title={t(title ?? L("My tasks", "مهامي"))} subtitle={t(L(`${rows.length} open`, `${rows.length} مفتوحة`))} testId="tasks-card">
      <RowList items={rows} empty={t(L("No open tasks.", "لا توجد مهام مفتوحة."))} />
    </Card>
  );
}

function MeetingsCard({ meetings }: { meetings: any[] }) {
  const { t, lang } = useLang();
  const now = new Date().toISOString();
  const rows: RowItem[] = meetings
    .filter((m) => m.status === "scheduled" && String(m.scheduledAt) >= now)
    .sort((a, b) => String(a.scheduledAt).localeCompare(String(b.scheduledAt)))
    .map((m) => ({ id: m.id, title: text(m.title, lang), meta: [fmtDateTime(m.scheduledAt, lang), m.location].filter(Boolean).join(" · "), status: m.status }));
  return (
    <Card title={t(L("Upcoming meetings", "الاجتماعات القادمة"))} testId="meetings-card">
      <RowList items={rows} empty={t(L("No upcoming meetings.", "لا توجد اجتماعات قادمة."))} />
    </Card>
  );
}

function DocumentsCard({ documents }: { documents: any[] }) {
  const { t, lang } = useLang();
  const rows: RowItem[] = [...documents]
    .sort((a, b) => String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? "")))
    .map((d) => ({ id: d.id, title: text(d.title, lang), meta: [d.category, d.version ? `v${d.version}` : ""].filter(Boolean).join(" · "), status: d.status }));
  return (
    <Card title={t(L("Documents", "الوثائق"))} subtitle={t(L("Most recently updated", "الأحدث تحديثاً"))} testId="documents-card">
      <RowList items={rows} empty={t(L("No documents available to you.", "لا توجد وثائق متاحة لك."))} />
    </Card>
  );
}

function NotificationsCard() {
  const { t, lang } = useLang();
  const items = useNotifications();
  const unread = items?.filter((x) => !x.read).length ?? null;
  return (
    <Card title={t(L("Notifications", "الإشعارات"))} subtitle={unread === null ? undefined : t(L(`${unread} unread`, `${unread} غير مقروءة`))} testId="notifications-card">
      {items === null ? <Loading /> : (
        <RowList items={items.map((x) => ({ id: x.id, title: t(x.title), meta: x.at ? fmtDateTime(x.at, lang) : undefined, status: x.read ? null : "open" }))}
          empty={t(L("No notifications.", "لا توجد إشعارات."))} max={5} />
      )}
    </Card>
  );
}

function EvidenceStatusBar({ items }: { items: any[] }) {
  const { t } = useLang();
  const order = ["approved", "under_review", "submitted", "revision_required", "pending_submission"] as const;
  const color: Record<string, string> = {
    approved: "var(--chart-1)", under_review: "var(--chart-4)", submitted: "var(--chart-3)", revision_required: "var(--chart-2)", pending_submission: "var(--line)",
  };
  const label: Record<string, LText> = {
    approved: L("Approved", "معتمد"), under_review: L("Under review", "قيد المراجعة"), submitted: L("Submitted", "مقدَّم"),
    revision_required: L("Revision required", "يتطلب تعديلاً"), pending_submission: L("Pending submission", "بانتظار التقديم"),
  };
  const total = items.length;
  if (!total) return <Empty>{t(L("No evidence in this scope yet.", "لا توجد أدلة في هذا النطاق بعد."))}</Empty>;
  const count = (s: string) => items.filter((e) => e.status === s).length;
  return (
    <div>
      <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded" role="img"
        aria-label={order.map((s) => `${t(label[s])} ${count(s)}`).join(", ")}>
        {order.filter((s) => count(s) > 0).map((s) => (
          <span key={s} style={{ width: `${(count(s) / total) * 100}%`, background: color[s] }} />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12.5px] sm:grid-cols-3">
        {order.map((s) => (
          <li key={s} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: color[s] }} aria-hidden />{t(label[s])}</span>
            <span className="font-semibold text-brand-ink">{count(s)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function kpiProgress(k: any): number | null {
  const last = (k.measurements ?? []).at(-1);
  if (!last || k.target === k.baseline || k.target === undefined) return null;
  return Math.max(0, Math.min(100, Math.round((100 * (Number(last.actual) - Number(k.baseline))) / (Number(k.target) - Number(k.baseline)))));
}

function KpiCard({ kpis }: { kpis: any[] }) {
  const { t, lang } = useLang();
  const go = useGo();
  const rows = kpis.map((k) => ({ code: k.code, name: text(k.name, lang), p: kpiProgress(k) })).sort((a, b) => (a.p ?? -1) - (b.p ?? -1));
  return (
    <Card title={t(L("Strategic KPIs — lowest progress first", "المؤشرات الاستراتيجية — الأقل تقدماً أولاً"))}
      action={canOpenPage("quality", "kpis") ? <LinkButton onClick={go("quality", "kpis")}>{t(L("All KPIs", "كل المؤشرات"))}</LinkButton> : undefined}>
      {rows.length === 0 ? <Empty>{t(L("No KPIs in your scope.", "لا توجد مؤشرات في نطاقك."))}</Empty> : (
        <ul className="space-y-3">
          {rows.slice(0, 6).map((k) => (
            <li key={k.code}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="min-w-0 truncate"><span className="font-semibold text-brand">{k.code}</span> · {k.name}</span>
                <span className="shrink-0 font-semibold text-brand-ink">{k.p === null ? "—" : `${k.p}%`}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-[var(--chart-1)]" style={{ width: `${k.p ?? 0}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* ---------------------------------------------------------------------------
 * Vice Dean — academic & student affairs
 * -------------------------------------------------------------------------*/

export function AcademicDashboard() {
  const { t, lang } = useLang();
  const go = useGo();
  const { me } = useMe();
  const m = useMetrics();
  const programs = useCollection("programs");
  const plans = useCollection("study_plans");
  const courses = useCollection("courses");
  const sreq = useCollection("service_requests");
  const internships = useCollection("internships");
  const openReq = sreq.items.filter((r: any) => !["approved", "resolved", "closed", "rejected", "completed"].includes(r.status));

  return (
    <div className="space-y-6">
      <DashHeader eyebrow={L("Academic & student affairs", "الشؤون الأكاديمية وشؤون الطلاب")} title={L("Academic Affairs Dashboard", "لوحة الشؤون الأكاديمية")}
        subtitle={me ? `${t(me.name)} · ${t(roleMeta[me.role]?.label)}` : undefined} testId="dashboard-title" />
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Tile icon={GraduationCap} label={t(L("Students", "الطلاب"))} value={n(m?.academic.students, lang)} hint={m?.academic.students == null ? t(L("Live database only", "من قاعدة البيانات الفعلية فقط")) : undefined} />
        <Tile icon={BookOpen} label={t(L("Programmes", "البرامج"))} value={n(programs.items.length, lang)} onClick={go("college", "programs")} />
        <Tile icon={ClipboardList} label={t(L("Study plans", "الخطط الدراسية"))} value={n(plans.items.length, lang)} onClick={go("regulations", "plans")} />
        <Tile icon={FileText} label={t(L("Catalogue courses", "مقررات الدليل"))} value={n(courses.items.length, lang)} onClick={go("regulations", "catalog")} />
        <Tile icon={Inbox} label={t(L("Open student requests", "طلبات طلابية مفتوحة"))} value={n(openReq.length, lang)} onClick={go("students", "requests")} tone={openReq.length ? "alert" : undefined} />
        <Tile icon={FlaskConical} label={t(L("Research projects", "مشروعات بحثية"))} value={n(m?.research.projects, lang)} onClick={go("research", "projects")} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={t(L("Academic programmes", "البرامج الأكاديمية"))} action={<LinkButton onClick={go("college", "programs")}>{t(L("Programmes", "البرامج"))}</LinkButton>}>
          <RowList items={programs.items.map((p: any) => ({ id: p.id, title: text(p.name, lang), meta: [p.credits ? `${p.credits} ${t(L("credit hours", "ساعة معتمدة"))}` : "", text(p.language, lang)].filter(Boolean).join(" · "), status: p.status }))}
            empty={t(L("No programmes recorded.", "لا توجد برامج مسجلة."))} />
        </Card>
        <Card title={t(L("Student service requests", "طلبات الخدمات الطلابية"))} subtitle={t(L("Open requests, newest first", "الطلبات المفتوحة، الأحدث أولاً"))}
          action={<LinkButton onClick={go("students", "requests")}>{t(L("Queue", "قائمة الطلبات"))}</LinkButton>}>
          <RowList items={openReq.map((r: any) => ({ id: r.id, title: text(r.title, lang), meta: [text(r.type, lang), r.date ? fmtDate(r.date, lang) : ""].filter(Boolean).join(" · "), status: r.status }))}
            empty={t(L("No open student requests.", "لا توجد طلبات طلابية مفتوحة."))} />
        </Card>
        <Card title={t(L("Student performance & warnings", "أداء الطلاب والإنذارات"))}>
          <NotIntegrated what={L("Grades, GPA and academic warnings", "الدرجات والمعدلات والإنذارات الأكاديمية")} system={L("official Student Information System (SIS)", "نظام معلومات الطلاب الرسمي (SIS)")} />
        </Card>
        <Card title={t(L("Internships", "التدريب الميداني"))} action={<LinkButton onClick={go("students", "internships")}>{t(L("Internships", "التدريب"))}</LinkButton>}>
          <RowList items={internships.items.map((x: any) => ({ id: x.id, title: text(x.company ?? x.title, lang), meta: text(x.student ?? x.track, lang), status: x.status }))}
            empty={t(L("No internships recorded.", "لا توجد بيانات تدريب."))} max={5} />
        </Card>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Faculty Administrator
 * -------------------------------------------------------------------------*/

const CMS_KEYS = ["news", "events", "announcements", "pages"] as const;

export function AdministrationDashboard() {
  const { t, lang } = useLang();
  const go = useGo();
  const { me } = useMe();
  const users = useCollection("users");
  const news = useCollection("news");
  const events = useCollection("events");
  const announcements = useCollection("announcements");
  const pages = useCollection("pages");
  const tickets = useCollection("tickets");
  const meetings = useCollection("meetings");
  const documents = useCollection("documents");
  const tasks = useCollection("tasks");

  const cms = [news, events, announcements, pages].flatMap((c, i) => c.items.map((x: any) => ({ ...x, _kind: CMS_KEYS[i] })));
  const inReview = cms.filter((x) => x.status === "under_review");
  const drafts = cms.filter((x) => x.status === "draft");
  const openTickets = tickets.items.filter((x: any) => !["resolved", "closed", "rejected"].includes(x.status));
  const inactive = users.items.filter((u: any) => u.status === "inactive");
  const roleCounts = new Map<string, number>();
  for (const u of users.items as any[]) if (u.role) roleCounts.set(u.role, (roleCounts.get(u.role) ?? 0) + 1);
  const noRole = users.items.filter((u: any) => !u.role).length;
  const upcoming = meetings.items.filter((m: any) => m.status === "scheduled" && String(m.scheduledAt) >= new Date().toISOString());

  return (
    <div className="space-y-6">
      <DashHeader eyebrow={L("Faculty administration", "الشؤون الإدارية للكلية")} title={L("Administrative Dashboard", "لوحة الشؤون الإدارية")}
        subtitle={me ? `${t(me.name)} · ${t(roleMeta[me.role]?.label)}` : undefined} testId="dashboard-title" />
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Tile icon={Users} label={t(L("Accounts", "الحسابات"))} value={n(users.items.length, lang)} onClick={go("admin", "users")} />
        <Tile icon={UserX} label={t(L("Inactive / no role", "موقوفة / بلا دور"))} value={`${inactive.length} / ${noRole}`} onClick={go("admin", "users")} tone={noRole ? "alert" : undefined} />
        <Tile icon={FileClock} label={t(L("Content in review", "محتوى قيد المراجعة"))} value={n(inReview.length, lang)} onClick={go("college", "cms")} />
        <Tile icon={MessageSquareWarning} label={t(L("Open tickets", "طلبات وشكاوى مفتوحة"))} value={n(openTickets.length, lang)} tone={openTickets.length ? "alert" : undefined} />
        <Tile icon={CalendarClock} label={t(L("Upcoming meetings", "اجتماعات قادمة"))} value={n(upcoming.length, lang)} />
        <Tile icon={ListTodo} label={t(L("Open tasks", "مهام مفتوحة"))} value={n(tasks.items.filter((x: any) => isOpenTask(x.status)).length, lang)} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={t(L("Website content workflow", "سير عمل محتوى الموقع"))} subtitle={t(L(`${inReview.length} awaiting review · ${drafts.length} drafts`, `${inReview.length} بانتظار المراجعة · ${drafts.length} مسودة`))}
          action={<LinkButton onClick={go("college", "cms")}>{t(L("Content management", "إدارة المحتوى"))}</LinkButton>} testId="content-queue">
          <RowList items={[...inReview, ...drafts].map((x) => ({ id: `${x._kind}-${x.id}`, title: text(x.title, lang), meta: x._kind, status: x.status, onOpen: go("college", "cms", { section: x._kind }) }))}
            empty={t(L("Nothing is waiting in the content workflow.", "لا يوجد محتوى بانتظار الإجراء."))} />
        </Card>
        <Card title={t(L("Complaints, requests & suggestions", "الشكاوى والطلبات والمقترحات"))}>
          <RowList items={openTickets.map((x: any) => ({ id: x.id, title: x.subject, meta: [x.reference, x.createdAt ? fmtDate(x.createdAt, lang) : ""].filter(Boolean).join(" · "), status: x.status, alert: x.priority === "urgent" || x.priority === "high" }))}
            empty={t(L("No open tickets.", "لا توجد طلبات مفتوحة."))} />
        </Card>
        <Card title={t(L("Accounts by role", "الحسابات حسب الدور"))} action={<LinkButton onClick={go("admin", "users")}>{t(L("Users & roles", "المستخدمون والأدوار"))}</LinkButton>}>
          {users.items.length === 0 ? <Empty>{t(L("No accounts visible to you.", "لا توجد حسابات مرئية لك."))}</Empty> : (
            <ul className="grid gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-2">
              {[...roleCounts.entries()].sort((a, b) => b[1] - a[1]).map(([role, c]) => (
                <li key={role} className="flex justify-between border-b border-border py-1"><span>{t(roleMeta[role as keyof typeof roleMeta]?.label ?? L(role, role))}</span><span className="font-semibold text-brand-ink">{c}</span></li>
              ))}
            </ul>
          )}
        </Card>
        <MeetingsCard meetings={meetings.items} />
        <DocumentsCard documents={documents.items} />
        <NotificationsCard />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Quality Manager
 * -------------------------------------------------------------------------*/

export function QualityManagementDashboard() {
  const { t, lang } = useLang();
  const go = useGo();
  const { me } = useMe();
  const m = useMetrics();
  const evidence = useCollection("evidence");
  const criteria = useCollection("criteria");
  const standards = useCollection("standards");
  const audits = useCollection("internal_audits");
  const reports = useCollection("quality_reports");
  const kpis = useCollection("kpis");

  const ev = evidence.items as any[];
  const pending = ev.filter((e) => e.status === "submitted" || e.status === "under_review")
    .sort((a, b) => String(a.submittedAt ?? a.updatedAt ?? "").localeCompare(String(b.submittedAt ?? b.updatedAt ?? "")));
  const covered = new Set(ev.map((e) => e.criterionId).filter(Boolean));
  const missing = (criteria.items as any[]).filter((c) => !covered.has(c.id));
  const approved = ev.filter((e) => e.status === "approved").length;
  const overdue = ev.filter((e) => e.status !== "approved" && isOverdue(e.dueOn));
  const byStandard = (standards.items as any[]).map((s) => {
    const list = ev.filter((e) => e.standardId === s.id);
    return { id: s.id, code: s.code, title: text(s.title ?? s.name, lang), total: list.length, approved: list.filter((e) => e.status === "approved").length };
  }).filter((s) => s.total > 0);

  return (
    <div className="space-y-6">
      <DashHeader eyebrow={L("Quality assurance & accreditation", "ضمان الجودة والاعتماد")} title={L("Quality Management Dashboard", "لوحة إدارة الجودة")}
        subtitle={me ? `${t(me.name)} · ${t(roleMeta[me.role]?.label)}` : undefined} testId="dashboard-title" />
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Tile icon={ShieldCheck} label={t(L("Evidence approved", "أدلة معتمدة"))} value={ev.length ? `${Math.round((approved / ev.length) * 100)}%` : "—"} hint={t(L(`${approved} of ${ev.length}`, `${approved} من ${ev.length}`))} onClick={go("quality", "review")} />
        <Tile icon={FileClock} label={t(L("Pending reviews", "مراجعات معلقة"))} value={n(pending.length, lang)} onClick={go("quality", "review")} tone={pending.length ? "alert" : undefined} />
        <Tile icon={MessageSquareWarning} label={t(L("Revision required", "تتطلب تعديلاً"))} value={n(ev.filter((e) => e.status === "revision_required").length, lang)} />
        <Tile icon={ClipboardList} label={t(L("Criteria without evidence", "بنود بلا أدلة"))} value={n(missing.length, lang)} onClick={go("quality", "standards")} tone={missing.length ? "alert" : undefined} />
        <Tile icon={ClipboardCheck} label={t(L("Internal audits", "المراجعات الداخلية"))} value={n(audits.items.length, lang)} />
        <Tile icon={Target} label={t(L("KPI progress", "تقدم المؤشرات"))} value={m?.strategy.avgProgress == null ? "—" : `${m.strategy.avgProgress}%`} onClick={go("quality", "kpis")} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={t(L("Evidence tracking", "متابعة الأدلة"))} subtitle={t(L(`${ev.length} items · ${overdue.length} overdue`, `${ev.length} عنصراً · ${overdue.length} متأخرة`))}
          action={<LinkButton onClick={go("quality", "review")}>{t(L("Review workflow", "مسار المراجعة"))}</LinkButton>}>
          <EvidenceStatusBar items={ev} />
          <div className="mt-5 border-t border-border pt-4">
            <h3 className="mb-2 text-[13px] font-semibold text-brand-ink">{t(L("Approved evidence by standard", "الأدلة المعتمدة حسب المعيار"))}</h3>
            {byStandard.length === 0 ? <Empty>{t(L("No evidence linked to standards yet.", "لا توجد أدلة مرتبطة بالمعايير بعد."))}</Empty> : (
              <ul className="space-y-2">
                {byStandard.map((s) => (
                  <li key={s.id}>
                    <button type="button" onClick={go("quality", "standards", { std: s.id })} className="w-full text-start">
                      <span className="flex justify-between gap-3 text-[12.5px]"><span className="truncate"><b className="text-brand">{s.code}</b> · {s.title}</span><span className="shrink-0 font-semibold">{s.approved}/{s.total}</span></span>
                      <span className="mt-1 block h-1.5 rounded-full bg-muted"><span className="block h-full rounded-full bg-[var(--chart-1)]" style={{ width: `${(s.approved / s.total) * 100}%` }} /></span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
        <Card title={t(L("Pending reviews — oldest first", "المراجعات المعلقة — الأقدم أولاً"))} testId="pending-reviews">
          <RowList items={pending.map((e) => ({ id: e.id, title: text(e.title, lang), meta: [departmentName(e.departmentId, lang), dueLabel(e.dueOn, lang)].filter(Boolean).join(" · "), status: e.status, alert: isOverdue(e.dueOn), onOpen: go("quality", "review", { id: e.id }) }))}
            empty={t(L("No evidence is waiting for review.", "لا توجد أدلة بانتظار المراجعة."))} />
        </Card>
        <Card title={t(L("Missing evidence", "أدلة ناقصة"))} subtitle={t(L("Criteria with no evidence item yet", "بنود لا يوجد لها أي دليل بعد"))}>
          <RowList items={missing.map((c) => ({ id: c.id, title: text(c.name ?? c.title, lang), onOpen: go("quality", "standards", { std: c.standardId }) }))}
            empty={t(L("Every criterion has at least one evidence item.", "لكل بند دليل واحد على الأقل."))} />
        </Card>
        <Card title={t(L("Internal audits", "المراجعات الداخلية"))}>
          <RowList items={(audits.items as any[]).map((a) => ({ id: a.id, title: text(a.title, lang), meta: [a.plannedOn ? fmtDate(a.plannedOn, lang) : "", departmentName(a.departmentId, lang)].filter(Boolean).join(" · "), status: a.status }))}
            empty={t(L("No internal audits planned.", "لا توجد مراجعات داخلية مخططة."))} />
        </Card>
        <Card title={t(L("Quality reports", "تقارير الجودة"))}>
          <RowList items={(reports.items as any[]).map((r) => ({ id: r.id, title: text(r.title, lang), meta: r.reportType, status: r.status }))}
            empty={t(L("No quality reports yet.", "لا توجد تقارير جودة بعد."))} />
        </Card>
        <KpiCard kpis={kpis.items} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Quality Committee Member
 * -------------------------------------------------------------------------*/

function useMyStaffRecord() {
  const { me } = useMe();
  const staff = useCollection("staff_members");
  return (staff.items as any[]).find((s) => (me && s.profileId === me.id) || (me?.email && s.email && s.email === me.email)) ?? null;
}

function useMyCommittees() {
  const { me } = useMe();
  const mine = useMyStaffRecord();
  const committees = useCollection("committees");
  return (committees.items as any[]).filter((c) => {
    const refs = (c.memberRefs ?? []) as { staffId?: string; profileId?: string }[];
    return refs.some((r) => (mine && r.staffId === mine.id) || (me && r.profileId === me.id));
  }).map((c) => ({ ...c, position: ((c.memberRefs ?? []) as any[]).find((r) => (mine && r.staffId === mine.id) || (me && r.profileId === me.id))?.position }));
}

export function QualityWorkspaceDashboard() {
  const { t, lang } = useLang();
  const go = useGo();
  const { me, deptId } = useMe();
  const evidence = useCollection("evidence");
  const tasks = useCollection("tasks");
  const committees = useMyCommittees();
  const mine = (evidence.items as any[]).filter((e) => e.responsibleId === me?.id);
  const deptItems = (evidence.items as any[]).filter((e) => deptId && e.departmentId === deptId && e.responsibleId !== me?.id);
  const revision = mine.filter((e) => e.status === "revision_required");
  const dueSoon = mine.filter((e) => e.status !== "approved" && e.dueOn && e.dueOn <= inDays(14));
  const myTasks = (tasks.items as any[]).filter((x) => x.assigneeId === me?.id);

  return (
    <div className="space-y-6">
      <DashHeader eyebrow={L("Quality committee", "لجنة الجودة")} title={L("Quality Workspace", "مساحة عمل الجودة")}
        subtitle={me ? `${t(me.name)} · ${t(roleMeta[me.role]?.label)}${deptId ? ` · ${departmentName(deptId, lang)}` : ""}` : undefined} testId="dashboard-title" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile icon={ClipboardCheck} label={t(L("My evidence items", "أدلتي"))} value={n(mine.length, lang)} onClick={go("quality", "review")} />
        <Tile icon={AlertTriangle} label={t(L("Due within 14 days", "مستحقة خلال 14 يوماً"))} value={n(dueSoon.length, lang)} tone={dueSoon.some((e) => isOverdue(e.dueOn)) ? "alert" : undefined} />
        <Tile icon={MessageSquareWarning} label={t(L("Revision required", "تتطلب تعديلاً"))} value={n(revision.length, lang)} tone={revision.length ? "alert" : undefined} />
        <Tile icon={Users} label={t(L("My committees", "لجاني"))} value={n(committees.length, lang)} onClick={go("quality", "committees")} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={t(L("My evidence assignments", "الأدلة المسندة إليّ"))} action={<LinkButton onClick={go("quality", "review")}>{t(L("Open workflow", "فتح المسار"))}</LinkButton>} testId="my-evidence">
          <RowList items={mine.sort((a, b) => String(a.dueOn ?? "9").localeCompare(String(b.dueOn ?? "9"))).map((e) => ({
            id: e.id, title: text(e.title, lang), status: e.status, alert: e.status !== "approved" && isOverdue(e.dueOn),
            meta: [e.status !== "approved" && isOverdue(e.dueOn) ? t(L("Overdue", "متأخر")) : "", dueLabel(e.dueOn, lang)].filter(Boolean).join(" · "),
            onOpen: go("quality", "review", { id: e.id }),
          }))} empty={t(L("No evidence is assigned to you.", "لا توجد أدلة مسندة إليك."))} />
        </Card>
        <Card title={t(L("Returned for revision", "أعيدت للتعديل"))} subtitle={t(L("Reviewer comments to address", "ملاحظات المراجع المطلوب معالجتها"))}>
          <RowList items={revision.map((e) => ({ id: e.id, title: text(e.title, lang), meta: e.reviewNote ?? undefined, status: e.status, onOpen: go("quality", "review", { id: e.id }) }))}
            empty={t(L("Nothing has been returned to you.", "لم يُعد إليك أي دليل."))} />
        </Card>
        <Card title={t(L("My committee memberships", "عضوياتي في اللجان"))}>
          <RowList items={committees.map((c) => ({ id: c.id, title: text(c.name, lang), meta: c.position ? String(c.position) : undefined }))}
            empty={t(L("You are not listed on a committee.", "لست مدرجاً في أي لجنة."))} />
        </Card>
        <TasksCard tasks={myTasks} />
        {deptItems.length > 0 && (
          <Card title={t(L("Department evidence (read-only overview)", "أدلة القسم (نظرة عامة)"))}>
            <EvidenceStatusBar items={deptItems} />
          </Card>
        )}
        <NotificationsCard />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Department Head (dean / vice dean may pick any department)
 * -------------------------------------------------------------------------*/

export function DepartmentDashboard() {
  const { t, lang } = useLang();
  const navigate = useUI((s) => s.navigate);
  const go = useGo();
  const route = useUI((s) => s.route);
  const { me, ws } = useMe();
  const departments = useCollection("departments");
  const staff = useCollection("staff_members");
  const programs = useCollection("programs");
  const evidence = useCollection("evidence");
  const tickets = useCollection("tickets");
  const tasks = useCollection("tasks");
  const courses = useCollection("courses");

  // A head is fixed to their assignment's department; institution-wide roles choose.
  const fixed = ws?.role === "dept_head" ? (ws.departmentId ?? me?.departmentId ?? null) : null;
  const dept = fixed ?? route.params.dept ?? (departments.items[0] as any)?.id ?? null;
  const inDept = (x: any, field = "departmentId") => x[field] === dept;
  const members = (staff.items as any[]).filter((s) => s.dep === dept);
  const ev = (evidence.items as any[]).filter((e) => inDept(e));
  const deptTickets = (tickets.items as any[]).filter((x) => inDept(x) && !["resolved", "closed", "rejected"].includes(x.status));
  const deptTasks = (tasks.items as any[]).filter((x) => inDept(x));
  const deptCourses = (courses.items as any[]).filter((c) => c.dep === dept || c.department === dept);
  const actionNeeded = ev.filter((e) => ["pending_submission", "revision_required"].includes(e.status) || (e.status !== "approved" && isOverdue(e.dueOn)));

  return (
    <div className="space-y-6">
      <DashHeader eyebrow={L("Academic department", "القسم العلمي")} title={L("Department Dashboard", "لوحة القسم")}
        subtitle={dept ? departmentName(dept, lang) ?? undefined : undefined} testId="dashboard-title" />
      {!fixed && (
        <label className="flex items-center gap-2 text-[13.5px]">
          <span className="font-semibold text-brand-ink">{t(L("Department", "القسم"))}</span>
          <select value={dept ?? ""} onChange={(e) => navigate("dashboard", "department", { dept: e.target.value })}
            className="h-9 rounded-md border border-input bg-white px-2 text-[13.5px]">
            {(departments.items as any[]).map((d) => <option key={d.id} value={d.id}>{text(d.name, lang)}</option>)}
          </select>
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Tile icon={Users} label={t(L("Academic staff", "أعضاء هيئة التدريس"))} value={n(members.length, lang)} onClick={go("staff", "directory")} />
        <Tile icon={BookOpen} label={t(L("Courses", "المقررات"))} value={n(deptCourses.length, lang)} onClick={go("regulations", "catalog")} />
        <Tile icon={GraduationCap} label={t(L("Students", "الطلاب"))} value="—" hint={t(L("From SIS (not integrated)", "من نظام SIS (غير مرتبط)"))} />
        <Tile icon={Inbox} label={t(L("Open department requests", "طلبات القسم المفتوحة"))} value={n(deptTickets.length, lang)} tone={deptTickets.length ? "alert" : undefined} />
        <Tile icon={ShieldCheck} label={t(L("Evidence approved", "أدلة معتمدة"))} value={`${ev.filter((e) => e.status === "approved").length}/${ev.length}`} onClick={go("quality", "review")} />
        <Tile icon={ListTodo} label={t(L("Open tasks", "مهام مفتوحة"))} value={n(deptTasks.filter((x) => isOpenTask(x.status)).length, lang)} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={t(L("Department members", "أعضاء القسم"))} action={<LinkButton onClick={go("staff", "directory")}>{t(L("Directory", "الدليل"))}</LinkButton>} testId="department-members">
          <RowList items={members.map((s) => ({ id: s.id, title: text(s.name, lang), meta: text(s.specialization, lang), onOpen: go("staff", "profile", { slug: String(s.slug ?? "") }) }))}
            empty={t(L("No staff profiles in this department.", "لا توجد ملفات أعضاء في هذا القسم."))} max={8} />
        </Card>
        <Card title={t(L("Quality responsibilities", "مسؤوليات الجودة"))} subtitle={t(L(`${actionNeeded.length} items need action`, `${actionNeeded.length} عنصراً يحتاج إجراءً`))}
          action={<LinkButton onClick={go("quality", "review")}>{t(L("Evidence", "الأدلة"))}</LinkButton>}>
          <EvidenceStatusBar items={ev} />
          <div className="mt-4">
            <RowList items={actionNeeded.map((e) => ({ id: e.id, title: text(e.title, lang), meta: dueLabel(e.dueOn, lang), status: e.status, alert: isOverdue(e.dueOn), onOpen: go("quality", "review", { id: e.id }) }))}
              empty={t(L("No evidence needs action.", "لا توجد أدلة تحتاج إجراءً."))} max={5} />
          </div>
        </Card>
        <Card title={t(L("Academic programmes", "البرامج الأكاديمية"))}>
          <RowList items={(programs.items as any[]).filter((p) => !p.dep || p.dep === dept).map((p) => ({ id: p.id, title: text(p.name, lang), status: p.status }))}
            empty={t(L("No programmes.", "لا توجد برامج."))} />
        </Card>
        <Card title={t(L("Department requests", "طلبات القسم"))}>
          <RowList items={deptTickets.map((x) => ({ id: x.id, title: x.subject, meta: [x.reference, x.createdAt ? fmtDate(x.createdAt, lang) : ""].filter(Boolean).join(" · "), status: x.status }))}
            empty={t(L("No open requests for this department.", "لا توجد طلبات مفتوحة لهذا القسم."))} />
        </Card>
        <Card title={t(L("Student performance", "أداء الطلاب"))}>
          <NotIntegrated what={L("Course results and student performance figures", "نتائج المقررات ومؤشرات أداء الطلاب")} system={L("official Student Information System (SIS)", "نظام معلومات الطلاب الرسمي (SIS)")} />
        </Card>
        <TasksCard tasks={deptTasks} title={L("Department tasks", "مهام القسم")} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Program Coordinator
 * -------------------------------------------------------------------------*/

export function ProgramDashboard() {
  const { t, lang } = useLang();
  const go = useGo();
  const { me, deptId } = useMe();
  const programs = useCollection("programs");
  const plans = useCollection("study_plans");
  const courses = useCollection("courses");
  const cohorts = useCollection("cohorts");
  const evidence = useCollection("evidence");
  const tasks = useCollection("tasks");
  const deptCourses = (courses.items as any[]).filter((c) => !deptId || c.dep === deptId || c.department === deptId);
  const ev = (evidence.items as any[]).filter((e) => !deptId || e.departmentId === deptId);
  const myTasks = (tasks.items as any[]).filter((x) => x.assigneeId === me?.id);
  const byLevel = new Map<string, number>();
  for (const c of deptCourses) { const k = String(c.level ?? c.year ?? "—"); byLevel.set(k, (byLevel.get(k) ?? 0) + 1); }

  return (
    <div className="space-y-6">
      <DashHeader eyebrow={L("Programme management", "إدارة البرنامج")} title={L("Program Management", "إدارة البرنامج")}
        subtitle={me ? `${t(me.name)} · ${t(roleMeta[me.role]?.label)}${deptId ? ` · ${departmentName(deptId, lang)}` : ""}` : undefined} testId="dashboard-title" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Tile icon={BookOpen} label={t(L("Programmes", "البرامج"))} value={n(programs.items.length, lang)} onClick={go("college", "programs")} />
        <Tile icon={ClipboardList} label={t(L("Study plans", "الخطط الدراسية"))} value={n(plans.items.length, lang)} onClick={go("regulations", "plans")} />
        <Tile icon={FileText} label={t(L("Department courses", "مقررات القسم"))} value={n(deptCourses.length, lang)} onClick={go("regulations", "catalog")} />
        <Tile icon={Users} label={t(L("Cohorts", "الدفعات"))} value={n(cohorts.items.length, lang)} onClick={go("regulations", "cohorts")} />
        <Tile icon={ShieldCheck} label={t(L("Programme evidence approved", "أدلة البرنامج المعتمدة"))} value={`${ev.filter((e) => e.status === "approved").length}/${ev.length}`} onClick={go("quality", "review")} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={t(L("Programmes", "البرامج"))} action={<LinkButton onClick={go("college", "cms", { section: "programs" })}>{t(L("Edit content", "تحرير المحتوى"))}</LinkButton>}>
          <RowList items={(programs.items as any[]).map((p) => ({ id: p.id, title: text(p.name, lang), meta: [p.credits ? `${p.credits} ${t(L("credit hours", "ساعة معتمدة"))}` : "", p.years ? `${p.years} ${t(L("years", "سنوات"))}` : ""].filter(Boolean).join(" · "), status: p.status }))}
            empty={t(L("No programmes.", "لا توجد برامج."))} />
        </Card>
        <Card title={t(L("Study plans", "الخطط الدراسية"))} action={<LinkButton onClick={go("regulations", "plans")}>{t(L("Plans", "الخطط"))}</LinkButton>}>
          <RowList items={(plans.items as any[]).map((p) => ({ id: p.id, title: text(p.name ?? p.title, lang), meta: text(p.track ?? p.version, lang), status: p.status }))}
            empty={t(L("No study plans.", "لا توجد خطط دراسية."))} />
        </Card>
        <Card title={t(L("Courses by level", "المقررات حسب المستوى"))}>
          {byLevel.size === 0 ? <Empty>{t(L("No courses in this department.", "لا توجد مقررات في هذا القسم."))}</Empty> : (
            <ul className="space-y-2 text-[13px]">
              {[...byLevel.entries()].sort().map(([lvl, c]) => (
                <li key={lvl}>
                  <span className="flex justify-between"><span>{t(L(`Level ${lvl}`, `المستوى ${lvl}`))}</span><b className="text-brand-ink">{c}</b></span>
                  <span className="mt-1 block h-1.5 rounded-full bg-muted"><span className="block h-full rounded-full bg-[var(--chart-1)]" style={{ width: `${(c / deptCourses.length) * 100}%` }} /></span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={t(L("Programme quality evidence", "أدلة جودة البرنامج"))} action={<LinkButton onClick={go("quality", "review")}>{t(L("Evidence", "الأدلة"))}</LinkButton>}>
          <EvidenceStatusBar items={ev} />
        </Card>
        <TasksCard tasks={myTasks} />
        <NotificationsCard />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Faculty Member
 * -------------------------------------------------------------------------*/

const RANK: Record<string, LText> = {
  professor: L("Professor", "أستاذ"), associate: L("Associate Professor", "أستاذ مشارك"), assistant: L("Assistant Professor", "أستاذ مساعد"),
  lecturer: L("Lecturer", "مدرس"), ta: L("Teaching Assistant", "معيد"),
};

export function FacultyWorkspaceDashboard() {
  const { t, lang } = useLang();
  const go = useGo();
  const { me } = useMe();
  const profile = useMyStaffRecord();
  const committees = useMyCommittees();
  const tasks = useCollection("tasks");
  const evidence = useCollection("evidence");
  const projects = useCollection("research_projects");
  const myTasks = (tasks.items as any[]).filter((x) => x.assigneeId === me?.id);
  const myEvidence = (evidence.items as any[]).filter((e) => e.responsibleId === me?.id && e.status !== "approved");
  const name = profile ? text(profile.name, lang) : me ? t(me.name) : "";
  const myProjects = (projects.items as any[]).filter((p) => name && text(p.pi, lang) && name.includes(text(p.pi, lang).replace(/^(Prof\.|Dr\.|أ\.د\.|د\.)\s*/, "").split(" ")[0]));

  return (
    <div className="space-y-6">
      <DashHeader eyebrow={L("Faculty member", "عضو هيئة التدريس")} title={L("Faculty Workspace", "مساحة عضو هيئة التدريس")}
        subtitle={me ? `${t(me.name)} · ${t(roleMeta[me.role]?.label)}` : undefined} testId="dashboard-title" />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Card title={t(L("My academic profile", "ملفي الأكاديمي"))} testId="faculty-profile"
          action={profile ? <LinkButton onClick={go("staff", "profile", { slug: String(profile.slug ?? "") })}>{t(L("View / edit", "عرض / تعديل"))}</LinkButton> : undefined}>
          {!profile ? (
            <Empty>{t(L("No public staff profile is linked to your account yet. Ask the faculty administration to link it.", "لم يُربط ملف عضو هيئة تدريس بحسابك بعد. اطلب ربطه من إدارة الكلية."))}</Empty>
          ) : (
            <dl className="grid gap-x-6 gap-y-3 text-[13.5px] sm:grid-cols-2">
              <div><dt className="text-[12px] text-muted-foreground">{t(L("Name", "الاسم"))}</dt><dd className="font-semibold text-brand-ink">{name}</dd></div>
              <div><dt className="text-[12px] text-muted-foreground">{t(L("Academic rank", "الدرجة العلمية"))}</dt><dd>{t(RANK[profile.rank] ?? L(profile.rank ?? "—", profile.rank ?? "—"))}</dd></div>
              <div><dt className="text-[12px] text-muted-foreground">{t(L("Department", "القسم"))}</dt><dd>{departmentName(profile.dep, lang) ?? "—"}</dd></div>
              <div><dt className="text-[12px] text-muted-foreground">{t(L("Research interests", "الاهتمامات البحثية"))}</dt><dd>{text(profile.specialization, lang) || "—"}</dd></div>
              <div><dt className="text-[12px] text-muted-foreground">{t(L("E-mail", "البريد الإلكتروني"))}</dt><dd dir="ltr" className="text-start">{profile.email ?? "—"}</dd></div>
              <div><dt className="text-[12px] text-muted-foreground">ORCID</dt><dd dir="ltr" className="text-start">{profile.orcid ?? "—"}</dd></div>
            </dl>
          )}
        </Card>
        <Card title={t(L("Courses & teaching load", "المقررات والعبء التدريسي"))}>
          <NotIntegrated what={L("Assigned courses and timetables", "المقررات المسندة والجداول")} system={L("official Student Information System (SIS)", "نظام معلومات الطلاب الرسمي (SIS)")} />
        </Card>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile icon={ListTodo} label={t(L("My open tasks", "مهامي المفتوحة"))} value={n(myTasks.filter((x) => isOpenTask(x.status)).length, lang)} tone={myTasks.some((x) => isOpenTask(x.status) && isOverdue(x.dueOn)) ? "alert" : undefined} />
        <Tile icon={ClipboardCheck} label={t(L("Evidence to prepare", "أدلة مطلوب إعدادها"))} value={n(myEvidence.length, lang)} onClick={go("quality", "review")} />
        <Tile icon={Users} label={t(L("Committees", "اللجان"))} value={n(committees.length, lang)} />
        <Tile icon={FlaskConical} label={t(L("Research projects (as PI)", "مشروعات بحثية (باحث رئيس)"))} value={n(myProjects.length, lang)} onClick={go("research", "projects")} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <TasksCard tasks={myTasks} />
        <Card title={t(L("Research profile", "الملف البحثي"))} action={<LinkButton onClick={go("research", "projects")}>{t(L("Research", "البحث"))}</LinkButton>}>
          <RowList items={myProjects.map((p) => ({ id: p.id, title: text(p.title, lang), status: p.status }))}
            empty={t(L("No research projects list you as principal investigator.", "لا توجد مشروعات بحثية مسجلة باسمك كباحث رئيس."))} />
        </Card>
        <Card title={t(L("Committee memberships", "عضوية اللجان"))}>
          <RowList items={committees.map((c) => ({ id: c.id, title: text(c.name, lang), meta: c.position ? String(c.position) : undefined }))}
            empty={t(L("You are not listed on a committee.", "لست مدرجاً في أي لجنة."))} />
        </Card>
        <NotificationsCard />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Administrative Staff Member
 * -------------------------------------------------------------------------*/

export function StaffDashboard() {
  const { t, lang } = useLang();
  const go = useGo();
  const { me } = useMe();
  const tasks = useCollection("tasks");
  const tickets = useCollection("tickets");
  const sreq = useCollection("service_requests");
  const meetings = useCollection("meetings");
  const documents = useCollection("documents");
  const myTasks = (tasks.items as any[]).filter((x) => x.assigneeId === me?.id);
  const myTickets = (tickets.items as any[]).filter((x) => (x.assignedTo === me?.id || !x.assignedTo) && !["resolved", "closed", "rejected"].includes(x.status));
  const openService = (sreq.items as any[]).filter((r) => !["approved", "resolved", "closed", "rejected", "completed"].includes(r.status));
  const upcoming = (meetings.items as any[]).filter((m) => m.status === "scheduled" && String(m.scheduledAt) >= new Date().toISOString());

  return (
    <div className="space-y-6">
      <DashHeader eyebrow={L("Administrative staff", "الموظفون الإداريون")} title={L("Staff Dashboard", "لوحة الموظف")}
        subtitle={me ? `${t(me.name)} · ${t(roleMeta[me.role]?.label)}` : undefined} testId="dashboard-title" />
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <Tile icon={ListTodo} label={t(L("My open tasks", "مهامي المفتوحة"))} value={n(myTasks.filter((x) => isOpenTask(x.status)).length, lang)} />
        <Tile icon={AlertTriangle} label={t(L("Overdue", "متأخرة"))} value={n(myTasks.filter((x) => isOpenTask(x.status) && isOverdue(x.dueOn)).length, lang)} tone="alert" />
        <Tile icon={Inbox} label={t(L("Requests to handle", "طلبات للمعالجة"))} value={n(myTickets.length + openService.length, lang)} onClick={go("students", "requests")} />
        <Tile icon={CalendarClock} label={t(L("Upcoming meetings", "اجتماعات قادمة"))} value={n(upcoming.length, lang)} />
        <Tile icon={FileText} label={t(L("Documents", "الوثائق"))} value={n(documents.items.length, lang)} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <TasksCard tasks={myTasks} />
        <Card title={t(L("Administrative requests", "الطلبات الإدارية"))} subtitle={t(L("Assigned to you or not yet assigned", "مسندة إليك أو غير مسندة بعد"))}
          action={<LinkButton onClick={go("students", "requests")}>{t(L("Requests", "الطلبات"))}</LinkButton>} testId="staff-requests">
          <RowList items={[
            ...myTickets.map((x) => ({ id: x.id, title: x.subject, meta: [x.reference, x.assignedTo ? "" : t(L("Unassigned", "غير مسند"))].filter(Boolean).join(" · "), status: x.status })),
            ...openService.map((r) => ({ id: r.id, title: text(r.title, lang), meta: text(r.type, lang), status: r.status })),
          ]} empty={t(L("No open requests.", "لا توجد طلبات مفتوحة."))} />
        </Card>
        <MeetingsCard meetings={meetings.items} />
        <DocumentsCard documents={documents.items} />
        <NotificationsCard />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Student — services only, no administrative or confidential data
 * -------------------------------------------------------------------------*/

export function StudentDashboard() {
  const { t, lang } = useLang();
  const go = useGo();
  const { me } = useMe();
  const tickets = useCollection("tickets");
  const surveys = useCollection("surveys");
  const announcements = useCollection("announcements");
  const forms = useCollection("form_templates");
  const mine = (tickets.items as any[]).filter((x) => x.submittedBy === me?.id);
  // The server only returns surveys assigned to this student (eligibility rules).
  const openSurveys = (surveys.items as any[]).filter((s) => String(s.status) === "published" && (!s.closesAt || Date.parse(s.closesAt) > Date.now()));
  const news = (announcements.items as any[]).filter((a) => !a.status || a.status === "published");
  const sis = EXTERNAL_SYSTEMS.find((x) => x.id === "sis");
  const lms = EXTERNAL_SYSTEMS.find((x) => x.id === "lms");

  return (
    <div className="space-y-6">
      <DashHeader eyebrow={L("Student portal", "بوابة الطالب")} title={L("Student Portal", "بوابة الطالب")}
        subtitle={me ? `${t(me.name)}` : undefined} testId="dashboard-title" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Tile icon={Inbox} label={t(L("My requests", "طلباتي"))} value={n(mine.length, lang)} onClick={go("students", "requests")} />
        <Tile icon={CheckCircle2} label={t(L("Open surveys", "استبيانات متاحة"))} value={n(openSurveys.length, lang)} onClick={go("surveys", "my")} />
        <Tile icon={ClipboardList} label={t(L("Forms available to you", "النماذج المتاحة لك"))} value={n(forms.items.length, lang)} onClick={go("forms", "submit")} />
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={t(L("My requests & complaints", "طلباتي وشكاواي"))} action={<LinkButton onClick={go("forms", "submit")}>{t(L("New request", "طلب جديد"))}</LinkButton>} testId="student-requests">
          <RowList items={mine.map((x) => ({ id: x.id, title: x.subject, meta: [x.reference, x.createdAt ? fmtDate(x.createdAt, lang) : ""].filter(Boolean).join(" · "), status: x.status }))}
            empty={t(L("You have not submitted any requests.", "لم تقدّم أي طلبات بعد."))} />
        </Card>
        <Card title={t(L("Grades, registration & transcripts", "الدرجات والتسجيل والسجل الأكاديمي"))}>
          <NotIntegrated what={L("Your grades, registration and transcript", "درجاتك وتسجيلك وسجلك الأكاديمي")} system={L("official Student Information System (SIS)", "نظام معلومات الطلاب الرسمي (SIS)")} />
          <div className="mt-3 flex flex-wrap gap-2">
            {[sis, lms].filter(Boolean).map((x) => (
              <a key={x!.id} href={x!.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-[13px] font-semibold text-brand hover:bg-brand-soft">
                {t(x!.label)} <ExternalLink className="size-3.5" aria-hidden />
              </a>
            ))}
          </div>
        </Card>
        <Card title={t(L("Announcements", "الإعلانات"))}>
          <RowList items={news.map((a) => ({ id: a.id, title: text(a.title, lang), meta: a.date ? fmtDate(a.date, lang) : undefined }))}
            empty={t(L("No announcements.", "لا توجد إعلانات."))} max={5} />
        </Card>
        <NotificationsCard />
      </div>
    </div>
  );
}

/* Re-export for the dashboard switch. */
export const ROLE_DASHBOARDS: Record<string, React.ComponentType> = {
  academic: AcademicDashboard,
  administration: AdministrationDashboard,
  quality: QualityManagementDashboard,
  "quality-workspace": QualityWorkspaceDashboard,
  department: DepartmentDashboard,
  program: ProgramDashboard,
  faculty: FacultyWorkspaceDashboard,
  staff: StaffDashboard,
  student: StudentDashboard,
};
