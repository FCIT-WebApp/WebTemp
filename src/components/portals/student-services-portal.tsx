"use client";

import React, { useState } from "react";
import { UserCheck, Sparkles, Plus, Send } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";
import type { PortalProps } from "@/components/platform/portal-content";
import { useLang, common, fmtDate, L, statusMeta, type LText, type StatusKey } from "@/lib/i18n";
import { PortalTabs } from "@/components/platform/portal-tabs";
import { PageHeader } from "@/components/platform/page-header";
import { ChartCard, tooltipStyle, axisProps } from "@/components/platform/chart-card";
import { SectionCard, StatusBadge, DemoNote, SelectFilter, ProgressRing } from "@/components/platform/ui-bits";
import { DataTable, type Column } from "@/components/platform/data-table";
import { CrudManager } from "@/components/platform/crud-manager";
import { internshipsEntity } from "@/components/platform/entity-schemas";
import { useCollection } from "@/lib/collections";
import { canAct, useRole, useCurrentUser } from "@/lib/rbac";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { complaintsStats, advisingTopics, advisingKpis, clubs, internshipsKpis } from "@/lib/data/services";

/* ============================================================
 * Live record shapes. Records in the collections layer may come
 * from the seed data, the student submit form below, or the
 * generic CrudManager editor — so bilingual fields may be
 * LText objects or plain strings.
 * ============================================================ */

type LiveRequest = {
  id: string;
  title: LText | string;
  student?: LText | string;
  type?: LText | string;
  date?: string;
  status: string;
  sla?: LText | string;
  notes?: LText | string;
  assignee?: LText | string;
};

type LiveInternship = {
  id: string;
  company: LText | string;
  role?: LText | string;
  field?: LText | string;
  paid?: boolean;
  seats?: number;
  deadline?: string;
  status: string;
};

/** Flatten a bilingual field for text search. */
const searchText = (v: LText | string | undefined): string =>
  typeof v === "string" ? v : v ? `${v.en} ${v.ar}` : "";

/** Human label for any request status (incl. freshly-submitted "new" tickets). */
function statusLabel(s: string): LText | string {
  if (s === "new") return L("New", "جديد");
  const meta = (statusMeta as any)[s] as { label: LText } | undefined;
  return meta?.label ?? s;
}

/** Status advance flow: new → in_progress (processing) → resolved / closed. */
const ADVANCE_ACTIONS: Record<string, { next: string; label: LText }[]> = {
  new: [{ next: "in_progress", label: L("Start processing", "بدء المعالجة") }],
  submitted: [{ next: "in_progress", label: L("Start processing", "بدء المعالجة") }],
  open: [{ next: "in_progress", label: L("Start processing", "بدء المعالجة") }],
  pending: [{ next: "in_progress", label: L("Start processing", "بدء المعالجة") }],
  under_review: [{ next: "in_progress", label: L("Start processing", "بدء المعالجة") }],
  in_progress: [
    { next: "resolved", label: L("Resolve", "حل") },
    { next: "closed", label: L("Close", "إغلاق") },
  ],
  resolved: [{ next: "closed", label: L("Close ticket", "إغلاق التذكرة") }],
};

const REQUEST_TYPES = [
  { value: "documents", label: L("Documents", "مستندات") },
  { value: "complaint", label: L("Complaint", "شكوى") },
  { value: "appeal", label: L("Appeal", "تظلم") },
  { value: "registration", label: L("Registration", "تسجيل") },
  { value: "transfer", label: L("Transfer", "تحويل") },
  { value: "suggestion", label: L("Suggestion", "اقتراح") },
];

const TABS = [
  { value: "requests", label: { en: "Requests & Complaints", ar: "الطلبات والشكاوى" } },
  { value: "advising", label: { en: "Academic Advising", ar: "الإرشاد الأكاديمي" } },
  { value: "activities", label: { en: "Student Activities", ar: "الأنشطة الطلابية" } },
  { value: "internships", label: { en: "Internships", ar: "فرص التدريب" } },
];

export function StudentServicesPortal({ page }: PortalProps) {
  const active = TABS.some((x) => x.value === page) ? page : "requests";
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={{ en: "Serving 1,690 students", ar: "خدمة 1690 طالباً" }}
        title={{ en: "Student Services Portal", ar: "بوابة الخدمات الطلابية" }}
        description={{
          en: "Requests and complaints with SLA tracking, academic advising, student activities and internship opportunities.",
          ar: "الطلبات والشكاوى مع متابعة اتفاقيات الخدمة، والإرشاد الأكاديمي، والأنشطة الطلابية، وفرص التدريب.",
        }}
      />
      <PortalTabs portal="students" tabs={TABS} />
      <div className="pt-1">
        {active === "requests" && <RequestsPage />}
        {active === "advising" && <AdvisingPage />}
        {active === "activities" && <ActivitiesPage />}
        {active === "internships" && <InternshipsPage />}
      </div>
    </div>
  );
}

/* ---------- Shared: manage-mode toggle (RBAC gated) ---------- */

function ManageToggle({
  editMode, onChange, title, hint,
}: {
  editMode: boolean;
  onChange: (v: boolean) => void;
  title: LText;
  hint: LText;
}) {
  const { t } = useLang();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/[0.04] px-4 py-3 shadow-sm">
      <div className="min-w-0">
        <p className="text-[13px] font-extrabold">{t(title)}</p>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">{t(hint)}</p>
      </div>
      <label className="flex shrink-0 cursor-pointer select-none items-center gap-2.5 text-[12.5px] font-bold">
        <span>{t(L("Manage records", "إدارة السجلات"))}</span>
        <Switch checked={editMode} onCheckedChange={onChange} aria-label={t(L("Manage records", "إدارة السجلات"))} />
      </label>
    </div>
  );
}

/* ================= Requests & complaints ================= */

function RequestStatusBadge({ status }: { status: string }) {
  const { t } = useLang();
  if (status === "new") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary/30 bg-secondary/10 px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap text-secondary">
        <span className="size-1.5 rounded-full bg-current" />
        {t(L("New", "جديد"))}
      </span>
    );
  }
  return <StatusBadge status={status as StatusKey} />;
}

function NewRequestForm({ onDone }: { onDone: () => void }) {
  const { t } = useLang();
  const user = useCurrentUser();
  const { toast } = useToast();
  const { create } = useCollection("service_requests");
  const [form, setForm] = useState({ titleEn: "", titleAr: "", type: "", detailsEn: "", detailsAr: "" });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.type) {
      toast({
        title: t(L("Required field missing", "حقل مطلوب ناقص")),
        description: t(L("Please choose a request type.", "يرجى اختيار نوع الطلب.")),
        variant: "destructive",
      });
      return;
    }
    const id = `SR-${Math.floor(1000 + Math.random() * 9000)}`;
    const typeLabel = REQUEST_TYPES.find((x) => x.value === form.type)!.label;
    const res = create(
      "service_requests",
      {
        id,
        title: L(form.titleEn.trim() || form.titleAr.trim(), form.titleAr.trim() || form.titleEn.trim()),
        student: user?.name ?? L("Guest", "زائر"),
        type: typeLabel,
        date: new Date().toISOString().slice(0, 10),
        status: "new",
        notes: L(form.detailsEn.trim(), form.detailsAr.trim()),
      },
      L(`Submitted service request ${id} (${typeLabel.en})`, `تقديم طلب خدمة ${id} (${typeLabel.ar})`)
    );
    if (!res.ok) {
      toast({
        title: t(L("Could not submit the request", "تعذر تقديم الطلب")),
        description: t(res.error ?? L("Please try again.", "حاول مرة أخرى.")),
        variant: "destructive",
      });
      return;
    }
    toast({
      title: t(L("Request submitted", "تم تقديم الطلب")),
      description: t(L(`Ticket ${id} created — follow its status in the list below.`, `تم إنشاء التذكرة ${id} — تابع حالتها في القائمة أدناه.`)),
    });
    setForm({ titleEn: "", titleAr: "", type: "", detailsEn: "", detailsAr: "" });
    onDone();
  };

  return (
    <SectionCard
      title={{ en: "New service request", ar: "طلب خدمة جديد" }}
      description={{ en: "Your request is logged with a ticket number and tracked until resolution.", ar: "يُسجَّل طلبك برقم تذكرة ويُتابع حتى الحل." }}
    >
      <form className="space-y-4" onSubmit={submit}>
        <p className="text-[12px] font-semibold text-muted-foreground">
          {t(L("Submitting as", "التقديم باسم"))}: <span className="font-bold text-foreground">{t(user?.name ?? L("Guest", "زائر"))}</span>
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">
              {t(L("Request title (English)", "عنوان الطلب (إنجليزي)"))}<span className="ms-1 text-danger">*</span>
            </Label>
            <Input
              required
              value={form.titleEn}
              onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
              placeholder="Enrollment letter for embassy"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">{t(L("Request title (Arabic)", "عنوان الطلب (عربي)"))}</Label>
            <Input
              dir="rtl"
              value={form.titleAr}
              onChange={(e) => setForm({ ...form, titleAr: e.target.value })}
              placeholder="خطاب قيد للسفارة"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">
              {t(L("Request type", "نوع الطلب"))}<span className="ms-1 text-danger">*</span>
            </Label>
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t(L("Select type…", "اختر النوع…"))} />
              </SelectTrigger>
              <SelectContent>
                {REQUEST_TYPES.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{t(o.label)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">{t(L("Details (English)", "التفاصيل (إنجليزي)"))}</Label>
          <Textarea
            rows={2}
            value={form.detailsEn}
            onChange={(e) => setForm({ ...form, detailsEn: e.target.value })}
            placeholder="Explain what you need and any deadline…"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">{t(L("Details (Arabic)", "التفاصيل (عربي)"))}</Label>
          <Textarea
            dir="rtl"
            rows={2}
            value={form.detailsAr}
            onChange={(e) => setForm({ ...form, detailsAr: e.target.value })}
            placeholder="اشرح ما تحتاجه وأي موعد نهائي…"
          />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onDone}>{t(common.cancel)}</Button>
          <Button type="submit" className="gap-1.5">
            <Send className="size-4" />
            {t(L("Submit request", "إرسال الطلب"))}
          </Button>
        </div>
      </form>
    </SectionCard>
  );
}

function RequestsPage() {
  const { t, lang } = useLang();
  const role = useRole();
  const { toast } = useToast();
  const { items, update } = useCollection<LiveRequest>("service_requests");
  const [status, setStatus] = useState("__all__");
  const [showForm, setShowForm] = useState(false);

  const canSubmit = canAct(role ?? undefined, "create", "service_requests");
  const canAdvance = canAct(role ?? undefined, "edit", "service_requests");

  const rows = items.filter((r) => status === "__all__" || r.status === status);
  const resolvedCount = items.filter((r) => ["resolved", "approved", "completed", "closed"].includes(r.status)).length;

  const advance = (r: LiveRequest, next: string) => {
    const label = statusLabel(next);
    const labelEn = typeof label === "string" ? label : label.en;
    const labelAr = typeof label === "string" ? label : label.ar;
    const res = update(
      "service_requests",
      r.id,
      { status: next },
      L(`Ticket ${r.id}: status moved to ${labelEn}`, `التذكرة ${r.id}: انتقال الحالة إلى ${labelAr}`)
    );
    if (!res.ok) {
      toast({
        title: t(L("Permission denied", "الصلاحية مرفوضة")),
        description: t(res.error ?? L("You cannot update this record.", "لا يمكنك تحديث هذا السجل.")),
        variant: "destructive",
      });
      return;
    }
    toast({
      title: t(L("Status updated", "تم تحديث الحالة")),
      description: `${r.id} · ${t(statusLabel(next))}`,
    });
  };

  const columns: Column<LiveRequest>[] = [
    {
      key: "title",
      header: { en: "Request", ar: "الطلب" },
      sortValue: (r) => searchText(r.title),
      render: (r) => (
        <div className="min-w-0">
          <p className="max-w-[220px] truncate text-[13px] font-bold">{t(r.title)}</p>
          <p className="text-[11px] text-muted-foreground">{r.id} · {t(r.student ?? L("—", "—"))}</p>
        </div>
      ),
    },
    { key: "type", header: common.type, render: (r) => <Badge variant="outline">{t(r.type ?? L("—", "—"))}</Badge> },
    {
      key: "date",
      header: common.date,
      sortValue: (r) => r.date ?? "",
      render: (r) => <span className="text-[12.5px] tabular-nums">{r.date ? fmtDate(r.date, lang) : "—"}</span>,
    },
    {
      key: "sla",
      header: { en: "SLA", ar: "اتفاقية الخدمة" },
      headerClassName: "text-center",
      className: "text-center",
      render: (r) => <span className="text-[12px] text-muted-foreground">{r.sla ? t(r.sla) : "—"}</span>,
    },
    { key: "status", header: common.status, render: (r) => <RequestStatusBadge status={r.status} /> },
    ...(canAdvance
      ? [
          {
            key: "act",
            header: { en: "", ar: "" },
            className: "text-end",
            render: (r: LiveRequest) => {
              const acts = ADVANCE_ACTIONS[r.status] ?? [];
              return (
                <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                  {acts.length === 0 ? (
                    <span className="text-[11px] text-muted-foreground">—</span>
                  ) : (
                    acts.map((a) => (
                      <Button
                        key={a.next}
                        variant="outline"
                        size="sm"
                        className="h-7 gap-1 text-[11px]"
                        onClick={() => advance(r, a.next)}
                      >
                        {t(a.label)}
                      </Button>
                    ))
                  )}
                </div>
              );
            },
          } as Column<LiveRequest>,
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { l: { en: "Received this term", ar: "استُلمت هذا الفصل" }, v: items.length, c: "text-primary" },
          { l: { en: "Resolved", ar: "تم حلها" }, v: resolvedCount, c: "text-success" },
          { l: { en: "Avg. resolution", ar: "متوسط الحل" }, v: `${complaintsStats.avgResolutionDays}d`, c: "text-secondary" },
          { l: { en: "Satisfaction", ar: "الرضا" }, v: `${complaintsStats.satisfaction}%`, c: "text-gold" },
        ].map((s, i) => (
          <div key={i} className="rounded-xl border border-border bg-card px-4 py-3.5 shadow-sm">
            <p className={cn("text-2xl font-extrabold tabular-nums", s.c)}>{s.v}</p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-muted-foreground">{t(s.l)}</p>
          </div>
        ))}
      </div>

      {canSubmit && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm">
          <div className="min-w-0">
            <p className="text-[13px] font-bold">{t(L("Need a document, or have a complaint?", "تحتاج مستنداً أو لديك شكوى؟"))}</p>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">
              {t(L("Submit a tracked service request — you get a ticket number and follow its status live.", "قدّم طلب خدمة متابَعاً — ستحصل على رقم تذكرة وتتابع حالتها مباشرة."))}
            </p>
          </div>
          <Button size="sm" className="gap-1.5" onClick={() => setShowForm((s) => !s)}>
            <Plus className="size-4" />
            {showForm ? t(L("Hide form", "إخفاء النموذج")) : t(L("Submit a request", "تقديم طلب"))}
          </Button>
        </div>
      )}

      {showForm && canSubmit && <NewRequestForm onDone={() => setShowForm(false)} />}

      <DataTable
        columns={columns}
        rows={rows}
        searchValue={(r) => `${r.id} ${searchText(r.title)} ${searchText(r.student)} ${searchText(r.type)}`}
        searchPlaceholder={{ en: "Search requests and complaints…", ar: "ابحث في الطلبات والشكاوى…" }}
        pageSize={7}
        toolbarExtra={
          <SelectFilter
            value={status}
            onChange={setStatus}
            allLabel={common.allStatuses}
            options={[
              { value: "new", label: { en: "New", ar: "جديد" } },
              { value: "submitted", label: { en: "Submitted", ar: "مُقدَّم" } },
              { value: "in_progress", label: { en: "In progress", ar: "جارٍ" } },
              { value: "under_review", label: { en: "Under review", ar: "قيد المراجعة" } },
              { value: "resolved", label: { en: "Resolved", ar: "تم الحل" } },
              { value: "approved", label: { en: "Approved", ar: "معتمد" } },
              { value: "closed", label: { en: "Closed", ar: "مُغلق" } },
            ]}
          />
        }
      />

      <SectionCard title={{ en: "Appeals & Grievance Process", ar: "مسار التظلمات والشكاوى" }} description={{ en: "Every complaint follows a published SLA with escalation", ar: "تتبع كل شكوى اتفاقية خدمة معلنة مع تصعيد" }}>
        <div className="grid gap-3 sm:grid-cols-4">
          {[
            { s: { en: "Submit", ar: "تقديم" }, d: { en: "Via portal, email or front desk", ar: "عبر البوابة أو البريد أو الاستقبال" } },
            { s: { en: "Acknowledge", ar: "إقرار بالاستلام" }, d: { en: "Within 1 working day", ar: "خلال يوم عمل" } },
            { s: { en: "Investigate", ar: "تحقيق" }, d: { en: "Owner assigned, evidence reviewed", ar: "تعيين مسؤول ومراجعة الأدلة" } },
            { s: { en: "Resolve & close", ar: "حل وإغلاق" }, d: { en: "SLA by type (2–14 days) + satisfaction survey", ar: "مدة حسب النوع (2–14 يوماً) + استبيان رضا" } },
          ].map((step, i) => (
            <div key={i} className="rounded-xl border border-border bg-background p-4">
              <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-[12px] font-extrabold text-primary">{i + 1}</span>
              <p className="mt-2.5 text-[13px] font-extrabold">{t(step.s)}</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{t(step.d)}</p>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

/* ================= Advising ================= */

function AdvisingPage() {
  const { t } = useLang();
  const topicData = advisingTopics.map((a) => ({ topic: t(a.topic), sessions: a.sessions }));
  const colors = ["#17365D", "#246B8E", "#26966D", "#D5AD61", "#C74B50"];
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { l: { en: "Advisor : student ratio", ar: "نسبة المرشد للطالب" }, v: advisingKpis.advisorRatio },
          { l: { en: "Sessions this term", ar: "جلسات هذا الفصل" }, v: advisingKpis.sessionsThisTerm },
          { l: { en: "Satisfaction", ar: "الرضا" }, v: `${advisingKpis.satisfaction}/5` },
          { l: { en: "Avg. wait", ar: "متوسط الانتظار" }, v: `${advisingKpis.avgWaitDays}d` },
        ].map((s, i) => (
          <div key={i} className="rounded-xl border border-border bg-card px-4 py-3.5 text-center shadow-sm">
            <p className="text-xl font-extrabold tabular-nums text-primary">{s.v}</p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-muted-foreground">{t(s.l)}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <ChartCard title={{ en: "Top Advising Topics", ar: "أهم موضوعات الإرشاد" }} description={{ en: "Sessions by topic — this academic year", ar: "الجلسات حسب الموضوع — هذا العام الجامعي" }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topicData} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#EDF1F6" />
              <XAxis type="number" {...axisProps} />
              <YAxis type="category" dataKey="topic" {...axisProps} tick={{ fontSize: 10.5, fill: "#5B6B80" }} width={130} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#F0F4F9" }} />
              <Bar dataKey="sessions" name={t({ en: "Sessions", ar: "جلسات" })} radius={[0, 6, 6, 0]} maxBarSize={22}>
                {topicData.map((_, i) => (
                  <Cell key={i} fill={colors[i % colors.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <SectionCard title={{ en: "Advising Model", ar: "نموذج الإرشاد" }}>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <ProgressRing value={Math.round((advisingKpis.satisfaction / 5) * 100)} size={80} stroke={9} color="#26966D" label={`${advisingKpis.satisfaction}`} sublabel={t({ en: "of 5", ar: "من 5" })} />
              <div>
                <p className="text-[13px] font-bold">{t({ en: "Student satisfaction with advising", ar: "رضا الطلاب عن الإرشاد" })}</p>
                <p className="mt-1 text-[11.5px] text-muted-foreground">{t({ en: "Corrective action CA-3 lifted the score from 3.8 to 4.1", ar: "الإجراء التصحيحي CA-3 رفع الدرجة من 3.8 إلى 4.1" })}</p>
              </div>
            </div>
            <div className="space-y-2.5 border-t border-border pt-4">
              {[
                { en: "Each student assigned a faculty advisor (1:40)", ar: "لكل طالب مرشد من هيئة التدريس (1:40)" },
                { en: "Mandatory advising for probation students", ar: "إرشاد إلزامي لطلاب الإنذار" },
                { en: "Peer advisors for first-year students", ar: "مرشدون أقران لطلاب السنة الأولى" },
                { en: "Online booking with 1.8-day average wait", ar: "حجز إلكتروني بمتوسط انتظار 1.8 يوم" },
              ].map((x, i) => (
                <p key={i} className="flex items-start gap-2 text-[12px]">
                  <UserCheck className="mt-0.5 size-3.5 shrink-0 text-success" />
                  {t(x)}
                </p>
              ))}
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

/* ================= Activities ================= */

function ActivitiesPage() {
  const { t } = useLang();
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { l: { en: "Registered clubs", ar: "أندية مسجلة" }, v: clubs.length },
          { l: { en: "Total members", ar: "إجمالي الأعضاء" }, v: clubs.reduce((a, c) => a + c.members, 0).toLocaleString() },
          { l: { en: "Events this term", ar: "فعاليات هذا الفصل" }, v: 14 },
          { l: { en: "Participation rate", ar: "معدل المشاركة" }, v: "46%" },
        ].map((s, i) => (
          <div key={i} className="rounded-xl border border-border bg-card px-4 py-3.5 shadow-sm">
            <p className="text-2xl font-extrabold tabular-nums text-primary">{s.v}</p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-muted-foreground">{t(s.l)}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {clubs.map((c) => (
          <div key={c.id} className="flex flex-col rounded-xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
            <div className="flex items-start justify-between">
              <span className="flex size-11 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                <Sparkles className="size-5" />
              </span>
              <StatusBadge status={c.status} />
            </div>
            <p className="mt-3 text-[14px] font-extrabold leading-snug">{t(c.name)}</p>
            <p className="mt-1 text-[12px] font-semibold text-muted-foreground">{t(c.category)}</p>
            <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[11.5px]">
              <span className="text-muted-foreground"><b className="text-foreground tabular-nums">{c.members}</b> {t({ en: "members", ar: "عضواً" })}</span>
              <span className="font-semibold text-primary">{t(c.nextEvent)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= Internships ================= */

function InternshipsPage() {
  const { t, lang } = useLang();
  const role = useRole();
  const { items } = useCollection<LiveInternship>("internships");
  const [openOnly, setOpenOnly] = useState("__all__");
  const [editMode, setEditMode] = useState(false);
  const canManage = canAct(role ?? undefined, "edit", "internships");

  const columns: Column<LiveInternship>[] = [
    {
      key: "company",
      header: { en: "Opportunity", ar: "الفرصة" },
      sortValue: (i) => searchText(i.company),
      render: (i) => (
        <div className="min-w-0">
          <p className="text-[13px] font-bold">{t(i.company)}</p>
          <p className="text-[11px] text-muted-foreground">{t(i.role ?? L("—", "—"))} · {t(i.field ?? L("—", "—"))}</p>
        </div>
      ),
    },
    {
      key: "paid",
      header: { en: "Compensation", ar: "المقابل" },
      render: (i) => (
        <Badge className={i.paid ? "bg-success/10 text-success border border-success/30 hover:bg-success/10" : "bg-muted text-muted-foreground border border-border hover:bg-muted"}>
          {i.paid ? t({ en: "Paid", ar: "مدفوع" }) : t({ en: "Unpaid", ar: "غير مدفوع" })}
        </Badge>
      ),
    },
    { key: "seats", header: { en: "Seats", ar: "المقاعد" }, headerClassName: "text-center", className: "text-center", sortValue: (i) => i.seats ?? 0, render: (i) => <span className="text-[13px] font-extrabold tabular-nums">{i.seats ?? "—"}</span> },
    { key: "deadline", header: common.deadline, sortValue: (i) => i.deadline ?? "", render: (i) => <span className="text-[12.5px] tabular-nums">{i.deadline ? fmtDate(i.deadline, lang) : "—"}</span> },
    { key: "status", header: common.status, render: (i) => <StatusBadge status={i.status as StatusKey} /> },
    {
      key: "act",
      header: { en: "", ar: "" },
      className: "text-end",
      render: (i) => (
        <Button variant="ghost" size="sm" className="text-primary" disabled={i.status === "closed"}>
          {t({ en: "Apply", ar: "تقديم" })}
        </Button>
      ),
    },
  ];

  const rows = items.filter((i) => openOnly === "__all__" || (openOnly === "open" ? i.status === "open" : i.status === "closed"));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { l: { en: "Placements this year", ar: "تدريبات هذا العام" }, v: internshipsKpis.placedThisYear },
          { l: { en: "Partner companies", ar: "شركات شريكة" }, v: internshipsKpis.partnerCompanies },
          { l: { en: "Avg. duration", ar: "متوسط المدة" }, v: `${internshipsKpis.avgDurationWeeks}w` },
          { l: { en: "Convert to job offers", ar: "التحويل لعروض عمل" }, v: `${internshipsKpis.conversionToJobs}%` },
        ].map((s, i) => (
          <div key={i} className="rounded-xl border border-border bg-card px-4 py-3.5 shadow-sm">
            <p className="text-2xl font-extrabold tabular-nums text-primary">{s.v}</p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-muted-foreground">{t(s.l)}</p>
          </div>
        ))}
      </div>

      {canManage && (
        <ManageToggle
          editMode={editMode}
          onChange={setEditMode}
          title={L("Internship management", "إدارة فرص التدريب")}
          hint={
            editMode
              ? L("Managing live records — changes persist and appear in the public view immediately.", "إدارة السجلات الحية — تُحفظ التغييرات وتظهر في العرض العام فوراً.")
              : L("You have permission to add, edit and archive internship opportunities.", "تملك صلاحية إضافة فرص التدريب وتعديلها وأرشفتها.")
          }
        />
      )}

      {editMode && canManage ? (
        <CrudManager entity={internshipsEntity} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            searchValue={(i) => `${searchText(i.company)} ${searchText(i.role)} ${searchText(i.field)}`}
            searchPlaceholder={{ en: "Search companies and roles…", ar: "ابحث في الشركات والوظائف…" }}
            pageSize={6}
            toolbarExtra={
              <SelectFilter
                value={openOnly}
                onChange={setOpenOnly}
                allLabel={common.all}
                options={[
                  { value: "open", label: { en: "Open", ar: "مفتوحة" } },
                  { value: "closed", label: { en: "Closed", ar: "مغلقة" } },
                ]}
              />
            }
          />
          <DemoNote />
        </>
      )}
    </div>
  );
}
