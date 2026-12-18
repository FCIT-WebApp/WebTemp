"use client";

/* Searchable audit report.
 * Live mode: the database audit_log (written by triggers, immutable),
 * read through a server action that requires audit.view.
 * Demo mode: the browser-local demonstration trail. */

import { Fragment, useEffect, useMemo, useState } from "react";
import { ChevronDown, Download, History, RefreshCw, Search } from "lucide-react";
import { useLang, L, fmtDateTime } from "@/lib/i18n";
import { useCollections } from "@/lib/collections";
import { canAct, useRole } from "@/lib/rbac";
import { DATA_MODE } from "@/lib/config";
import { listAuditLog } from "@/server/actions/records";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Row = {
  id: string; time: string; actor: string; action: string; entity: string; target: string; summary: string;
  changed: string[]; before: Record<string, unknown> | null; after: Record<string, unknown> | null; ip?: string | null;
};

const ACTIONS = ["create", "update", "edit", "delete", "soft_delete", "archive", "restore", "submit", "approve", "reject", "publish",
  "unpublish", "permission_change", "login", "logout", "export", "password_reset"];
const TONE: Record<string, string> = {
  create: "bg-primary/10 text-primary", publish: "bg-success/10 text-success", approve: "bg-success/10 text-success",
  delete: "bg-danger/10 text-danger", soft_delete: "bg-warning/10 text-warning", archive: "bg-warning/10 text-warning",
  reject: "bg-danger/10 text-danger", unpublish: "bg-warning/10 text-warning", permission_change: "bg-crimson/10 text-crimson",
};
const ALL = "__all__";
// Both live and demo modes read the audit log through the server action.
const isLive = true;

function diffKeys(a: Record<string, unknown> | null, b: Record<string, unknown> | null): string[] {
  if (!a || !b) return [];
  return Object.keys({ ...a, ...b }).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]) && !["updatedAt", "updatedBy"].includes(k));
}

function short(v: unknown): string {
  if (v === null || v === undefined) return "—";
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s.length > 120 ? `${s.slice(0, 117)}…` : s;
}

export function AuditReport() {
  const { t, lang } = useLang();
  const role = useRole();
  const local = useCollections((s) => s.audit);
  const [liveRows, setLiveRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [action, setAction] = useState(ALL);
  const [entity, setEntity] = useState(ALL);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const loadLive = () => {
    if (!isLive) return;
    setError(null);
    void listAuditLog({
      q: q || undefined, action: action === ALL ? undefined : action, entity: entity === ALL ? undefined : entity,
      from: from || undefined, to: to ? `${to}T23:59:59` : undefined, limit: 300,
    }).then((res) => {
      if (!res.ok) { setError(res.error); setLiveRows([]); return; }
      setLiveRows((res.items ?? []).map((r: any) => ({
        id: String(r.id), time: r.occurred_at, actor: r.actor_email ?? r.actor_id ?? "system", action: r.action, entity: r.entity,
        target: r.record_id ?? "", summary: r.summary ?? "", changed: r.changed_fields ?? [], before: r.old_values, after: r.new_values, ip: r.request_ip,
      })));
    });
  };
  useEffect(loadLive, [action, entity, from, to]);

  const demoRows: Row[] = useMemo(() => local.map((e) => ({
    id: e.id, time: e.time, actor: e.actor, action: e.action, entity: e.entity, target: e.target, summary: t(e.summary),
    changed: diffKeys(e.before ?? null, e.after ?? null), before: e.before ?? null, after: e.after ?? null,
  })), [local, t]);

  const rows = (isLive ? liveRows ?? [] : demoRows).filter((r) => {
    if (isLive) return true; // filtered on the server
    if (action !== ALL && r.action !== action) return false;
    if (entity !== ALL && r.entity !== entity) return false;
    if (from && r.time.slice(0, 10) < from) return false;
    if (to && r.time.slice(0, 10) > to) return false;
    const s = q.trim().toLowerCase();
    return !s || `${r.actor} ${r.entity} ${r.target} ${r.summary}`.toLowerCase().includes(s);
  });
  const entities = [...new Set((isLive ? liveRows ?? [] : demoRows).map((r) => r.entity))].sort();
  const canExport = canAct(role, "export", "audit") || canAct(role, "view", "audit");

  const exportCsv = () => {
    const head = ["time", "actor", "action", "entity", "record", "changed_fields", "summary"];
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = [head.join(","), ...rows.map((r) => [r.time, r.actor, r.action, r.entity, r.target, r.changed.join(" "), r.summary].map((x) => esc(String(x ?? ""))).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-lg border border-border bg-card">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="flex items-center gap-2 text-[15px] font-semibold text-brand-ink"><History className="size-4" /> {t(L("Audit log", "سجل التدقيق"))}</h2>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            {isLive
              ? t(L("Database trail written by triggers — append-only, cannot be edited or deleted.", "سجل قاعدة البيانات تكتبه المشغلات — للإضافة فقط ولا يمكن تعديله أو حذفه."))
              : t(L("Demonstration trail of actions performed in this browser.", "سجل تجريبي للعمليات المنفذة في هذا المتصفح."))}
          </p>
        </div>
        <div className="flex gap-2">
          {isLive && <Button variant="outline" size="sm" className="gap-1.5" onClick={loadLive}><RefreshCw className="size-3.5" /> {t(L("Refresh", "تحديث"))}</Button>}
          {canExport && <Button variant="outline" size="sm" className="gap-1.5" onClick={exportCsv} disabled={!rows.length}><Download className="size-3.5" /> CSV</Button>}
        </div>
      </header>

      <div className="flex flex-wrap items-end gap-3 border-b border-border px-5 py-4">
        <div className="min-w-[220px] flex-[2] space-y-1">
          <Label htmlFor="audit-q" className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t(L("Search", "بحث"))}</Label>
          <form className="relative" onSubmit={(e) => { e.preventDefault(); loadLive(); }}>
            <Search className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input id="audit-q" className="h-9 ps-8" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(L("Actor, record, entity…", "المستخدم، السجل، الكيان…"))} />
          </form>
        </div>
        {[
          { id: "a", label: L("Action", "الإجراء"), value: action, set: setAction, opts: ACTIONS },
          { id: "e", label: L("Entity", "الكيان"), value: entity, set: setEntity, opts: entities },
        ].map((f) => (
          <div key={f.id} className="min-w-[150px] flex-1 space-y-1">
            <Label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t(f.label)}</Label>
            <Select value={f.value} onValueChange={f.set}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t(L("All", "الكل"))}</SelectItem>
                {f.opts.map((o) => <SelectItem key={o} value={o}>{o.replace(/_/g, " ")}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        ))}
        <div className="space-y-1"><Label htmlFor="audit-from" className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t(L("From", "من"))}</Label><Input id="audit-from" type="date" className="h-9" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="audit-to" className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t(L("To", "إلى"))}</Label><Input id="audit-to" type="date" className="h-9" value={to} onChange={(e) => setTo(e.target.value)} /></div>
      </div>

      {error && <p className="px-5 py-3 text-[13px] text-danger">{error}</p>}
      {isLive && liveRows === null ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">{t(L("Loading…", "جارٍ التحميل…"))}</p>
      ) : rows.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">{t(L("No audit entries match these filters.", "لا توجد قيود مطابقة."))}</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.slice(0, 300).map((r) => (
            <Fragment key={r.id}>
              <li>
                <button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id}
                  className="flex w-full flex-wrap items-center gap-3 px-5 py-3 text-start hover:bg-muted/40">
                  <span className={cn("rounded px-2 py-0.5 text-[10.5px] font-bold uppercase", TONE[r.action] ?? "bg-secondary/10 text-secondary")}>{r.action.replace(/_/g, " ")}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold">{r.summary || `${r.entity} ${r.target}`}</span>
                    <span className="block truncate text-[11.5px] text-muted-foreground" dir="ltr">{r.actor} · {r.entity} · {r.target}{r.changed.length ? ` · ${r.changed.slice(0, 5).join(", ")}` : ""}</span>
                  </span>
                  <span className="text-[11.5px] tabular-nums text-muted-foreground">{fmtDateTime(r.time, lang)}</span>
                  <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open === r.id && "rotate-180")} aria-hidden />
                </button>
              </li>
              {open === r.id && (
                <li className="bg-muted/30 px-5 py-3">
                  {r.changed.length > 0 ? (
                    <table className="w-full text-[12px]" dir="ltr">
                      <thead><tr className="text-start text-muted-foreground"><th className="py-1 pe-3 text-start font-semibold">Field</th><th className="py-1 pe-3 text-start font-semibold">Before</th><th className="py-1 text-start font-semibold">After</th></tr></thead>
                      <tbody>
                        {r.changed.map((k) => (
                          <tr key={k} className="border-t border-border align-top">
                            <td className="py-1 pe-3 font-mono">{k}</td>
                            <td className="py-1 pe-3 text-danger">{short(r.before?.[k])}</td>
                            <td className="py-1 text-success">{short(r.after?.[k])}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="text-[12px] text-muted-foreground">{t(L("No field-level changes recorded for this event.", "لا توجد تغييرات على مستوى الحقول لهذا الحدث."))}</p>
                  )}
                  {r.ip && <p className="mt-2 text-[11.5px] text-muted-foreground" dir="ltr">IP {r.ip}</p>}
                </li>
              )}
            </Fragment>
          ))}
        </ul>
      )}
    </section>
  );
}
