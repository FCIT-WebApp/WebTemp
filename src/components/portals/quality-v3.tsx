"use client";

/* ============================================================
 * Quality Management — V3 workspaces
 *  - EvidenceReviewPage : Pending submission → Submitted → Under
 *    review → Revision required → Approved, full history, comments,
 *    filters (standard, criterion, department, responsible, status,
 *    academic year), private file versions.
 *  - KpiPage            : strategic KPIs with baseline, target,
 *    actual measurements, frequency, progress and trend.
 * Rules mirror the database triggers (src/lib/workflow.ts).
 * ============================================================ */

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, CheckCircle2, Clock, Download, FileUp, History, MessageSquare, Plus, Search, Target, TrendingDown, TrendingUp,
} from "lucide-react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine, CartesianGrid } from "recharts";
import { useLang, L, fmtDate, fmtDateTime, statusMeta, type LText, type StatusKey } from "@/lib/i18n";
import { useCollection } from "@/lib/collections";
import { canAct, useCurrentUser, useRole, DEMO_ACCOUNTS } from "@/lib/rbac";
import { DATA_MODE } from "@/lib/config";
import { evidenceTransitions, type EvidenceStatus, type Transition } from "@/lib/workflow";
import {
  addEvidenceComment, evidenceFileUrl, getEvidenceHistory, listDirectory, recordKpiMeasurement, registerEvidenceFile,
  type HistoryEntry, type Person,
} from "@/server/actions/quality";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { CrudManager, type EntityDef } from "@/components/platform/crud-manager";

const isLive = false;
const ALL = "__all__";
const EVIDENCE_STATUSES: EvidenceStatus[] = ["pending_submission", "submitted", "under_review", "revision_required", "approved"];
const YEARS = ["2025-2026", "2026-2027"];

function StatusPill({ status }: { status: string }) {
  const { t } = useLang();
  const meta = statusMeta[status as StatusKey];
  const tone = meta?.tone ?? "neutral";
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold",
      tone === "success" && "border-success/25 bg-success/10 text-success",
      tone === "warning" && "border-warning/25 bg-warning/10 text-warning",
      tone === "danger" && "border-danger/25 bg-danger/10 text-danger",
      tone === "info" && "border-secondary/25 bg-secondary/10 text-secondary",
      tone === "neutral" && "border-border bg-muted text-muted-foreground")}>
      {meta ? t(meta.label) : status}
    </span>
  );
}

/** People for pickers: demo personas, or the live people directory. */
function usePeople(): Person[] {
  const [live, setLive] = useState<Person[]>([]);
  useEffect(() => { if (isLive) void listDirectory().then(setLive); }, []);
  if (isLive) return live;
  return DEMO_ACCOUNTS.map((u) => ({ id: u.id, name: u.name, title: u.title, departmentId: u.departmentId ?? null, role: u.role }));
}

function FilterSelect({ label, value, onChange, options }: { label: LText; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  const { t } = useLang();
  return (
    <div className="min-w-[150px] flex-1 space-y-1">
      <Label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t(label)}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-9 bg-card text-[13px]"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{t(L("All", "الكل"))}</SelectItem>
          {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

/* ============================================================
 * Evidence review
 * ============================================================ */

export function EvidenceReviewPage({ focusId }: { focusId?: string }) {
  const { t, lang } = useLang();
  const role = useRole();
  const me = useCurrentUser();
  const { toast } = useToast();
  const { items: evidence, create, update } = useCollection<any>("evidence");
  const { items: standards } = useCollection<any>("standards");
  const { items: criteria } = useCollection<any>("criteria");
  const { items: departments } = useCollection<any>("departments");
  const people = usePeople();
  const personName = (id?: string | null) => {
    const p = people.find((x) => x.id === id);
    return p ? t(p.name) : "—";
  };

  const [q, setQ] = useState("");
  const [f, setF] = useState({ standard: ALL, criterion: ALL, department: ALL, responsible: ALL, status: ALL, year: ALL });
  const [selected, setSelected] = useState<any | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (focusId) setSelected(evidence.find((e) => e.id === focusId) ?? null);
  }, [focusId, evidence.length]);

  const filtered = useMemo(() => evidence.filter((e) => {
    if (f.standard !== ALL && e.standardId !== f.standard) return false;
    if (f.criterion !== ALL && e.criterionId !== f.criterion) return false;
    if (f.department !== ALL && e.departmentId !== f.department) return false;
    if (f.responsible !== ALL && e.responsibleId !== f.responsible) return false;
    if (f.status !== ALL && e.status !== f.status) return false;
    if (f.year !== ALL && e.academicYear !== f.year) return false;
    const s = q.trim().toLowerCase();
    return !s || `${e.title?.en ?? ""} ${e.title?.ar ?? ""}`.toLowerCase().includes(s);
  }), [evidence, f, q]);

  const counts = EVIDENCE_STATUSES.map((s) => ({ s, n: evidence.filter((e) => e.status === s).length }));
  const approved = counts.find((c) => c.s === "approved")!.n;
  const readiness = evidence.length ? Math.round((approved / evidence.length) * 100) : 0;
  const canCreate = canAct(role, "create", "evidence");

  const stdLabel = (id?: string) => { const s = standards.find((x) => x.id === id); return s ? `${s.code} — ${t(s.title)}` : "—"; };
  const critLabel = (id?: string) => { const c = criteria.find((x) => x.id === id); return c ? (c.code ?? t(c.name)) : ""; };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-lg border border-border bg-brand p-4 text-white">
          <p className="text-[11.5px] font-semibold uppercase tracking-wide text-white/70">{t(L("Evidence readiness", "جاهزية الأدلة"))}</p>
          <p className="mt-1 text-3xl font-semibold">{readiness}%</p>
          <p className="text-[12px] text-white/70">{t(L(`${approved} of ${evidence.length} approved`, `${approved} من ${evidence.length} معتمدة`))}</p>
        </div>
        {counts.map(({ s, n }) => (
          <button key={s} type="button" onClick={() => setF((x) => ({ ...x, status: x.status === s ? ALL : s }))}
            className={cn("rounded-lg border bg-card p-4 text-start transition-colors hover:border-brand/30", f.status === s ? "border-brand ring-1 ring-brand" : "border-border")}>
            <p className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground">{t(statusMeta[s as StatusKey].label)}</p>
            <p className="mt-1 text-2xl font-semibold text-brand-ink">{n}</p>
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-[2] space-y-1">
            <Label htmlFor="ev-search" className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t(L("Search", "بحث"))}</Label>
            <div className="relative">
              <Search className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="ev-search" value={q} onChange={(e) => setQ(e.target.value)} className="h-9 ps-8" placeholder={t(L("Evidence title…", "عنوان الدليل…"))} />
            </div>
          </div>
          <FilterSelect label={L("Standard", "المعيار")} value={f.standard} onChange={(v) => setF((x) => ({ ...x, standard: v, criterion: ALL }))}
            options={standards.map((s) => ({ value: s.id, label: `${s.code} — ${t(s.title)}` }))} />
          <FilterSelect label={L("Criterion", "البند")} value={f.criterion} onChange={(v) => setF((x) => ({ ...x, criterion: v }))}
            options={criteria.filter((c) => f.standard === ALL || c.standardId === f.standard).map((c) => ({ value: c.id, label: t(c.name) }))} />
          <FilterSelect label={L("Department", "القسم")} value={f.department} onChange={(v) => setF((x) => ({ ...x, department: v }))}
            options={departments.map((d) => ({ value: d.id, label: t(d.name) }))} />
          <FilterSelect label={L("Responsible", "المسؤول")} value={f.responsible} onChange={(v) => setF((x) => ({ ...x, responsible: v }))}
            options={people.map((p) => ({ value: p.id, label: t(p.name) }))} />
          <FilterSelect label={L("Academic year", "العام الجامعي")} value={f.year} onChange={(v) => setF((x) => ({ ...x, year: v }))}
            options={YEARS.map((y) => ({ value: y, label: y }))} />
          {canCreate && (
            <Button className="h-9 gap-1.5" onClick={() => setCreating(true)}><Plus className="size-4" /> {t(L("New evidence", "دليل جديد"))}</Button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t(L("Evidence", "الدليل"))}</TableHead>
              <TableHead>{t(L("Standard / criterion", "المعيار / البند"))}</TableHead>
              <TableHead>{t(L("Department", "القسم"))}</TableHead>
              <TableHead>{t(L("Responsible", "المسؤول"))}</TableHead>
              <TableHead>{t(L("Due", "الاستحقاق"))}</TableHead>
              <TableHead>{t(L("Status", "الحالة"))}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={6} className="py-12 text-center text-sm text-muted-foreground">{t(L("No evidence matches these filters.", "لا توجد أدلة مطابقة لهذه المرشحات."))}</TableCell></TableRow>
            )}
            {filtered.map((e) => (
              <TableRow key={e.id} className="cursor-pointer" onClick={() => setSelected(e)}>
                <TableCell className="max-w-[320px]">
                  <button type="button" className="block truncate text-start text-[13px] font-semibold text-brand-ink hover:underline">{t(e.title)}</button>
                  {e.reviewNote && e.status === "revision_required" && <p className="truncate text-[11.5px] text-danger">{e.reviewNote}</p>}
                </TableCell>
                <TableCell className="text-[12.5px]">{stdLabel(e.standardId)}{critLabel(e.criterionId) && <span className="text-muted-foreground"> · {critLabel(e.criterionId)}</span>}</TableCell>
                <TableCell className="text-[12.5px]">{t(departments.find((d) => d.id === e.departmentId)?.name) || "—"}</TableCell>
                <TableCell className="text-[12.5px]">{personName(e.responsibleId)}</TableCell>
                <TableCell className="whitespace-nowrap text-[12.5px]">{e.dueOn ? fmtDate(e.dueOn, lang) : "—"}</TableCell>
                <TableCell><StatusPill status={e.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {selected && (
        <EvidenceDetail
          item={evidence.find((x) => x.id === selected.id) ?? selected}
          onClose={() => setSelected(null)}
          personName={personName}
          stdLabel={stdLabel}
          critLabel={critLabel}
          onTransition={(item, tr, note) => {
            const entry = { at: new Date().toISOString(), from: item.status, to: tr.to, by: me?.id ?? null, note: note || null, kind: "status_change" };
            const patch: Record<string, any> = { status: tr.to, reviewNote: note || item.reviewNote || null };
            if (!isLive) patch.history = [...(item.history ?? []), entry];
            const res = update("evidence", item.id, patch, L(`${tr.label.en}: ${item.title?.en}`, `${tr.label.ar}: ${item.title?.ar}`), tr.audit === "edit" ? "edit" : tr.audit);
            if (!res.ok) toast({ title: t(L("Not allowed", "غير مسموح")), description: t(res.error!), variant: "destructive" });
            else toast({ title: t(tr.label), description: t(statusMeta[tr.to as StatusKey].label) });
            return res.ok;
          }}
          onComment={(item, text) => {
            if (!isLive) {
              update("evidence", item.id, { history: [...(item.history ?? []), { at: new Date().toISOString(), by: me?.id ?? null, note: text, kind: "comment" }] },
                L("Comment added", "إضافة تعليق"));
            }
          }}
        />
      )}
      {creating && (
        <EvidenceForm
          standards={standards} criteria={criteria} departments={departments} people={people}
          onClose={() => setCreating(false)}
          onSave={(values) => {
            const res = create("evidence", {
              ...values, status: "pending_submission", academicYear: values.academicYear || "2026-2027",
              ...(isLive ? {} : { history: [{ at: new Date().toISOString(), from: null, to: "pending_submission", by: me?.id ?? null, kind: "status_change" }] }),
            }, L(`Evidence created: ${values.title?.en}`, `إنشاء دليل: ${values.title?.ar}`));
            if (!res.ok) toast({ title: t(L("Not allowed", "غير مسموح")), description: t(res.error!), variant: "destructive" });
            else { toast({ title: t(L("Evidence created", "تم إنشاء الدليل")) }); setCreating(false); }
          }}
        />
      )}
    </div>
  );
}

function EvidenceDetail({ item, onClose, personName, stdLabel, critLabel, onTransition, onComment }: {
  item: any; onClose: () => void; personName: (id?: string | null) => string; stdLabel: (id?: string) => string; critLabel: (id?: string) => string;
  onTransition: (item: any, tr: Transition<EvidenceStatus>, note: string) => boolean; onComment: (item: any, text: string) => void;
}) {
  const { t, lang } = useLang();
  const role = useRole();
  const me = useCurrentUser();
  const { toast } = useToast();
  const [liveHistory, setLiveHistory] = useState<HistoryEntry[] | null>(null);
  const [note, setNote] = useState("");
  const [pendingTr, setPendingTr] = useState<Transition<EvidenceStatus> | null>(null);
  const [comment, setComment] = useState("");
  const [uploading, setUploading] = useState(false);

  const refresh = () => { if (isLive) void getEvidenceHistory(item.id).then(setLiveHistory); };
  useEffect(refresh, [item.id, item.status]);

  const isResponsible = !!me && me.id === item.responsibleId;
  const can = (a: string) => canAct(role, a as any, "evidence", { departmentId: item.departmentId, ownerId: item.responsibleId });
  const transitions = evidenceTransitions(item.status, can, isResponsible);
  const history: any[] = isLive ? liveHistory ?? [] : item.history ?? [];
  const canUpload = ["pending_submission", "revision_required", "submitted"].includes(item.status) && (isResponsible || can("edit"));

  const upload = async (file: File) => {
    if (file.size > 50 * 1024 * 1024) { toast({ title: t(L("File is larger than 50 MB", "حجم الملف أكبر من 50 ميجابايت")), variant: "destructive" }); return; }
    setUploading(true);
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error(t(L("Demo mode stores files in the browser: 2 MB maximum.", "وضع العرض يحفظ الملفات في المتصفح: الحد الأقصى 2 ميجابايت.")));
      const dataUrl = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(file); });
      onComment(item, `${t(L("File uploaded", "رُفع ملف"))}: ${file.name}`);
      patchDemoEvidence(item.id, { file: dataUrl, fileName: file.name });
      toast({ title: t(L("File uploaded", "تم رفع الملف")), description: file.name });
      refresh();
    } catch (e) {
      toast({ title: t(L("Upload failed", "فشل الرفع")), description: String((e as Error).message), variant: "destructive" });
    } finally { setUploading(false); }
  };

  const openFile = async () => {
    const url = isLive ? await evidenceFileUrl(item.id) : item.file;
    if (url) window.open(url, "_blank", "noopener");
    else toast({ title: t(L("No file uploaded yet", "لم يُرفع ملف بعد")) });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <div className="flex items-start justify-between gap-3 pe-6">
            <DialogTitle className="text-lg leading-snug">{t(item.title)}</DialogTitle>
            <StatusPill status={item.status} />
          </div>
          <DialogDescription>{stdLabel(item.standardId)}{critLabel(item.criterionId) ? ` · ${critLabel(item.criterionId)}` : ""}</DialogDescription>
        </DialogHeader>

        <dl className="grid gap-3 rounded-md border border-border bg-muted/30 p-4 text-[13px] sm:grid-cols-3">
          <div><dt className="text-muted-foreground">{t(L("Responsible", "المسؤول"))}</dt><dd className="font-semibold">{personName(item.responsibleId)}</dd></div>
          <div><dt className="text-muted-foreground">{t(L("Reviewer", "المراجع"))}</dt><dd className="font-semibold">{personName(item.reviewerId)}</dd></div>
          <div><dt className="text-muted-foreground">{t(L("Academic year", "العام الجامعي"))}</dt><dd className="font-semibold">{item.academicYear ?? "—"}</dd></div>
          <div><dt className="text-muted-foreground">{t(L("Due", "الاستحقاق"))}</dt><dd className="font-semibold">{item.dueOn ? fmtDate(item.dueOn, lang) : "—"}</dd></div>
          <div><dt className="text-muted-foreground">{t(L("Last updated", "آخر تحديث"))}</dt><dd className="font-semibold">{item.updatedAt ? fmtDateTime(item.updatedAt, lang) : "—"}</dd></div>
          <div><dt className="text-muted-foreground">{t(L("Approved", "تاريخ الاعتماد"))}</dt><dd className="font-semibold">{item.approvedAt ? fmtDateTime(item.approvedAt, lang) : "—"}</dd></div>
        </dl>
        {item.description && <p className="text-[14px] leading-relaxed">{t(item.description)}</p>}
        {item.reviewNote && (
          <p className="flex gap-2 rounded-md border border-warning/30 bg-warning/5 px-3 py-2 text-[13px]"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />{item.reviewNote}</p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={openFile}><Download className="size-4" /> {t(L("Open current file", "فتح الملف الحالي"))}</Button>
          {canUpload && (
            <label className={cn("inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border px-3 text-[13px] font-medium hover:bg-muted", uploading && "pointer-events-none opacity-60")}>
              <FileUp className="size-4" /> {uploading ? t(L("Uploading…", "جارٍ الرفع…")) : t(L("Upload new version", "رفع إصدار جديد"))}
              <input type="file" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ""; }} />
            </label>
          )}
          <span className="flex-1" />
          {transitions.map((tr) => (
            <Button key={tr.to} size="sm" variant={tr.to === "approved" ? "default" : "outline"} className="gap-1.5"
              onClick={() => (tr.noteRequired ? setPendingTr(tr) : onTransition(item, tr, ""))}>
              {tr.to === "approved" ? <CheckCircle2 className="size-4" /> : <Clock className="size-4" />} {t(tr.label)}
            </Button>
          ))}
        </div>
        {pendingTr && (
          <div className="space-y-2 rounded-md border border-border p-3">
            <Label htmlFor="ev-note" className="text-xs font-bold">{t(L("Review comment (required)", "تعليق المراجعة (مطلوب)"))}</Label>
            <Textarea id="ev-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setPendingTr(null)}>{t(L("Cancel", "إلغاء"))}</Button>
              <Button size="sm" disabled={!note.trim()} onClick={() => { if (onTransition(item, pendingTr, note.trim())) { setPendingTr(null); setNote(""); } }}>{t(pendingTr.label)}</Button>
            </div>
          </div>
        )}

        <section>
          <h3 className="mb-3 flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-muted-foreground"><History className="size-4" /> {t(L("Approval history", "سجل الاعتماد"))}</h3>
          {history.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">{isLive && liveHistory === null ? t(L("Loading…", "جارٍ التحميل…")) : t(L("No history yet.", "لا يوجد سجل بعد."))}</p>
          ) : (
            <ol className="space-y-3 border-s border-border ps-4">
              {history.map((h, i) => (
                <li key={i} className="relative text-[13px]">
                  <span className={cn("absolute -start-[21px] top-1 size-2.5 rounded-full", h.kind === "comment" ? "bg-secondary" : "bg-brand")} aria-hidden />
                  <p>
                    <span className="font-semibold">{h.byName ?? personName(h.by)}</span>{" "}
                    {h.kind === "comment"
                      ? <span className="text-muted-foreground">{t(L("commented", "علّق"))}</span>
                      : <>{t(L("moved to", "نقل إلى"))} <StatusPill status={h.to} /></>}
                  </p>
                  {h.note && <p className="mt-0.5 text-muted-foreground">“{h.note}”</p>}
                  <p className="text-[11.5px] text-muted-foreground">{fmtDateTime(h.at, lang)}</p>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-4 flex gap-2">
            <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t(L("Add a comment…", "أضف تعليقاً…"))} aria-label={t(L("Comment", "تعليق"))} />
            <Button variant="outline" className="gap-1.5" disabled={!comment.trim()} onClick={async () => {
              if (isLive) {
                const r = await addEvidenceComment(item.id, comment.trim());
                if (!r.ok) { toast({ title: t(L("Comment not saved", "لم يُحفظ التعليق")), description: r.error, variant: "destructive" }); return; }
                refresh();
              } else onComment(item, comment.trim());
              setComment("");
            }}><MessageSquare className="size-4" /> {t(L("Comment", "تعليق"))}</Button>
          </div>
        </section>
      </DialogContent>
    </Dialog>
  );
}

/** Demo-only helper: attach a file to an evidence record in the browser store. */
function patchDemoEvidence(id: string, patch: Record<string, any>) {
  void import("@/lib/collections").then(({ useCollections }) =>
    useCollections.setState((s) => ({ data: { ...s.data, evidence: (s.data.evidence ?? []).map((x) => (x.id === id ? { ...x, ...patch } : x)) } })));
}

function EvidenceForm({ standards, criteria, departments, people, onClose, onSave }: {
  standards: any[]; criteria: any[]; departments: any[]; people: Person[]; onClose: () => void; onSave: (v: Record<string, any>) => void;
}) {
  const { t } = useLang();
  const [v, setV] = useState<Record<string, any>>({ title: { en: "", ar: "" }, description: { en: "", ar: "" }, academicYear: "2026-2027" });
  const set = (k: string, val: any) => setV((s) => ({ ...s, [k]: val }));
  const valid = v.title.en.trim() && v.title.ar.trim() && v.standardId;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t(L("New evidence item", "عنصر دليل جديد"))}</DialogTitle>
          <DialogDescription>{t(L("The item starts as “pending submission”. The responsible person uploads the document and submits it for review.", "يبدأ العنصر بحالة «بانتظار التقديم»، ثم يرفع المسؤول المستند ويقدّمه للمراجعة."))}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label htmlFor="ev-ten" className="text-xs font-bold">{t(L("Title (English)", "العنوان (إنجليزي)"))} *</Label><Input id="ev-ten" dir="ltr" value={v.title.en} onChange={(e) => set("title", { ...v.title, en: e.target.value })} /></div>
          <div className="space-y-1.5"><Label htmlFor="ev-tar" className="text-xs font-bold">{t(L("Title (Arabic)", "العنوان (عربي)"))} *</Label><Input id="ev-tar" dir="rtl" value={v.title.ar} onChange={(e) => set("title", { ...v.title, ar: e.target.value })} /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="ev-den" className="text-xs font-bold">{t(L("Description (English)", "الوصف (إنجليزي)"))}</Label><Textarea id="ev-den" dir="ltr" rows={2} value={v.description.en} onChange={(e) => set("description", { ...v.description, en: e.target.value })} /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="ev-dar" className="text-xs font-bold">{t(L("Description (Arabic)", "الوصف (عربي)"))}</Label><Textarea id="ev-dar" dir="rtl" rows={2} value={v.description.ar} onChange={(e) => set("description", { ...v.description, ar: e.target.value })} /></div>
          {([
            ["standardId", L("Standard", "المعيار"), standards.map((s) => ({ value: s.id, label: `${s.code} — ${t(s.title)}` })), true],
            ["criterionId", L("Criterion", "البند"), criteria.filter((c) => c.standardId === v.standardId).map((c) => ({ value: c.id, label: t(c.name) })), false],
            ["departmentId", L("Department", "القسم"), departments.map((d) => ({ value: d.id, label: t(d.name) })), false],
            ["responsibleId", L("Responsible person", "المسؤول"), people.map((p) => ({ value: p.id, label: t(p.name) })), false],
            ["academicYear", L("Academic year", "العام الجامعي"), YEARS.map((y) => ({ value: y, label: y })), false],
          ] as const).map(([key, label, opts, req]) => (
            <div key={key} className="space-y-1.5">
              <Label className="text-xs font-bold">{t(label)}{req && " *"}</Label>
              <Select value={v[key] ?? ""} onValueChange={(val) => set(key, val)}>
                <SelectTrigger><SelectValue placeholder={t(L("Select…", "اختر…"))} /></SelectTrigger>
                <SelectContent>{opts.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          ))}
          <div className="space-y-1.5"><Label htmlFor="ev-due" className="text-xs font-bold">{t(L("Due date", "تاريخ الاستحقاق"))}</Label><Input id="ev-due" type="date" value={v.dueOn ?? ""} onChange={(e) => set("dueOn", e.target.value)} /></div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>{t(L("Cancel", "إلغاء"))}</Button>
          <Button disabled={!valid} onClick={() => onSave(v)}>{t(L("Create evidence", "إنشاء الدليل"))}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ============================================================
 * Strategic KPIs
 * ============================================================ */

export const kpisEntity: EntityDef = {
  key: "kpis",
  title: L("Strategic KPIs", "مؤشرات الأداء الاستراتيجية"),
  singular: L("KPI", "مؤشر"),
  icon: Target,
  searchKeys: ["code", "name"],
  columns: [
    { key: "code", label: L("Code", "الرمز"), render: (x) => <span className="text-[12.5px] font-bold text-brand-ink">{x.code}</span> },
    { key: "name", label: L("Indicator", "المؤشر"), render: (x, t) => <span className="block max-w-[300px] truncate text-[13px] font-semibold">{t(x.name)}</span> },
    { key: "baseline", label: L("Baseline", "خط الأساس") },
    { key: "target", label: L("Target", "المستهدف") },
    { key: "frequency", label: L("Frequency", "الدورية") },
  ],
  fields: [
    { key: "code", label: L("Code", "الرمز"), type: "text", required: true },
    { key: "name", label: L("Indicator name", "اسم المؤشر"), type: "lang", required: true },
    { key: "unit", label: L("Unit (e.g. %, students, /5)", "الوحدة (مثال: %، طالب، /5)"), type: "text", required: true },
    { key: "direction", label: L("Better when", "الأفضل عندما"), type: "select", required: true, options: [
      { value: "increase", label: L("Higher", "أعلى") }, { value: "decrease", label: L("Lower", "أقل") },
    ] },
    { key: "baseline", label: L("Baseline value", "قيمة خط الأساس"), type: "number", required: true },
    { key: "target", label: L("Target value", "القيمة المستهدفة"), type: "number", required: true },
    { key: "frequency", label: L("Measurement frequency", "دورية القياس"), type: "select", required: true, options: [
      { value: "monthly", label: L("Monthly", "شهري") }, { value: "quarterly", label: L("Quarterly", "ربع سنوي") },
      { value: "semester", label: L("Per semester", "فصلي") }, { value: "annual", label: L("Annual", "سنوي") },
    ] },
    { key: "departmentId", label: L("Responsible department", "القسم المسؤول"), type: "select", optionsFrom: "departments" },
    { key: "dataSource", label: L("Data source", "مصدر البيانات"), type: "lang" },
  ],
  defaults: { direction: "increase", frequency: "annual", unit: "%", measurements: [] },
};

const FREQ = {
  monthly: L("Monthly", "شهري"), quarterly: L("Quarterly", "ربع سنوي"), semester: L("Per semester", "فصلي"), annual: L("Annual", "سنوي"),
};

export function kpiProgress(k: any): number | null {
  const last = (k.measurements ?? []).at(-1);
  if (!last || k.baseline == null || k.target == null || k.target === k.baseline) return null;
  return Math.max(0, Math.min(100, Math.round((100 * (last.actual - k.baseline)) / (k.target - k.baseline))));
}

function kpiStatus(p: number | null): { label: LText; cls: string } {
  if (p === null) return { label: L("No data", "لا توجد بيانات"), cls: "bg-muted text-muted-foreground" };
  if (p >= 100) return { label: L("Achieved", "متحقق"), cls: "bg-success/10 text-success" };
  if (p >= 60) return { label: L("On track", "على المسار"), cls: "bg-secondary/10 text-secondary" };
  if (p >= 30) return { label: L("At risk", "معرض للخطر"), cls: "bg-warning/10 text-warning" };
  return { label: L("Off track", "متأخر"), cls: "bg-danger/10 text-danger" };
}

export function KpiPage() {
  const { t, lang } = useLang();
  const role = useRole();
  const { toast } = useToast();
  const { items: kpis, update } = useCollection<any>("kpis");
  const { items: departments } = useCollection<any>("departments");
  const [selected, setSelected] = useState<string | null>(null);
  const [manage, setManage] = useState(false);
  const [m, setM] = useState({ period: "", periodEnd: "", actual: "" });
  const sel = kpis.find((k) => k.id === selected) ?? kpis[0];
  const canMeasure = canAct(role, "create", "kpis") || canAct(role, "edit", "kpis");
  const canManage = canAct(role, "edit", "kpis");

  const summary = kpis.map((k) => kpiProgress(k));
  const withData = summary.filter((x): x is number => x !== null);
  const avg = withData.length ? Math.round(withData.reduce((a, b) => a + b, 0) / withData.length) : 0;

  const saveMeasurement = async () => {
    const actual = Number(m.actual);
    if (!sel || !m.period.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(m.periodEnd) || !Number.isFinite(actual)) {
      toast({ title: t(L("Complete all measurement fields", "أكمل جميع حقول القياس")), variant: "destructive" });
      return;
    }
    const entry = { id: `m-${Date.now()}`, period: m.period.trim(), periodEnd: m.periodEnd, actual };
    const nextMeasurements = [...(sel.measurements ?? []).filter((x: any) => x.period !== entry.period), entry]
      .sort((a: any, b: any) => String(a.periodEnd).localeCompare(String(b.periodEnd)));
    if (isLive) {
      const r = await recordKpiMeasurement(sel.id, { period: entry.period, periodEnd: entry.periodEnd, actual });
      if (!r.ok) { toast({ title: t(L("Measurement not saved", "لم يُحفظ القياس")), description: r.error, variant: "destructive" }); return; }
      const { useCollections } = await import("@/lib/collections");
      await useCollections.getState().reload("kpis");
    } else {
      const res = update("kpis", sel.id, { measurements: nextMeasurements }, L(`Recorded ${entry.period} for ${sel.code}`, `تسجيل قياس ${entry.period} للمؤشر ${sel.code}`));
      if (!res.ok) { toast({ title: t(L("Not allowed", "غير مسموح")), description: t(res.error!), variant: "destructive" }); return; }
    }
    toast({ title: t(L("Measurement recorded", "تم تسجيل القياس")) });
    setM({ period: "", periodEnd: "", actual: "" });
  };

  if (manage && canManage) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => setManage(false)}>{t(L("← Back to KPI tracking", "← العودة لمتابعة المؤشرات"))}</Button>
        <CrudManager entity={kpisEntity} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: L("KPIs tracked", "مؤشرات متابَعة"), value: kpis.length },
          { label: L("Average progress", "متوسط التقدم"), value: `${avg}%` },
          { label: L("On track or achieved", "على المسار أو متحقق"), value: withData.filter((p) => p >= 60).length },
          { label: L("At risk / off track", "معرض للخطر / متأخر"), value: withData.filter((p) => p < 60).length },
        ].map((c) => (
          <div key={c.label.en} className="rounded-lg border border-border bg-card p-4">
            <p className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground">{t(c.label)}</p>
            <p className="mt-1 text-2xl font-semibold text-brand-ink">{c.value}</p>
          </div>
        ))}
      </div>
      {canManage && (
        <div className="flex justify-end"><Button variant="outline" onClick={() => setManage(true)}>{t(L("Manage KPI definitions", "إدارة تعريفات المؤشرات"))}</Button></div>
      )}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t(L("Indicator", "المؤشر"))}</TableHead>
                <TableHead className="text-end">{t(L("Baseline", "الأساس"))}</TableHead>
                <TableHead className="text-end">{t(L("Target", "المستهدف"))}</TableHead>
                <TableHead className="text-end">{t(L("Actual", "الفعلي"))}</TableHead>
                <TableHead>{t(L("Progress", "التقدم"))}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {kpis.length === 0 && <TableRow><TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">{t(L("No KPIs defined yet.", "لم تُعرَّف مؤشرات بعد."))}</TableCell></TableRow>}
              {kpis.map((k) => {
                const p = kpiProgress(k);
                const st = kpiStatus(p);
                const last = (k.measurements ?? []).at(-1);
                return (
                  <TableRow key={k.id} onClick={() => setSelected(k.id)} className={cn("cursor-pointer", sel?.id === k.id && "bg-accent/60")}>
                    <TableCell className="max-w-[260px]">
                      <p className="text-[11.5px] font-bold text-brand">{k.code}</p>
                      <p className="truncate text-[13px] font-semibold">{t(k.name)}</p>
                      <p className="text-[11.5px] text-muted-foreground">{t(departments.find((d) => d.id === k.departmentId)?.name) || ""}</p>
                    </TableCell>
                    <TableCell className="text-end text-[13px]">{k.baseline}{k.unit === "%" ? "%" : ""}</TableCell>
                    <TableCell className="text-end text-[13px] font-semibold">{k.target}{k.unit === "%" ? "%" : ""}</TableCell>
                    <TableCell className="text-end text-[13px]">{last ? `${last.actual}${k.unit === "%" ? "%" : ""}` : "—"}</TableCell>
                    <TableCell className="min-w-[150px]">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-brand" style={{ width: `${p ?? 0}%` }} /></div>
                        <span className={cn("rounded px-1.5 py-0.5 text-[10.5px] font-bold", st.cls)}>{t(st.label)}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {sel && (
          <div className="space-y-4 rounded-lg border border-border bg-card p-5">
            <div>
              <p className="text-[11.5px] font-bold text-brand">{sel.code} · {t(FREQ[sel.frequency as keyof typeof FREQ] ?? FREQ.annual)}</p>
              <h3 className="text-[16px] font-semibold text-brand-ink">{t(sel.name)}</h3>
              <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                {sel.direction === "decrease" ? <TrendingDown className="size-4" /> : <TrendingUp className="size-4" />}
                {t(L(`Baseline ${sel.baseline} → target ${sel.target} ${sel.unit ?? ""}`, `خط الأساس ${sel.baseline} ← المستهدف ${sel.target} ${sel.unit ?? ""}`))}
              </p>
            </div>
            <div className="h-56" dir="ltr">
              {(sel.measurements ?? []).length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={[{ period: t(L("Baseline", "الأساس")), actual: sel.baseline }, ...(sel.measurements ?? []).map((x: any) => ({ period: x.period, actual: x.actual }))]} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="var(--line)" vertical={false} />
                    <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} width={40} />
                    <Tooltip />
                    <ReferenceLine y={sel.target} stroke="var(--gold)" strokeDasharray="4 4" label={{ value: t(L("Target", "المستهدف")), fontSize: 11, fill: "var(--gold)" }} />
                    <Line isAnimationActive={false} type="monotone" dataKey="actual" stroke="var(--brand)" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="flex h-full items-center justify-center text-[13px] text-muted-foreground">{t(L("No measurements recorded.", "لم تُسجَّل قياسات."))}</p>
              )}
            </div>
            {canMeasure && (
              <div className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_1fr_0.8fr_auto] sm:items-end">
                <div className="space-y-1"><Label htmlFor="m-p" className="text-[11px] font-bold">{t(L("Period", "الفترة"))}</Label><Input id="m-p" placeholder="2026/27" value={m.period} onChange={(e) => setM({ ...m, period: e.target.value })} /></div>
                <div className="space-y-1"><Label htmlFor="m-e" className="text-[11px] font-bold">{t(L("Period end", "نهاية الفترة"))}</Label><Input id="m-e" type="date" value={m.periodEnd} onChange={(e) => setM({ ...m, periodEnd: e.target.value })} /></div>
                <div className="space-y-1"><Label htmlFor="m-a" className="text-[11px] font-bold">{t(L("Actual", "الفعلي"))}</Label><Input id="m-a" type="number" step="any" value={m.actual} onChange={(e) => setM({ ...m, actual: e.target.value })} /></div>
                <Button onClick={saveMeasurement}>{t(L("Record", "تسجيل"))}</Button>
              </div>
            )}
            <p className="text-[12px] text-muted-foreground">{t(L("Progress = (latest actual − baseline) ÷ (target − baseline).", "التقدم = (آخر قيمة فعلية − خط الأساس) ÷ (المستهدف − خط الأساس)."))}</p>
          </div>
        )}
      </div>
    </div>
  );
}
