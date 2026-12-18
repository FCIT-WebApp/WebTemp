"use client";

import React, { useState } from "react";
import { MonitorCog, Wrench, Wifi, Server, CircleCheck, AlertTriangle, Activity, Send } from "lucide-react";
import type { PortalProps } from "@/components/platform/portal-content";
import { useLang, common, fmtDate, L, type LText, type StatusKey } from "@/lib/i18n";
import { PortalTabs } from "@/components/platform/portal-tabs";
import { PageHeader } from "@/components/platform/page-header";
import { SectionCard, StatusBadge, MiniProgress, DemoNote, SelectFilter, EmptyState } from "@/components/platform/ui-bits";
import { DataTable, type Column } from "@/components/platform/data-table";
import { CrudManager } from "@/components/platform/crud-manager";
import { labsEntity, equipmentEntity, maintenanceEntity } from "@/components/platform/entity-schemas";
import { useCollection } from "@/lib/collections";
import { canAct, useRole } from "@/lib/rbac";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { networkStatus, labsKpis } from "@/lib/data/services";

/* ============================================================
 * Live record shapes. Records in the collections layer may come
 * from the seed data, the report-issue dialog below, or the
 * generic CrudManager editor — so bilingual fields may be
 * LText objects or plain strings.
 * ============================================================ */

type LiveLab = {
  id: string;
  name: LText | string;
  code?: string;
  room?: string;
  capacity?: number;
  pcs?: number;
  utilization?: number;
  status: string;
  responsible?: LText | string;
  dep?: string;
};

type LiveEquipment = {
  id: string;
  item: LText | string;
  lab?: string;
  count?: number;
  condition?: LText | string;
  year?: number;
  status: string;
};

type LiveMaintenance = {
  id: string;
  lab?: string;
  issue?: LText | string;
  reported?: string;
  priority?: LText | string;
  status: string;
  assignee?: LText | string;
};

/** Flatten a bilingual field for text search. */
const searchText = (v: LText | string | undefined): string =>
  typeof v === "string" ? v : v ? `${v.en} ${v.ar}` : "";

/** Priority labels accept both LText and CrudManager select keys. */
function priorityText(v: LText | string | undefined): LText | string {
  if (v === "high") return L("High", "عالية");
  if (v === "medium") return L("Medium", "متوسطة");
  if (v === "low") return L("Low", "منخفضة");
  return v ?? L("—", "—");
}

const isHighPriority = (v: LText | string | undefined): boolean =>
  v === "high" || (typeof v === "object" && (v?.en === "High" || v?.ar === "عالية"));

const ISSUE_PRIORITIES = [
  { value: "high", label: L("High", "عالية") },
  { value: "medium", label: L("Medium", "متوسطة") },
  { value: "low", label: L("Low", "منخفضة") },
];

const TABS = [
  { value: "directory", label: { en: "Laboratory Directory", ar: "دليل المعامل" } },
  { value: "equipment", label: { en: "Equipment Inventory", ar: "جرد التجهيزات" } },
  { value: "maintenance", label: { en: "Maintenance & Network", ar: "الصيانة والشبكة" } },
];

export function LabsPortal({ page }: PortalProps) {
  const active = TABS.some((x) => x.value === page) ? page : "directory";
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={{ en: "C4 building — 10 labs", ar: "مبنى C4 — 10 معامل" }}
        title={{ en: "Labs & Facilities Portal", ar: "بوابة المعامل والتجهيزات" }}
        description={{
          en: "Laboratory directory, equipment inventory, maintenance workflow and network status for the faculty's computing infrastructure.",
          ar: "دليل المعامل وجرد التجهيزات ومسار الصيانة وحالة الشبكة للبنية التقنية للكلية.",
        }}
      />
      <PortalTabs portal="labs" tabs={TABS} />
      <div className="pt-1">
        {active === "directory" && <DirectoryPage />}
        {active === "equipment" && <EquipmentPage />}
        {active === "maintenance" && <MaintenancePage />}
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

/* ================= Directory ================= */

function DirectoryPage() {
  const { t } = useLang();
  const role = useRole();
  const { items: labs } = useCollection<LiveLab>("labs");
  const { items: deps } = useCollection("departments");
  const [dep, setDep] = useState("__all__");
  const [editMode, setEditMode] = useState(false);
  const canManage = canAct(role ?? undefined, "edit", "labs");

  const rows = labs.filter((l) => dep === "__all__" || l.dep === dep);
  const totalPcs = labs.reduce((a, l) => a + (l.pcs ?? 0), 0);
  const avgUtil = labs.length ? Math.round(labs.reduce((a, l) => a + (l.utilization ?? 0), 0) / labs.length) : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { l: { en: "Laboratories", ar: "المعامل" }, v: labs.length },
          { l: { en: "Workstations", ar: "محطات العمل" }, v: totalPcs.toLocaleString() },
          { l: { en: "Avg. utilization", ar: "متوسط الاستغلال" }, v: `${avgUtil}%` },
          { l: { en: "Network uptime", ar: "جاهزية الشبكة" }, v: `${labsKpis.uptime}%` },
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
          title={L("Laboratory management", "إدارة المعامل")}
          hint={
            editMode
              ? L("Managing live records — changes persist and appear in the directory immediately.", "إدارة السجلات الحية — تُحفظ التغييرات وتظهر في الدليل فوراً.")
              : L("You have permission to add, edit and archive laboratories.", "تملك صلاحية إضافة المعامل وتعديلها وأرشفتها.")
          }
        />
      )}

      {editMode && canManage ? (
        <CrudManager entity={labsEntity} />
      ) : (
        <>
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-bold text-muted-foreground">{t(L(`${rows.length} laboratories`, `${rows.length} معاملاً`))}</p>
            <SelectFilter
              value={dep}
              onChange={setDep}
              allLabel={common.allDepartments}
              options={deps.map((d: any) => ({ value: d.id as string, label: d.name as LText }))}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((l) => (
              <div key={l.id} className={cn("flex flex-col rounded-xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-md", l.status === "under_maintenance" && "border-warning/40")}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <MonitorCog className="size-5" />
                    </span>
                    <div>
                      <p className="text-[14px] font-extrabold leading-tight">{t(l.name)}</p>
                      <p className="text-[11px] text-muted-foreground">{l.code ?? "—"} · {l.room ?? "—"}</p>
                    </div>
                  </div>
                  <StatusBadge status={l.status as StatusKey} />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-lg bg-muted/50 px-2 py-2">
                    <p className="text-[15px] font-extrabold tabular-nums">{l.capacity ?? "—"}</p>
                    <p className="text-[10px] font-semibold text-muted-foreground">{t({ en: "Seats", ar: "مقعداً" })}</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 px-2 py-2">
                    <p className="text-[15px] font-extrabold tabular-nums">{l.pcs ?? "—"}</p>
                    <p className="text-[10px] font-semibold text-muted-foreground">{t({ en: "PCs", ar: "حاسوباً" })}</p>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-[10.5px] font-bold">
                    <span className="text-muted-foreground">{t({ en: "Weekly utilization", ar: "الاستغلال الأسبوعي" })}</span>
                    <span className="text-primary">{l.utilization ?? 0}%</span>
                  </div>
                  <MiniProgress value={l.utilization ?? 0} />
                </div>
                <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
                  <span className="text-[10.5px] font-semibold text-muted-foreground">{t({ en: "Responsible", ar: "المسؤول" })}:</span>
                  <span className="text-[11.5px] font-bold">{t(l.responsible ?? L("—", "—"))}</span>
                </div>
              </div>
            ))}
          </div>

          {rows.length === 0 && (
            <EmptyState
              icon={MonitorCog}
              title={L("No labs match this filter", "لا توجد معامل مطابقة لهذا التصفية")}
              sub={L("Try another department or clear the filter to see all laboratories.", "جرّب قسماً آخر أو امسح التصفية لعرض جميع المعامل.")}
            />
          )}
        </>
      )}
    </div>
  );
}

/* ================= Equipment ================= */

function EquipmentPage() {
  const { t, lang } = useLang();
  const role = useRole();
  const { items } = useCollection<LiveEquipment>("equipment");
  const [editMode, setEditMode] = useState(false);
  const canManage = canAct(role ?? undefined, "edit", "equipment");

  const columns: Column<LiveEquipment>[] = [
    {
      key: "item",
      header: { en: "Item", ar: "البند" },
      sortValue: (e) => searchText(e.item),
      render: (e) => (
        <div className="min-w-0">
          <p className="max-w-[240px] truncate text-[13px] font-bold">{t(e.item)}</p>
          <p className="text-[11px] text-muted-foreground">{e.year ? t(L(`Purchased ${e.year}`, `شراء ${e.year}`)) : "—"}</p>
        </div>
      ),
    },
    { key: "lab", header: { en: "Lab", ar: "المعمل" }, render: (e) => <span className="text-[12px] font-semibold">{e.lab ?? "—"}</span> },
    { key: "count", header: { en: "Units", ar: "الوحدات" }, sortValue: (e) => e.count ?? 0, headerClassName: "text-center", className: "text-center", render: (e) => <span className="text-[13px] font-extrabold tabular-nums">{e.count ?? "—"}</span> },
    { key: "condition", header: { en: "Condition", ar: "الحالة" }, render: (e) => <Badge variant="outline">{t(e.condition ?? L("—", "—"))}</Badge> },
    { key: "status", header: common.status, render: (e) => <StatusBadge status={e.status as StatusKey} /> },
  ];

  const maintenanceCount = items.filter((e) => e.status === "maintenance" || e.status === "under_maintenance").length;

  return (
    <div className="space-y-4">
      {canManage && (
        <ManageToggle
          editMode={editMode}
          onChange={setEditMode}
          title={L("Equipment inventory management", "إدارة جرد التجهيزات")}
          hint={
            editMode
              ? L("Managing live records — changes persist and appear in the inventory immediately.", "إدارة السجلات الحية — تُحفظ التغييرات وتظهر في الجرد فوراً.")
              : L("You have permission to add, edit and archive equipment records.", "تملك صلاحية إضافة التجهيزات وتعديلها وأرشفتها.")
          }
        />
      )}

      {editMode && canManage ? (
        <CrudManager entity={equipmentEntity} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={items}
            searchValue={(e) => `${searchText(e.item)} ${e.lab ?? ""}`}
            searchPlaceholder={{ en: "Search equipment…", ar: "ابحث في التجهيزات…" }}
            pageSize={8}
          />
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { l: { en: "Total asset value", ar: "إجمالي قيمة الأصول" }, v: L("EGP 42.6M", "42.6 مليون ج.م") },
              { l: { en: "Assets under maintenance", ar: "أصول تحت الصيانة" }, v: L(`${maintenanceCount} item groups`, `${maintenanceCount} مجموعات`) },
              { l: { en: "Next audit", ar: "الجرد القادم" }, v: L(`Jan 2027 · ${fmtDate("2027-01-10", lang).split(" ")[0]}`, "يناير 2027") },
            ].map((s, i) => (
              <SectionCard key={i} className="text-center">
                <p className="text-xl font-extrabold text-primary">{t(s.v)}</p>
                <p className="mt-1 text-[11.5px] font-semibold text-muted-foreground">{t(s.l)}</p>
              </SectionCard>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ================= Maintenance & network ================= */

function ReportIssueDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t } = useLang();
  const { toast } = useToast();
  const { items: labsList } = useCollection("labs");
  const { create } = useCollection("maintenance");
  const [lab, setLab] = useState("");
  const [issueEn, setIssueEn] = useState("");
  const [issueAr, setIssueAr] = useState("");
  const [priority, setPriority] = useState("medium");

  const reset = () => {
    setLab("");
    setIssueEn("");
    setIssueAr("");
    setPriority("medium");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lab) {
      toast({
        title: t(L("Required field missing", "حقل مطلوب ناقص")),
        description: t(L("Please choose the laboratory.", "يرجى اختيار المعمل.")),
        variant: "destructive",
      });
      return;
    }
    const id = `MTN-${Math.floor(100 + Math.random() * 900)}`;
    const p = ISSUE_PRIORITIES.find((x) => x.value === priority)!;
    const issue = L(issueEn.trim() || issueAr.trim(), issueAr.trim() || issueEn.trim());
    const res = create(
      "maintenance",
      {
        id,
        lab,
        issue,
        reported: new Date().toISOString().slice(0, 10),
        priority: p.label,
        status: "open",
        assignee: L("—", "—"),
      },
      L(`Reported maintenance issue ${id} in lab ${lab}`, `الإبلاغ عن مشكلة صيانة ${id} في المعمل ${lab}`)
    );
    if (!res.ok) {
      toast({
        title: t(L("Could not report the issue", "تعذر تسجيل البلاغ")),
        description: t(res.error ?? L("Please try again.", "حاول مرة أخرى.")),
        variant: "destructive",
      });
      return;
    }
    toast({
      title: t(L("Issue reported", "تم تسجيل البلاغ")),
      description: t(L(`Ticket ${id} created — the technical team will schedule the fix.`, `تم إنشاء التذكرة ${id} — سيجدول الفريق الفني المعالجة.`)),
    });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-gold/20 text-primary">
              <Wrench className="size-4.5" />
            </span>
            {t(L("Report a maintenance issue", "الإبلاغ عن مشكلة صيانة"))}
          </DialogTitle>
          <DialogDescription>
            {t(L("A maintenance ticket is created immediately and appears on the status board.", "تُنشأ تذكرة صيانة فوراً وتظهر في لوحة الحالة."))}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={submit}>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">
              {t(L("Laboratory", "المعمل"))}<span className="ms-1 text-danger">*</span>
            </Label>
            <Select value={lab} onValueChange={setLab}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t(L("Select lab…", "اختر المعمل…"))} />
              </SelectTrigger>
              <SelectContent>
                {labsList.map((l: any) => (
                  <SelectItem key={l.id} value={l.code ?? l.id}>
                    {l.code ?? l.id} — {t(l.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">
              {t(L("Issue description (English)", "وصف المشكلة (إنجليزي)"))}<span className="ms-1 text-danger">*</span>
            </Label>
            <Textarea
              required
              rows={2}
              value={issueEn}
              onChange={(e) => setIssueEn(e.target.value)}
              placeholder="PC seats 12–17 fail to boot"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">{t(L("Issue description (Arabic)", "وصف المشكلة (عربي)"))}</Label>
            <Textarea
              dir="rtl"
              rows={2}
              value={issueAr}
              onChange={(e) => setIssueAr(e.target.value)}
              placeholder="مقاعد 12–17 لا تعمل"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">{t(L("Priority", "الأولوية"))}</Label>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ISSUE_PRIORITIES.map((p) => (
                  <SelectItem key={p.value} value={p.value}>{t(p.label)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t(common.cancel)}</Button>
            <Button type="submit" className="gap-1.5">
              <Send className="size-4" />
              {t(L("Report issue", "تسجيل البلاغ"))}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function MaintenancePage() {
  const { t, lang } = useLang();
  const role = useRole();
  const { items } = useCollection<LiveMaintenance>("maintenance");
  const [editMode, setEditMode] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const canManage = canAct(role ?? undefined, "edit", "maintenance");
  const canReport = canAct(role ?? undefined, "create", "maintenance");

  const columns: Column<LiveMaintenance>[] = [
    { key: "id", header: { en: "Ticket", ar: "التذكرة" }, sortValue: (m) => m.id, render: (m) => <span className="text-[12.5px] font-extrabold text-primary">{m.id}</span> },
    { key: "lab", header: { en: "Lab", ar: "المعمل" }, render: (m) => <span className="text-[12.5px] font-semibold">{m.lab ?? "—"}</span> },
    { key: "issue", header: { en: "Issue", ar: "المشكلة" }, render: (m) => <span className="text-[12.5px]">{t(m.issue ?? L("—", "—"))}</span> },
    { key: "reported", header: { en: "Reported", ar: "تاريخ البلاغ" }, sortValue: (m) => m.reported ?? "", render: (m) => <span className="text-[12px] tabular-nums">{m.reported ? fmtDate(m.reported, lang) : "—"}</span> },
    { key: "priority", header: common.priority, render: (m) => <Badge variant="outline" className={isHighPriority(m.priority) ? "border-danger/40 text-danger" : ""}>{t(priorityText(m.priority))}</Badge> },
    { key: "status", header: common.status, render: (m) => <StatusBadge status={m.status as StatusKey} /> },
    { key: "assignee", header: { en: "Assignee", ar: "المكلف" }, render: (m) => <span className="text-[12px] text-muted-foreground">{t(m.assignee ?? L("—", "—"))}</span> },
  ];

  const networkPanels = (
    <>
      <SectionCard title={{ en: "Network & Infrastructure Status", ar: "حالة الشبكة والبنية" }}>
        <ul className="space-y-3">
          {networkStatus.map((n, i) => (
            <li key={i} className="rounded-lg border border-border bg-background px-3.5 py-3">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-[12.5px] font-bold">
                  {n.status === "operational" ? <CircleCheck className="size-4 text-success" /> : <AlertTriangle className="size-4 text-warning" />}
                  {t(n.component)}
                </p>
                <span className={cn("text-[13px] font-extrabold tabular-nums", n.uptime >= 99.5 ? "text-success" : "text-warning")}>
                  {n.uptime}%
                </span>
              </div>
              <MiniProgress value={n.uptime} color={n.uptime >= 99.5 ? "#26966D" : "#D99A35"} className="mt-2" />
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title={{ en: "Infrastructure Snapshot", ar: "لمحة البنية" }}>
        <div className="grid grid-cols-2 gap-3">
          {[
            { icon: Wifi, l: { en: "Wi-Fi coverage", ar: "تغطية الواي فاي" }, v: { en: "100% indoor", ar: "100% داخلي" } },
            { icon: Server, l: { en: "Virtualization hosts", ar: "خوادم افتراضية" }, v: { en: "6 clusters", ar: "6 عناقيد" } },
            { icon: Activity, l: { en: "Helpdesk response", ar: "استجابة الدعم" }, v: { en: "< 4 hours", ar: "أقل من 4 ساعات" } },
            { icon: MonitorCog, l: { en: "Smart classrooms", ar: "قاعات ذكية" }, v: { en: "18 rooms", ar: "18 قاعة" } },
          ].map((s, i) => (
            <div key={i} className="rounded-lg border border-border bg-background p-3.5">
              <s.icon className="size-4.5 text-secondary" />
              <p className="mt-2 text-[13px] font-extrabold">{t(s.v)}</p>
              <p className="text-[10.5px] text-muted-foreground">{t(s.l)}</p>
            </div>
          ))}
        </div>
      </SectionCard>
    </>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/40 bg-gold/[0.07] px-5 py-4">
        <div className="flex items-center gap-3">
          <Wrench className="size-5 text-primary" />
          <p className="text-[13px] font-semibold text-primary">
            {t({ en: "Scheduled: labs building network maintenance — Friday 6:00–9:00 AM (Wi-Fi upgrade).", ar: "مجدول: صيانة شبكة مبنى المعامل — الجمعة 6:00–9:00 صباحاً (ترقية الواي فاي)." })}
          </p>
        </div>
        {canReport && (
          <Button size="sm" className="gap-2 bg-gold text-primary hover:bg-gold/90" onClick={() => setReportOpen(true)}>
            <Wrench className="size-4" />
            {t({ en: "Report an issue", ar: "الإبلاغ عن مشكلة" })}
          </Button>
        )}
      </div>

      {canManage && (
        <ManageToggle
          editMode={editMode}
          onChange={setEditMode}
          title={L("Maintenance management", "إدارة الصيانة")}
          hint={
            editMode
              ? L("Managing live tickets — changes persist and appear on the status board immediately.", "إدارة التذاكر الحية — تُحفظ التغييرات وتظهر في لوحة الحالة فوراً.")
              : L("You have permission to add, edit and archive maintenance requests.", "تملك صلاحية إضافة طلبات الصيانة وتعديلها وأرشفتها.")
          }
        />
      )}

      {editMode && canManage ? (
        <>
          <CrudManager entity={maintenanceEntity} />
          <div className="grid gap-5 sm:grid-cols-2">{networkPanels}</div>
        </>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <DataTable
            columns={columns}
            rows={items}
            searchValue={(m) => `${m.id} ${searchText(m.issue)} ${m.lab ?? ""}`}
            searchPlaceholder={{ en: "Search tickets…", ar: "ابحث في التذاكر…" }}
            pageSize={5}
          />
          <div className="space-y-5">{networkPanels}</div>
        </div>
      )}
      <DemoNote />
      <ReportIssueDialog open={reportOpen} onOpenChange={setReportOpen} />
    </div>
  );
}
