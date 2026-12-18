"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus, Search, Pencil, Trash2, Eye, Archive, ArchiveRestore, MoreHorizontal,
  FileText, ChevronLeft, ChevronRight, Inbox, Image as ImageIcon, Upload,
  AlertTriangle, Check, X, Send, CheckCircle2, Globe, Undo2, CalendarClock, ArrowUp as ArrowUpIcon, ArrowDown as ArrowDownIcon,
} from "lucide-react";
import { contentTransitions, contentEditPermission, PENDING_REVISION, SELF_SERVICE_FIELDS, type Transition, type ContentStatus } from "@/lib/workflow";
import { useSession } from "@/lib/rbac";
import { DocumentField, ImageField, LangListField, MediaListField, TagsField } from "./field-editors";
import { DATA_MODE } from "@/lib/config";
import { useLang, L, loc, type LText, statusMeta, type StatusKey } from "@/lib/i18n";
import { canAct, useRole, type CrudAction } from "@/lib/rbac";
import { useCollection, useCollections } from "@/lib/collections";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";

/* ============================================================
 * Generic CRUD manager — one component drives the admin
 * interface of every managed entity (news, staff, standards,
 * evidence, labs, ...). Configured by EntityDef schemas.
 * ============================================================ */

export type FieldType =
  | "text" | "textarea" | "number" | "date" | "select"
  | "lang" | "langtext" | "image" | "file" | "boolean" | "status" | "datetime"
  | "media" | "document" | "langlist" | "tags" | "multiselect" | "slug" | "sections";

export type FieldOption = { value: string; label: LText | string };

export type FieldDef = {
  key: string;
  label: LText;
  type: FieldType;
  required?: boolean;
  options?: FieldOption[];
  /** Resolve options live from another managed collection (e.g. "blog_categories"). */
  optionsFrom?: string;
  /** Record key holding the option label (name | title | label fallback chain). */
  optionLabelKey?: string;
  hint?: LText;
  wide?: boolean;
};

export type ColumnDef = {
  key: string;
  label: LText | string;
  render?: (item: any, t: (v: LText | string) => string) => React.ReactNode;
};

export type EntityDef = {
  key: string;
  title: LText;
  singular: LText;
  icon: React.ElementType;
  columns: ColumnDef[];
  fields: FieldDef[];
  searchKeys: string[];
  filters?: { key: string; label: LText; options?: FieldOption[]; optionsFrom?: string; optionLabelKey?: string }[];
  defaults?: Record<string, any>;
  /**
   * Publishing workflow (Draft → Under review → Approved → Published).
   * previewPath returns the public URL of a record for "Preview".
   */
  workflow?: { previewPath?: (item: any) => string | null };
};

const WORKFLOW_FIELDS: FieldDef[] = [
  { key: "publishAt", label: L("Publish on (schedule, optional)", "النشر في (جدولة، اختياري)"), type: "datetime",
    hint: L("Leave empty to publish immediately when approved.", "اتركه فارغاً للنشر فور الاعتماد.") },
  { key: "expiresAt", label: L("Unpublish on (optional)", "إلغاء النشر في (اختياري)"), type: "datetime" },
];

const TRANSITION_ICONS: Record<string, React.ElementType> = {
  submit: Send, approve: CheckCircle2, publish: Globe, unpublish: Undo2, reject: Undo2, archive: Archive, restore: ArchiveRestore,
};

/* ---------- Image picker assets (bundled campus media) ---------- */

const CAMPUS_ASSETS = [
  "/campus/faculty-hero.jpg", "/campus/faculty-lab.jpg", "/campus/faculty-students.jpg",
  "/campus/faculty-cs1.jpg", "/campus/faculty-cs2.jpg", "/campus/faculty-cs3.jpg",
  "/campus/innovation-hub.jpg", "/campus/campus-living.jpg", "/campus/sports.jpg",
  "/campus/vision.jpg", "/campus/home-hero.jpg", "/campus/community.jpg",
  "/campus/video-promo.jpg",
];

function StatusBadgeCell({ status }: { status?: StatusKey | string }) {
  const { t } = useLang();
  const meta = statusMeta[status as StatusKey];
  if (!meta) return <span className="text-xs text-muted-foreground">—</span>;
  const tone = meta.tone;
  const cls =
    tone === "success" ? "bg-success/12 text-success border-success/25" :
    tone === "warning" ? "bg-warning/12 text-warning border-warning/25" :
    tone === "danger" ? "bg-danger/12 text-danger border-danger/25" :
    tone === "info" ? "bg-secondary/12 text-secondary border-secondary/25" :
    "bg-muted text-muted-foreground border-border";
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold", cls)}>
      {t(meta.label)}
    </span>
  );
}

/* ---------- Field editor ---------- */

function FieldEditor({
  field, value, onChange, collection = "news",
}: {
  field: FieldDef;
  value: any;
  onChange: (v: any) => void;
  collection?: string;
}) {
  const { t, lang } = useLang();
  const [showGallery, setShowGallery] = useState(false);

  switch (field.type) {
    case "text": {
      // Coerce legacy LText objects safely — an input value must always be a string.
      const safe = typeof value === "object" && value !== null ? loc(value, lang) : (value ?? "");
      return (
        <Input value={safe} onChange={(e) => onChange(e.target.value)} placeholder={field.hint ? t(field.hint) : ""} />
      );
    }
    case "number": {
      const safe = typeof value === "object" && value !== null ? loc(value, lang) : (value ?? "");
      const num = safe === "" ? undefined : Number(safe);
      return (
        <Input type="number" value={num ?? ""} onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))} />
      );
    }
    case "datetime": {
      const iso = typeof value === "string" && value ? value.slice(0, 16) : "";
      return (
        <Input type="datetime-local" value={iso} onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)} />
      );
    }
    case "date": {
      const safe = typeof value === "object" && value !== null ? loc(value, lang) : (value ?? "");
      const iso = typeof safe === "string" && /^\d{4}-\d{2}-\d{2}/.test(safe) ? safe.slice(0, 10) : "";
      return (
        <Input type="date" value={iso} onChange={(e) => onChange(e.target.value)} />
      );
    }
    case "textarea":
    case "langtext": {
      // Bilingual long text { en, ar }. A legacy plain string is treated as
      // English so that neither language is ever silently overwritten.
      const v = typeof value === "string" ? { en: value, ar: "" } : (value ?? { en: "", ar: "" });
      return (
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">English</p>
            <Textarea dir="ltr" rows={5} aria-label={`${t(field.label)} (English)`} value={v.en ?? ""} onChange={(e) => onChange({ ...v, en: e.target.value })} />
          </div>
          <div>
            <p className="mb-1 text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">العربية</p>
            <Textarea dir="rtl" rows={5} aria-label={`${t(field.label)} (العربية)`} value={v.ar ?? ""} onChange={(e) => onChange({ ...v, ar: e.target.value })} />
          </div>
        </div>
      );
    }
    case "multiselect": {
      const sel: string[] = Array.isArray(value) ? value : [];
      return (
        <div className="max-h-44 overflow-y-auto rounded-md border border-input p-2" role="group" aria-label={t(field.label)} data-multiselect={field.key}>
          {(field.options ?? []).map((o) => (
            <label key={o.value} className="flex items-center gap-2 rounded px-1.5 py-1 text-[13px] hover:bg-accent">
              <input type="checkbox" checked={sel.includes(o.value)} onChange={(e) => onChange(e.target.checked ? [...sel, o.value] : sel.filter((x) => x !== o.value))} />
              {t(o.label)}
            </label>
          ))}
        </div>
      );
    }
    case "slug":
      return (
        <div>
          <Input dir="ltr" value={value ?? ""} aria-label={t(field.label)} placeholder="e.g. campus-apps-hackathon" onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+/, ""))} />
          <p className="mt-1 text-[10.5px] text-muted-foreground">{t(L("Lower-case letters, digits and hyphens. Leave empty to generate it from the English title; it must be unique.", "حروف لاتينية صغيرة وأرقام وشرطات. اتركه فارغاً ليُنشأ من العنوان الإنجليزي، ويجب أن يكون فريداً."))}</p>
        </div>
      );
    case "select":
    case "status":
      return (
        <Select value={value ?? ""} onValueChange={onChange}>
          <SelectTrigger className="w-full"><SelectValue placeholder={t(L("Select…", "اختر…"))} /></SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((o) => (
              <SelectItem key={o.value} value={o.value}>{t(o.label)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case "boolean":
      return (
        <div className="flex items-center gap-2 pt-1.5">
          <Switch checked={!!value} onCheckedChange={onChange} />
          <span className="text-xs text-muted-foreground">{value ? t(L("Enabled", "مُفعّل")) : t(L("Disabled", "غير مُفعّل"))}</span>
        </div>
      );
    case "lang": {
      // Bilingual pair { en, ar }
      const v = value ?? { en: "", ar: "" };
      return (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="mb-1 text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">English</p>
            <Input dir="ltr" aria-label={`${t(field.label)} (English)`} value={v.en ?? ""} onChange={(e) => onChange({ ...v, en: e.target.value })} />
          </div>
          <div>
            <p className="mb-1 text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">العربية</p>
            <Input dir="rtl" aria-label={`${t(field.label)} (العربية)`} value={v.ar ?? ""} onChange={(e) => onChange({ ...v, ar: e.target.value })} />
          </div>
        </div>
      );
    }
    case "image":
      return <ImageField value={value ?? null} onChange={onChange} collection={collection} />;
    case "file":
    case "document":
      return <DocumentField value={value && typeof value === "object" ? value : value ? { url: String(value), name: String(value).split("/").pop() ?? "file.pdf", size: 0, type: "application/pdf" } : null} onChange={onChange} collection={collection} />;
    case "media":
      return <MediaListField value={Array.isArray(value) ? value : []} onChange={onChange} collection={collection} />;
    case "langlist":
      return <LangListField value={Array.isArray(value) ? value : []} onChange={onChange} />;
    case "tags":
      return <TagsField value={Array.isArray(value) ? value : []} onChange={onChange} />;
    case "sections":
      return <PageSectionsField value={Array.isArray(value) ? value : []} onChange={onChange} />;
    default:
      return null;
  }
}

/* ---------- Page sections (CMS pages): titled text blocks, bilingual ---------- */

type PageSectionValue = { key: string; kind: string; title_en: string; title_ar: string; body_en: string; body_ar: string; [k: string]: unknown };

function PageSectionsField({ value, onChange }: { value: PageSectionValue[]; onChange: (v: PageSectionValue[]) => void }) {
  const { t } = useLang();
  const set = (i: number, patch: Partial<PageSectionValue>) => onChange(value.map((s, k) => (k === i ? { ...s, ...patch } : s)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-3" data-sections-editor>
      {value.map((s, i) => (
        <div key={s.key} className="rounded-lg border border-border p-3" data-section-row={i}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11.5px] font-bold text-muted-foreground">{t(L(`Section ${i + 1}`, `القسم ${i + 1}`))}</span>
            <div className="flex gap-1">
              <button type="button" className="rounded p-1 text-muted-foreground hover:text-primary disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t(L(`Move section ${i + 1} up`, `تحريك القسم ${i + 1} لأعلى`))}><ArrowUpIcon className="size-3.5" /></button>
              <button type="button" className="rounded p-1 text-muted-foreground hover:text-primary disabled:opacity-30" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label={t(L(`Move section ${i + 1} down`, `تحريك القسم ${i + 1} لأسفل`))}><ArrowDownIcon className="size-3.5" /></button>
              <button type="button" className="rounded p-1 text-muted-foreground hover:text-danger" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label={t(L(`Remove section ${i + 1}`, `حذف القسم ${i + 1}`))}><Trash2 className="size-3.5" /></button>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input dir="ltr" placeholder={t(L("Section heading (English)", "عنوان القسم (بالإنجليزية)"))} value={s.title_en ?? ""} onChange={(e) => set(i, { title_en: e.target.value })} data-section-field="title_en" />
            <Input dir="rtl" placeholder={t(L("Section heading (Arabic)", "عنوان القسم (بالعربية)"))} value={s.title_ar ?? ""} onChange={(e) => set(i, { title_ar: e.target.value })} data-section-field="title_ar" />
            <Textarea dir="ltr" rows={3} placeholder={t(L("Text (English) — blank line between paragraphs", "النص (بالإنجليزية) — سطر فارغ بين الفقرات"))} value={s.body_en ?? ""} onChange={(e) => set(i, { body_en: e.target.value })} data-section-field="body_en" />
            <Textarea dir="rtl" rows={3} placeholder={t(L("Text (Arabic) — blank line between paragraphs", "النص (بالعربية) — سطر فارغ بين الفقرات"))} value={s.body_ar ?? ""} onChange={(e) => set(i, { body_ar: e.target.value })} data-section-field="body_ar" />
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="gap-1" data-add-section
        onClick={() => onChange([...value, { key: `s${Date.now().toString(36)}`, kind: "statement", title_en: "", title_ar: "", body_en: "", body_ar: "" }])}>
        <Plus className="size-3.5" /> {t(L("Add section", "إضافة قسم"))}
      </Button>
    </div>
  );
}

/* ---------- Main manager ---------- */

const PAGE_SIZE = 8;

export function CrudManager({
  entity,
  compact,
  validateSave,
  autoOpen,
  scope,
}: {
  entity: EntityDef;
  compact?: boolean;
  /** Optional guard: return an error message to block the save (e.g. self-lock protection). */
  validateSave?: (item: any, mode: "create" | "edit") => LText | null;
  /** Contextual editing (V3.2): open the editor for this record / a new record on mount. */
  autoOpen?: { id?: string; create?: boolean; defaults?: Record<string, any> };
  /** Contextual editing: list only the records of this context (e.g. one department). */
  scope?: (item: any) => boolean;
}) {
  const { t, lang } = useLang();
  const role = useRole();
  const { toast } = useToast();
  const { items, archived, create, update, setArchived, hardDelete } = useCollection(entity.key);
  const allData = useCollections((s) => s.data);

  /* Resolve dynamic option lists (fields/filters with `optionsFrom`) from
   * other managed collections, so categories and sections stay in sync
   * with their own CRUD screens. */
  const resolveOptions = (from?: string, labelKey?: string): FieldOption[] => {
    if (!from) return [];
    const rows = (allData[from] ?? []).filter((x: any) => !x.archived);
    return rows.map((x: any) => ({
      value: String(x.id),
      label: (x[labelKey ?? "name"] ?? x.name ?? x.title ?? x.label ?? L(String(x.id), String(x.id))) as LText,
    }));
  };
  const resolveField = (f: FieldDef): FieldDef =>
    f.optionsFrom ? { ...f, options: resolveOptions(f.optionsFrom, f.optionLabelKey) } : f;

  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<{ mode: "create" | "edit"; item?: any } | null>(null);
  const [viewing, setViewing] = useState<any | null>(null);
  const [deleting, setDeleting] = useState<any | null>(null);
  const [transition, setTransition] = useState<{ item: any; t: Transition<ContentStatus>; note: string } | null>(null);
  const [previewing, setPreviewing] = useState<any | null>(null);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewLang, setPreviewLang] = useState<"en" | "ar">("en");
  const [reviewing, setReviewing] = useState<any | null>(null);
  const userId = useSession((s) => s.liveUser?.id ?? s.userId ?? null);
  const wf = entity.workflow;
  const formFields = wf ? [...entity.fields.filter((f) => f.key !== "status" && f.type !== "status"), ...WORKFLOW_FIELDS] : entity.fields;

  const runTransition = (item: any, tr: Transition<ContentStatus>, note?: string) => {
    if (tr.noteRequired && !note?.trim()) {
      toast({ title: t(L("A comment is required", "التعليق مطلوب")), variant: "destructive" });
      return false;
    }
    const patch: Record<string, any> = { status: tr.to };
    if (note?.trim()) patch.reviewNote = note.trim();
    const res = update(entity.key, item.id, patch, L(`${tr.label.en}: ${loc(item.title ?? item.name, "en")}`, `${tr.label.ar}: ${loc(item.title ?? item.name, "ar")}`), tr.audit === "archive" || tr.audit === "restore" ? "edit" : tr.audit);
    if (!res.ok) { toast({ title: t(L("Permission denied", "الصلاحية مرفوضة")), description: t(res.error!), variant: "destructive" }); return false; }
    toast({ title: t(tr.label), description: t(L(`Status is now “${tr.to.replace("_", " ")}”.`, "تم تحديث حالة المحتوى.")) });
    return true;
  };

  const can = (a: CrudAction) => canAct(role ?? undefined, a, entity.key);

  const filtered = useMemo(() => {
    const source = (showArchived ? archived : items).filter((x: any) => !scope || scope(x));
    const q = query.trim().toLowerCase();
    let out = source.filter((x: any) =>
      !q || entity.searchKeys.some((k) => {
        const v = x[k];
        if (v == null) return false;
        if (typeof v === "object") return (v.en ?? "").toLowerCase().includes(q) || (v.ar ?? "").includes(q);
        return String(v).toLowerCase().includes(q);
      })
    );
    for (const [k, v] of Object.entries(filters)) {
      if (!v) continue;
      out = out.filter((x: any) => loc(x[k], lang) === v);
    }
    return out;
  }, [items, archived, query, filters, showArchived, entity, scope]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const openCreate = () => {
    const defaults: Record<string, any> = { status: wf ? "draft" : "active", ...entity.defaults, ...(wf ? { status: "draft" } : {}) };
    entity.fields.forEach((f) => {
      if (f.type === "lang" && defaults[f.key] === undefined) defaults[f.key] = { en: "", ar: "" };
      if (f.type === "boolean" && defaults[f.key] === undefined) defaults[f.key] = false;
    });
    setEditing({ mode: "create", item: defaults });
  };

  const openEdit = (item: any) => setEditing({ mode: "edit", item: { ...item } });

  // Contextual editing: open the requested record (or a new one) once loaded.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !autoOpen) return;
    if (autoOpen.create) {
      opened.current = true;
      openCreate();
      if (autoOpen.defaults) setEditing((e) => (e ? { ...e, item: { ...e.item, ...autoOpen.defaults } } : e));
      return;
    }
    const target = autoOpen.id ? items.find((x: any) => String(x.id) === autoOpen.id) : null;
    if (target) { opened.current = true; openEdit(target); }
  }, [autoOpen, items]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Published record + no publish right: save as a proposal (pending revision) or self-service edit. */
  const publishedSaveMode = (item: any): "direct" | "self" | "proposal" | "locked" => {
    if (!wf || item.status !== "published" || can("publish")) return "direct";
    const original = items.find((x: any) => x.id === item.id) ?? {};
    const changed = Object.keys(item).filter((k) => k !== PENDING_REVISION && JSON.stringify(item[k]) !== JSON.stringify((original as any)[k]));
    const self = SELF_SERVICE_FIELDS[entity.key];
    if (self && userId && item.profileId === userId && changed.every((k) => self.includes(k))) return "self";
    return can("edit") ? "proposal" : "locked";
  };

  const save = () => {
    if (!editing) return;
    const { mode, item } = editing;
    // Custom save guard (self-lock protection, referential integrity…)
    if (validateSave) {
      const blocked = validateSave(item, mode);
      if (blocked) {
        toast({ title: t(L("Action blocked", "الإجراء محجوب")), description: t(blocked), variant: "destructive" });
        return;
      }
    }
    // Published content edited without the publish right (V3.2): the owner's
    // self-service fields are saved directly; anything else becomes a
    // proposal that an approver applies (the public page is unchanged).
    if (wf && mode === "edit" && item.status === "published" && !can("publish")) {
      const how = publishedSaveMode(item);
      const original = items.find((x: any) => x.id === item.id) ?? {};
      const changed: Record<string, any> = {};
      for (const k of Object.keys(item)) {
        if (["status", PENDING_REVISION, "updatedAt", "updatedBy"].includes(k)) continue;
        if (JSON.stringify(item[k]) !== JSON.stringify((original as any)[k])) changed[k] = item[k];
      }
      if (!Object.keys(changed).length) { setEditing(null); return; }
      if (how === "self") {
        const res = update(entity.key, item.id, changed, L(`Updated own ${entity.singular.en}`, `تحديث ${entity.singular.ar}`));
        if (res.ok) toast({ title: t(L("Changes saved", "تم حفظ التغييرات")), description: t(L("Your own profile details were updated.", "تم تحديث بيانات ملفك.")) });
        setEditing(null);
        return;
      }
      if (how === "proposal") {
        const res = update(entity.key, item.id, { [PENDING_REVISION]: { ...changed, proposedBy: userId, proposedAt: new Date().toISOString() } },
          L(`Proposed changes to ${entity.singular.en}`, `اقتراح تعديلات على ${entity.singular.ar}`));
        if (res.ok) toast({ title: t(L("Changes submitted for approval", "أُرسلت التعديلات للاعتماد")), description: t(L("The published page stays unchanged until an approver applies your changes.", "تبقى الصفحة المنشورة كما هي حتى يعتمد صاحب الصلاحية تعديلاتك.")) });
        setEditing(null);
        return;
      }
    }
    // Workflow: content edits need the permission that matches the status.
    if (wf && mode === "edit") {
      const needed = contentEditPermission(item.status);
      if (!needed || !can(needed as CrudAction)) {
        toast({
          title: t(L("Editing is locked", "التعديل مقفل")),
          description: t(needed
            ? L(`This ${item.status} record can only be edited by users with the “${needed}” permission. Return it to draft first.`, "لا يمكن تعديل هذا السجل في حالته الحالية إلا بصلاحية أعلى. أعده إلى مسودة أولاً.")
            : L("Restore the record before editing it.", "استرجع السجل قبل تعديله.")),
          variant: "destructive",
        });
        return;
      }
    }
    // Required-field validation
    for (const f of formFields) {
      if (!f.required) continue;
      const v = item[f.key];
      const empty =
        v == null || v === "" ||
        (typeof v === "object" && (f.type === "lang") && !(v.en || v.ar)) ||
        (typeof v === "object" && (f.type === "langtext") && !(v.en || v.ar));
      if (empty) {
        toast({
          title: t(L("Required field missing", "حقل مطلوب ناقص")),
          description: `${t(f.label)} — ${t(L("please fill it before saving.", "يرجى تعبئته قبل الحفظ."))}`,
          variant: "destructive",
        });
        return;
      }
    }
    const label = entity.fields.find((f) => f.key === "title" || f.key === "name");
    const name = label
      ? typeof item[label.key] === "object" ? (item[label.key].en || item[label.key].ar) : String(item[label.key] ?? item.id)
      : item.id;
    if (mode === "create") {
      const res = create(entity.key, item, L(`Added ${entity.singular.en} “${name}”`, `إضافة ${entity.singular.ar} «${name}»`));
      if (!res.ok) { toast({ title: t(L("Permission denied", "الصلاحية مرفوضة")), description: t(res.error!), variant: "destructive" }); return; }
      toast({ title: t(L("Record added", "تمت إضافة السجل")), description: t(L("Changes are visible across the portal immediately.", "تظهر التغييرات في البوابة فوراً.")) });
    } else {
      const { status: _ignored, ...contentPatch } = item;
      const res = update(entity.key, item.id, wf ? contentPatch : item, L(`Updated ${entity.singular.en} “${name}”`, `تحديث ${entity.singular.ar} «${name}»`));
      if (!res.ok) { toast({ title: t(L("Permission denied", "الصلاحية مرفوضة")), description: t(res.error!), variant: "destructive" }); return; }
      toast({ title: t(L("Changes saved", "تم حفظ التغييرات")), description: t(L("All linked views were refreshed.", "تم تحديث جميع الشاشات المرتبطة.")) });
    }
    setEditing(null);
  };

  const Icon = entity.icon;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(0); }}
            placeholder={t(L(`Search ${entity.title.en.toLowerCase()}…`, `بحث في ${entity.title.ar}…`))}
            className="ps-9"
          />
        </div>
        {(entity.filters ?? []).map((f) => (
          <Select
            key={f.key}
            value={filters[f.key] ?? ""}
            onValueChange={(v) => { setFilters((s) => ({ ...s, [f.key]: v === "__all" ? "" : v })); setPage(0); }}
          >
            <SelectTrigger className="w-[150px]"><SelectValue placeholder={t(f.label)} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">{t(f.label)} — {t(L("All", "الكل"))}</SelectItem>
              {(f.options ?? resolveOptions(f.optionsFrom, f.optionLabelKey)).map((o) => <SelectItem key={o.value} value={o.value}>{t(o.label)}</SelectItem>)}
            </SelectContent>
          </Select>
        ))}
        <Button
          variant={showArchived ? "default" : "outline"}
          size="sm"
          className="gap-1.5"
          onClick={() => { setShowArchived((s) => !s); setPage(0); }}
        >
          <Archive className="size-4" />
          {t(L("Archived", "المؤرشف"))}
          {archived.length > 0 && <span className="rounded-full bg-primary-foreground/20 px-1.5 text-[10px] font-bold">{archived.length}</span>}
        </Button>
        {can("create") && (
          <Button size="sm" className="gap-1.5" onClick={openCreate}>
            <Plus className="size-4" />
            {t(L(`New ${entity.singular.en}`, `${entity.singular.ar} جديد`))}
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              {entity.columns.map((c) => (
                <TableHead key={c.key} className="text-[11px] font-bold uppercase tracking-wide">{t(c.label)}</TableHead>
              ))}
              <TableHead className="w-14 text-end text-[11px] font-bold uppercase tracking-wide">{t(L("Actions", "إجراءات"))}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageItems.length === 0 && (
              <TableRow>
                <TableCell colSpan={entity.columns.length + 1} className="py-12 text-center">
                  <div className="mx-auto flex max-w-xs flex-col items-center gap-2 text-muted-foreground">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-muted"><Inbox className="size-6" /></span>
                    <p className="text-sm font-semibold">{t(L("No records found", "لا توجد سجلات"))}</p>
                    <p className="text-xs">{t(L(showArchived ? "Nothing has been archived yet." : "Try different search or filters, or add a new record.", showArchived ? "لم تؤرشف أي سجلات بعد." : "جرّب بحثاً أو تصفية مختلفة، أو أضف سجلاً جديداً."))}</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
            {pageItems.map((item: any) => (
              <TableRow key={item.id} className="group">
                {entity.columns.map((c, ci) => (
                  <TableCell key={c.key} className="max-w-[280px]">
                    {c.render ? c.render(item, t) : (
                      <span className="block truncate text-[13px]">{loc(item[c.key], lang) || "—"}</span>
                    )}
                    {ci === 0 && item[PENDING_REVISION] && (
                      <span className="mt-1 inline-block rounded bg-warning/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-warning">{t(L("Changes awaiting approval", "تعديلات بانتظار الاعتماد"))}</span>
                    )}
                  </TableCell>
                ))}
                <TableCell className="text-end">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-8 opacity-60 group-hover:opacity-100" aria-label="Row actions">
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      <DropdownMenuItem onClick={() => setViewing(item)} className="gap-2">
                        <Eye className="size-4" /> {t(L("View details", "عرض التفاصيل"))}
                      </DropdownMenuItem>
                      {wf && (
                        <DropdownMenuItem
                          onClick={() => {
                            setPreviewLang(lang === "ar" ? "ar" : "en");
                            setPreviewing(item);
                          }}
                          className="gap-2"
                        >
                          <Globe className="size-4" /> {t(L("Preview", "معاينة"))}
                        </DropdownMenuItem>
                      )}
                      {wf && !item.archived && contentTransitions(item.status, (a) => can(a as CrudAction)).map((tr) => {
                        const TIcon = TRANSITION_ICONS[tr.audit] ?? Send;
                        return (
                          <DropdownMenuItem
                            key={tr.to}
                            onClick={() => (tr.noteRequired ? setTransition({ item, t: tr, note: "" }) : runTransition(item, tr))}
                            className="gap-2 font-semibold text-brand-ink"
                          >
                            <TIcon className="size-4" /> {t(tr.label)}
                          </DropdownMenuItem>
                        );
                      })}
                      {item[PENDING_REVISION] && can("publish") && (
                        <DropdownMenuItem onClick={() => setReviewing(item)} className="gap-2 font-semibold text-warning" data-testid="review-proposal">
                          <Eye className="size-4" /> {t(L("Review proposed changes", "مراجعة التعديلات المقترحة"))}
                        </DropdownMenuItem>
                      )}
                      {can("edit") && (
                        <DropdownMenuItem onClick={() => openEdit(item)} className="gap-2">
                          <Pencil className="size-4" /> {t(L("Edit", "تعديل"))}
                        </DropdownMenuItem>
                      )}
                      {can("delete") && (
                        <DropdownMenuItem
                          onClick={() => setArchived(entity.key, item.id, !item.archived)}
                          className="gap-2"
                        >
                          {item.archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
                          {item.archived ? t(L("Restore", "استرجاع")) : t(L("Archive (soft delete)", "أرشفة (حذف ناعم)"))}
                        </DropdownMenuItem>
                      )}
                      {can("delete") && (
                        <DropdownMenuItem onClick={() => setDeleting(item)} className="gap-2 text-danger focus:text-danger">
                          <Trash2 className="size-4" /> {t(L("Delete permanently", "حذف نهائي"))}
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {t(L(`${filtered.length} ${entity.title.en.toLowerCase()} · showing ${pageItems.length} on page ${page + 1} of ${pageCount}`, `${filtered.length} سجل · عرض ${pageItems.length} في صفحة ${page + 1} من ${pageCount}`))}
        </span>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="icon" className="size-8" disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
            <ChevronLeft className="size-4 rtl:rotate-180" />
          </Button>
          <Button variant="outline" size="icon" className="size-8" disabled={page >= pageCount - 1} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
            <ChevronRight className="size-4 rtl:rotate-180" />
          </Button>
        </div>
      </div>

      {/* Create / edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4.5" /></span>
              {editing?.mode === "create"
                ? t(L(`New ${entity.singular.en}`, `إضافة ${entity.singular.ar}`))
                : t(L(`Edit ${entity.singular.en}`, `تعديل ${entity.singular.ar}`))}
            </DialogTitle>
            <DialogDescription>
              {t(L("Demonstration mode: changes are saved in the demo store on the server, with the same permission checks and audit trail.", "وضع العرض التجريبي: تُحفظ التغييرات في مخزن العرض على الخادم مع نفس فحوص الصلاحيات وسجل التدقيق."))}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {wf && editing?.mode === "edit" && editing.item?.status === "published" && !can("publish") && (
              <p className="sm:col-span-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-[12.5px] text-ink" data-testid="proposal-note">
                {publishedSaveMode(editing.item) === "self"
                  ? t(L("You are editing your own published profile: your details are updated directly.", "أنت تعدّل ملفك المنشور: تُحدَّث بياناتك مباشرة."))
                  : t(L("This content is published. Your changes will be sent for approval; the public page stays unchanged until they are applied.", "هذا المحتوى منشور. ستُرسل تعديلاتك للاعتماد، وتبقى الصفحة العامة كما هي حتى تُعتمد."))}
              </p>
            )}
            {wf && editing?.mode === "edit" && (
              <p className="sm:col-span-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-[12.5px] text-muted-foreground">
                {t(L("Status changes go through the workflow actions in the row menu (submit, approve, publish).", "تتم تغييرات الحالة عبر إجراءات سير العمل في قائمة السجل (إرسال، اعتماد، نشر)."))}
              </p>
            )}
            {formFields.map((rawF) => {
              const f = resolveField(rawF);
              return (
              <div key={f.key} className={cn("space-y-1.5", (f.wide || f.type === "lang" || f.type === "textarea" || f.type === "langtext" || f.type === "image" || f.type === "file") && "sm:col-span-2")}>
                <Label className="text-xs font-bold">
                  {t(f.label)}
                  {f.required && <span className="ms-1 text-danger">*</span>}
                </Label>
                <FieldEditor field={f} collection={entity.key} value={editing?.item?.[f.key]} onChange={(v) => setEditing((s) => (s ? { ...s, item: { ...s.item, [f.key]: v } } : s))} />
              </div>
              );
            })}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditing(null)} className="gap-1.5">
              <X className="size-4" /> {t(L("Cancel", "إلغاء"))}
            </Button>
            <Button onClick={save} className="gap-1.5">
              <Check className="size-4" /> {t(L("Save record", "حفظ السجل"))}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail view dialog */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-lg bg-secondary/10 text-secondary"><FileText className="size-4.5" /></span>
              {t(entity.singular)} — {t(L("details", "التفاصيل"))}
            </DialogTitle>
          </DialogHeader>
          {wf && viewing && (
            <div className="rounded-md border border-border bg-muted/30 p-3 text-[12.5px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{t(L("Workflow status", "حالة سير العمل"))}</span>
                <StatusBadgeCell status={viewing.status ?? "draft"} />
              </div>
              {viewing.reviewNote && <p className="mt-2 text-muted-foreground">{t(L("Reviewer note: ", "ملاحظة المراجع: "))}{viewing.reviewNote}</p>}
              {viewing.publishAt && <p className="mt-1 flex items-center gap-1.5 text-muted-foreground"><CalendarClock className="size-3.5" />{t(L("Scheduled: ", "مجدول: "))}{new Date(viewing.publishAt).toLocaleString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB")}</p>}
            </div>
          )}
          <div className="space-y-2.5">
            {formFields.map((f) => (
              <div key={f.key} className="grid grid-cols-[130px_1fr] gap-3 border-b border-border/60 pb-2 text-[13px] last:border-0">
                <span className="text-muted-foreground">{t(f.label)}</span>
                <span className="min-w-0 break-words font-medium">
                  {(() => {
                    const v = viewing?.[f.key];
                    if (v == null) return "—";
                    if (f.type === "lang") return t(v);
                    if (f.type === "langtext") return t(v);
                    if (f.type === "boolean") return v ? t(L("Yes", "نعم")) : t(L("No", "لا"));
                    if (f.type === "status" || f.type === "select") {
                      const o = f.options?.find((x) => x.value === v);
                      return o ? t(o.label) : String(v);
                    }
                    if (f.type === "image") return <img src={String(v)} alt="" className="h-24 w-40 rounded-lg border border-border object-cover" />;
                    if (typeof v === "object") return loc(v, lang) || "—";
                    return String(v);
                  })()}
                </span>
              </div>
            ))}
          </div>
          {can("edit") && (
            <DialogFooter>
              <Button onClick={() => { const it = viewing; setViewing(null); openEdit(it); }} className="gap-1.5">
                <Pencil className="size-4" /> {t(L("Edit this record", "تعديل هذا السجل"))}
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      {/* Workflow transition with comment */}
      <Dialog open={!!transition} onOpenChange={(o) => !o && setTransition(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{transition ? t(transition.t.label) : ""}</DialogTitle>
            <DialogDescription>{t(L("Explain what needs to change. The author sees this comment.", "وضّح ما يلزم تعديله. سيظهر هذا التعليق لكاتب المحتوى."))}</DialogDescription>
          </DialogHeader>
          <Label htmlFor="wf-note" className="text-xs font-bold">{t(L("Comment", "التعليق"))} <span className="text-danger">*</span></Label>
          <Textarea id="wf-note" rows={4} value={transition?.note ?? ""} onChange={(e) => setTransition((s) => (s ? { ...s, note: e.target.value } : s))} />
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setTransition(null)}>{t(L("Cancel", "إلغاء"))}</Button>
            <Button onClick={() => { if (transition && runTransition(transition.item, transition.t, transition.note)) setTransition(null); }}>
              {transition ? t(transition.t.label) : ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview: the real public page (drafts included for authorised editors), in EN/AR and desktop/mobile widths. */}
      <Dialog open={!!previewing} onOpenChange={(o) => !o && setPreviewing(null)}>
        <DialogContent className="max-h-[94vh] w-[96vw] max-w-[1320px] overflow-hidden p-4 sm:max-w-[1320px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Globe className="size-4" /> {t(L("Preview — the actual website page", "معاينة — صفحة الموقع الفعلية"))}</DialogTitle>
            <DialogDescription>{t(L("Unpublished content is shown only to you and other authorised editors; visitors never see it before publication.", "يظهر المحتوى غير المنشور لك ولمن لديهم صلاحية فقط، ولا يراه الزوار قبل النشر."))}</DialogDescription>
          </DialogHeader>
          {previewing && (() => {
            const path = wf?.previewPath?.(previewing);
            if (!path) return <p className="py-10 text-center text-sm text-muted-foreground">{t(L("This content has no public page.", "لا توجد صفحة عامة لهذا المحتوى."))}</p>;
            const src = `${path}${path.includes("?") ? "&" : "?"}preview=1&preview_lang=${previewLang}`;
            return (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label={t(L("Preview options", "خيارات المعاينة"))}>
                  {(["desktop", "mobile"] as const).map((d) => (
                    <Button key={d} size="sm" variant={previewDevice === d ? "default" : "outline"} onClick={() => setPreviewDevice(d)} aria-pressed={previewDevice === d}>
                      {d === "desktop" ? t(L("Desktop", "سطح المكتب")) : t(L("Mobile", "الجوال"))}
                    </Button>
                  ))}
                  <span className="mx-1 h-5 w-px bg-border" aria-hidden />
                  {(["en", "ar"] as const).map((l) => (
                    <Button key={l} size="sm" variant={previewLang === l ? "default" : "outline"} onClick={() => setPreviewLang(l)} aria-pressed={previewLang === l}>
                      {l === "en" ? "English" : "العربية"}
                    </Button>
                  ))}
                  <a href={src} target="_blank" rel="noopener" className="ms-auto text-[12.5px] font-semibold text-brand hover:underline">{t(L("Open in a new tab", "فتح في تبويب جديد"))}</a>
                </div>
                <div className="flex justify-center overflow-auto rounded-lg border border-border bg-muted/40 p-2">
                  <iframe key={src + previewDevice} src={src} title={t(L("Page preview", "معاينة الصفحة"))} data-testid="preview-frame"
                    className="h-[68vh] rounded-md border border-border bg-white" style={{ width: previewDevice === "mobile" ? 390 : "100%" }} />
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Approver: review a proposed revision of published content */}
      <Dialog open={!!reviewing} onOpenChange={(o) => !o && setReviewing(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t(L("Proposed changes", "التعديلات المقترحة"))}</DialogTitle>
            <DialogDescription>{t(L("Applying them updates the published page immediately.", "اعتمادها يحدّث الصفحة المنشورة فوراً."))}</DialogDescription>
          </DialogHeader>
          {reviewing && (
            <dl className="space-y-3 text-[13px]">
              {Object.entries(reviewing[PENDING_REVISION] ?? {}).filter(([k]) => !["proposedBy", "proposedAt"].includes(k)).map(([k, v]) => (
                <div key={k} className="rounded-md border border-border p-3">
                  <dt className="text-[11.5px] font-bold uppercase text-muted-foreground">{t(entity.fields.find((f) => f.key === k)?.label ?? L(k, k))}</dt>
                  <dd className="mt-1 grid gap-2 sm:grid-cols-2">
                    <span className="rounded bg-danger/5 p-2 line-through decoration-danger/40">{typeof reviewing[k] === "object" ? loc(reviewing[k], lang) || JSON.stringify(reviewing[k]) : String(reviewing[k] ?? "—")}</span>
                    <span className="rounded bg-success/10 p-2">{typeof v === "object" ? loc(v as LText, lang) || JSON.stringify(v) : String(v ?? "—")}</span>
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { if (reviewing) update(entity.key, reviewing.id, { [PENDING_REVISION]: null }, L("Discarded proposed changes", "رفض التعديلات المقترحة")); setReviewing(null); }}>
              {t(L("Discard", "رفض"))}
            </Button>
            <Button data-testid="apply-proposal" onClick={() => {
              if (!reviewing) return;
              const { proposedBy: _b, proposedAt: _a, ...changes } = reviewing[PENDING_REVISION] ?? {};
              const res = update(entity.key, reviewing.id, { ...changes, [PENDING_REVISION]: null }, L("Applied proposed changes", "اعتماد التعديلات المقترحة"), "publish");
              if (res.ok) toast({ title: t(L("Changes applied and published", "تم اعتماد التعديلات ونشرها")) });
              setReviewing(null);
            }}>{t(L("Apply & publish", "اعتماد ونشر"))}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-danger" />
              {t(L("Delete this record permanently?", "حذف هذا السجل نهائياً؟"))}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(L(
                "This cannot be undone. Prefer archiving to keep institutional records recoverable.",
                "لا يمكن التراجع عن هذا الإجراء. يُفضَّل الأرشفة للحفاظ على إمكانية استرجاع السجلات المؤسسية."
              ))}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t(L("Cancel", "إلغاء"))}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-white hover:bg-danger/90"
              onClick={() => {
                if (deleting) {
                  const res = hardDelete(entity.key, deleting.id);
                  if (!res.ok) toast({ title: t(L("Permission denied", "الصلاحية مرفوضة")), description: t(res.error!), variant: "destructive" });
                  else toast({ title: t(L("Record deleted", "تم حذف السجل")) });
                }
                setDeleting(null);
              }}
            >
              {t(L("Delete permanently", "حذف نهائي"))}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export { StatusBadgeCell };
