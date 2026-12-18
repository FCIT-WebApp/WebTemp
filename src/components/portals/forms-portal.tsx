"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  FileText, Plus, Send, ChevronRight, Wand2, Trash2, ArrowLeftRight, CheckCircle2, Undo2, FileDown, Layers,
  ShieldCheck, Settings2, ArrowUp, ArrowDown, Inbox, Eye, Paperclip, Loader2, X, Save, CalendarRange,
} from "lucide-react";
import type { PortalProps } from "@/components/platform/portal-content";
import { useUI } from "@/lib/store";
import { useLang, common, fmtDate, fmtNum, L, type LText } from "@/lib/i18n";
import { useCollection, useCollections } from "@/lib/collections";
import { canAct, useRole, useCurrentUser } from "@/lib/rbac";
import { formAvailable, type Audience } from "@/lib/eligibility";
import { PortalTabs } from "@/components/platform/portal-tabs";
import { PageHeader } from "@/components/platform/page-header";
import {
  SectionCard, StatusBadge, WorkflowSteps, InfoItem, Chip, SelectFilter, EmptyState,
} from "@/components/platform/ui-bits";
import { DataTable, type Column } from "@/components/platform/data-table";
import { CrudManager } from "@/components/platform/crud-manager";
import { SectionsManager } from "@/components/platform/sections-manager";
import { AudienceEditor, useAudienceText } from "@/components/platform/audience-editor";
import { formTemplatesEntity } from "@/components/platform/entity-schemas";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { workflowSteps, type FormField, type FormTemplate, type RequestItem } from "@/lib/data/forms";
import { submitFormRequest, uploadRequestAttachment, type AttachmentRef } from "@/server/actions/forms";
import { uploadFile } from "@/lib/direct-upload";
import { DATA_MODE } from "@/lib/config";

/* ============================================================================
 * Forms & Requests portal (V3.2 corrections)
 *  - Forms Library / Sections: management roles only (form_templates:view).
 *  - Submit a request: only the forms whose audience includes the user
 *    (decided on the server / by RLS — see src/lib/eligibility.ts).
 *  - Request tracking: requesters see their own requests; reviewers see the
 *    requests in their permission scope.
 * Every visible string is bilingual; user-entered content is shown as typed.
 * ==========================================================================*/

const TABS = [
  { value: "library", label: { en: "Forms Library", ar: "مكتبة النماذج" } },
  { value: "sections", label: { en: "Sections", ar: "الأقسام" } },
  { value: "submit", label: { en: "Submit a Request", ar: "تقديم طلب" } },
  { value: "requests", label: { en: "Request Tracking", ar: "متابعة الطلبات" } },
];

type LiveTemplate = FormTemplate & {
  status?: string; audience?: Audience; availableFrom?: string | null; availableUntil?: string | null; archived?: boolean;
};
type FieldValue = string | AttachmentRef;
type LiveRequest = RequestItem & { data?: Record<string, FieldValue>; departmentId?: string | null; requesterId?: string };
type Dept = { id: string; name: LText };

const STATUS_LABEL: Record<string, LText> = {
  draft: L("Draft", "مسودة"),
  published: L("Published", "منشور"),
  active: L("Published", "منشور"),
  archived: L("Archived", "مؤرشف"),
};

const ERRORS: Record<string, LText> = {
  form_not_available_for_you: L("This form is not available to you.", "هذا النموذج غير متاح لك."),
  attachment_not_yours: L("The attachment could not be verified. Please upload it again.", "تعذّر التحقق من المرفق. يرجى رفعه مرة أخرى."),
  file_type: L("Only PDF, PNG or JPEG files can be attached.", "يمكن إرفاق ملفات PDF أو PNG أو JPEG فقط."),
  file_size: L("The file is larger than 10 MB.", "حجم الملف أكبر من 10 ميجابايت."),
  file_content: L("The file content does not match its type.", "محتوى الملف لا يطابق نوعه."),
  upload_failed: L("The upload failed. Please try again.", "فشل الرفع. يرجى المحاولة مرة أخرى."),
};

function useTx() {
  const { t } = useLang();
  return (v: LText | string | undefined | null) => (v == null ? "" : typeof v === "string" ? v : t(v));
}

const normDept = (d: string | null | undefined) => (d ? d.replace(/^dept-/, "") : "");
const isAttachment = (v: unknown): v is AttachmentRef => !!v && typeof v === "object" && (v as AttachmentRef).kind === "attachment";
const sizeText = (n: number, lang: "en" | "ar") => (n >= 1048576 ? `${fmtNum(Math.round(n / 104857.6) / 10, lang)} MB` : `${fmtNum(Math.max(1, Math.round(n / 1024)), lang)} KB`);

export function FormsPortal({ page, params }: PortalProps) {
  const role = useRole();
  const manager = canAct(role ?? undefined, "view", "form_templates");
  const fallback = manager ? "library" : "submit";
  const active = TABS.some((x) => x.value === page) ? page : fallback;
  return (
    <div className="space-y-6" data-portal="forms">
      <PageHeader
        eyebrow={{ en: "Electronic forms", ar: "النماذج الإلكترونية" }}
        title={{ en: "Forms & Requests", ar: "النماذج والطلبات" }}
        description={manager
          ? { en: "Manage form templates and their audiences, and review submitted requests.", ar: "إدارة قوالب النماذج وجمهورها، ومراجعة الطلبات المقدّمة." }
          : { en: "Submit a request using the forms available to you and follow its progress.", ar: "قدّم طلباً باستخدام النماذج المتاحة لك وتابع مراحله." }}
      />
      <PortalTabs portal="forms" tabs={TABS} />
      <div className="pt-1">
        {active === "library" && <LibraryPage />}
        {active === "sections" && <SectionsPage />}
        {active === "submit" && <SubmitPage preselect={params.form} />}
        {active === "requests" && <RequestsPage />}
      </div>
    </div>
  );
}

/** Live sections (managed through the Sections tab). */
function useFormSections() {
  const { items } = useCollection("form_sections");
  return [...items]
    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0))
    .map((s: any) => ({ id: String(s.id), label: s.name as LText, description: (s.description ?? L("", "")) as LText }));
}

/* ================= Sections ================= */

function SectionsPage() {
  return (
    <SectionsManager
      sectionsKey="form_sections"
      itemsKey="form_templates"
      itemsJoinField="category"
      itemLabel={L("forms", "نموذجاً")}
      sectionsLabel={L("Form Sections", "أقسام النماذج")}
    />
  );
}

/* ================= Preview (read-only rendering of a template) ================= */

function FormPreview({ template }: { template: LiveTemplate }) {
  const { t } = useLang();
  const tx = useTx();
  return (
    <div className="space-y-3" data-testid="form-preview">
      {(template.fields ?? []).map((f) => (
        <div key={f.id} className="space-y-1.5">
          <Label className="text-[12.5px]">
            {t(f.label)}{f.required && <span className="ms-0.5 text-danger">*</span>}
          </Label>
          {f.type === "textarea" ? (
            <Textarea disabled rows={2} placeholder={tx(f.placeholder)} />
          ) : f.type === "select" ? (
            <div className="flex flex-wrap gap-1.5">{(f.options ?? []).map((o, i) => <Chip key={i}>{t(o)}</Chip>)}</div>
          ) : f.type === "file" ? (
            <div className="flex items-center gap-2 rounded-lg border-2 border-dashed border-border px-4 py-3 text-[12px] text-muted-foreground">
              <Paperclip className="size-4" /> {t(L("PDF, PNG or JPEG — up to 10 MB", "PDF أو PNG أو JPEG — حتى 10 ميجابايت"))}
            </div>
          ) : (
            <Input disabled placeholder={tx(f.placeholder)} />
          )}
        </div>
      ))}
      {!(template.fields ?? []).length && <EmptyState icon={Wand2} title={L("This form has no fields yet.", "لا يحتوي هذا النموذج على حقول بعد.")} />}
    </div>
  );
}

/* ================= Library (management) ================= */

function LibraryPage() {
  const { t, lang } = useLang();
  const navigate = useUI((s) => s.navigate);
  const role = useRole();
  const canEdit = canAct(role ?? undefined, "edit", "form_templates");
  const [editMode, setEditMode] = useState(false);
  const [preview, setPreview] = useState<LiveTemplate | null>(null);
  const { items: templates } = useCollection<LiveTemplate>("form_templates");
  const sections = useFormSections();
  const audienceText = useAudienceText();
  const [cat, setCat] = useState("__all__");
  const rows = templates.filter((f) => cat === "__all__" || f.category === cat);
  const catOf = (id: string) => sections.find((c) => c.id === id);

  const columns: Column<LiveTemplate>[] = [
    {
      key: "title",
      header: { en: "Form", ar: "النموذج" },
      sortValue: (f) => f.code,
      render: (f) => (
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileText className="size-4.5" /></span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold">{t(f.title)}</p>
            <p className="text-[11px] text-muted-foreground">
              <span dir="ltr">{f.code}</span> · {fmtNum(f.fields?.length ?? 0, lang)} {t(L("fields", "حقول"))} · {t(L("version", "الإصدار"))} {fmtNum(f.versions ?? 1, lang)}
            </p>
          </div>
        </div>
      ),
    },
    { key: "cat", header: common.category, sortValue: (f) => f.category, render: (f) => <Badge variant="outline">{t(catOf(f.category)?.label ?? L(f.category, f.category))}</Badge> },
    { key: "aud", header: { en: "Audience", ar: "الجمهور" }, render: (f) => <span className="text-[12px] text-muted-foreground" data-audience-text>{audienceText(f.audience)}</span> },
    {
      key: "window",
      header: { en: "Availability", ar: "فترة الإتاحة" },
      render: (f) => (
        <span className="text-[12px] text-muted-foreground">
          {f.availableFrom || f.availableUntil
            ? `${f.availableFrom ? fmtDate(f.availableFrom, lang) : "…"} – ${f.availableUntil ? fmtDate(f.availableUntil, lang) : "…"}`
            : t(L("No date limit", "دون قيد زمني"))}
        </span>
      ),
    },
    { key: "status", header: common.status, render: (f) => <Badge variant={f.status === "published" || f.status === "active" ? "default" : "outline"}>{t(STATUS_LABEL[String(f.status)] ?? L(String(f.status), String(f.status)))}</Badge> },
    {
      key: "act",
      header: { en: "Actions", ar: "الإجراءات" },
      headerClassName: "sr-only",
      className: "text-end whitespace-nowrap",
      render: (f) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" className="gap-1" onClick={() => setPreview(f)}><Eye className="size-3.5" /> {t(L("Preview", "معاينة"))}</Button>
          <Button variant="ghost" size="sm" className="gap-1 text-primary" onClick={() => navigate("forms", "submit", { form: f.id })}>
            <Send className="size-3.5" /> {t(L("Use form", "استخدام النموذج"))}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {canEdit && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm">
          <p className="flex items-center gap-2 text-[12.5px] font-semibold text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 text-primary" />
            {t(editMode
              ? L("Manage mode — build forms, set their audience and availability, then publish.", "وضع الإدارة — أنشئ النماذج وحدّد جمهورها وفترة إتاحتها ثم انشرها.")
              : L("You can manage this library.", "يمكنك إدارة هذه المكتبة."))}
          </p>
          <Button variant={editMode ? "default" : "outline"} size="sm" className="gap-1.5" onClick={() => setEditMode((v) => !v)} data-testid="forms-manage">
            <Settings2 className="size-4" /> {t(editMode ? L("Done", "إنهاء") : L("Manage", "إدارة"))}
          </Button>
        </div>
      )}

      {editMode && canEdit ? (
        <>
          <FormBuilder templates={templates} />
          <CrudManager entity={formTemplatesEntity} />
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {sections.map((c) => (
              <button
                key={c.id}
                onClick={() => setCat(cat === c.id ? "__all__" : c.id)}
                className={cn("rounded-xl border bg-card p-3.5 text-start shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md", cat === c.id ? "border-primary ring-2 ring-primary/15" : "border-border")}
              >
                <p className="text-[12.5px] font-extrabold text-primary">{t(c.label)}</p>
                <p className="mt-1 text-[10.5px] leading-tight text-muted-foreground">{t(c.description)}</p>
              </button>
            ))}
          </div>
          <DataTable
            columns={columns}
            rows={rows}
            searchValue={(f) => `${f.code} ${f.title.en} ${f.title.ar} ${f.description?.en ?? ""} ${f.description?.ar ?? ""}`}
            searchPlaceholder={{ en: "Search forms…", ar: "ابحث في النماذج…" }}
            pageSize={8}
            emptyTitle={{ en: "No form templates match.", ar: "لا توجد قوالب مطابقة." }}
            toolbarExtra={<SelectFilter value={cat} onChange={setCat} allLabel={common.allCategories} options={sections.map((c) => ({ value: c.id, label: c.label }))} />}
          />
        </>
      )}

      <Dialog open={!!preview} onOpenChange={(v) => !v && setPreview(null)}>
        <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto">
          {preview && (
            <>
              <DialogHeader>
                <DialogTitle>{t(preview.title)}</DialogTitle>
                <DialogDescription>{t(preview.description ?? L("", ""))}</DialogDescription>
              </DialogHeader>
              <FormPreview template={preview} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ---------- Form builder: fields, bilingual labels, audience, publishing ---------- */

const FIELD_TYPES: { type: FormField["type"]; label: LText }[] = [
  { type: "text", label: L("Short text", "نص قصير") },
  { type: "textarea", label: L("Long text", "نص طويل") },
  { type: "number", label: L("Number", "رقم") },
  { type: "date", label: L("Date", "تاريخ") },
  { type: "select", label: L("Dropdown", "قائمة اختيار") },
  { type: "file", label: L("File attachment", "مرفق ملف") },
];

type Draft = {
  code: string; title: LText; description: LText; category: string; fields: FormField[];
  audience: Audience; availableFrom: string; availableUntil: string;
};

const asLText = (v: LText | string | undefined): LText => (typeof v === "string" ? { en: v, ar: v } : v ?? { en: "", ar: "" });

function BiInput({ value, onChange, labelEn, labelAr, multiline, testId }: {
  value: LText; onChange: (v: LText) => void; labelEn: LText; labelAr: LText; multiline?: boolean; testId?: string;
}) {
  const { t } = useLang();
  const C = multiline ? Textarea : Input;
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="space-y-1">
        <Label className="text-[11.5px]">{t(labelEn)}</Label>
        <C dir="ltr" lang="en" value={value.en} onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...value, en: e.target.value })} data-bi={testId ? `${testId}-en` : undefined} {...(multiline ? { rows: 2 } : {})} />
      </div>
      <div className="space-y-1">
        <Label className="text-[11.5px]">{t(labelAr)}</Label>
        <C dir="rtl" lang="ar" value={value.ar} onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...value, ar: e.target.value })} data-bi={testId ? `${testId}-ar` : undefined} {...(multiline ? { rows: 2 } : {})} />
      </div>
    </div>
  );
}

function emptyDraft(category: string): Draft {
  return { code: "", title: { en: "", ar: "" }, description: { en: "", ar: "" }, category, fields: [], audience: {}, availableFrom: "", availableUntil: "" };
}

function draftIssues(d: Draft): LText[] {
  const out: LText[] = [];
  if (!d.title.en.trim() || !d.title.ar.trim()) out.push(L("Enter the form title in English and Arabic.", "أدخل عنوان النموذج بالعربية والإنجليزية."));
  if (!d.fields.length) out.push(L("Add at least one field.", "أضف حقلاً واحداً على الأقل."));
  d.fields.forEach((f, i) => {
    if (!f.label.en.trim() || !f.label.ar.trim()) out.push(L(`Field ${i + 1}: enter its label in both languages.`, `الحقل ${i + 1}: أدخل عنوانه باللغتين.`));
    if (f.type === "select" && (!(f.options ?? []).length || (f.options ?? []).some((o) => !o.en.trim() || !o.ar.trim()))) {
      out.push(L(`Field ${i + 1}: every option needs an English and an Arabic label.`, `الحقل ${i + 1}: يحتاج كل خيار إلى نص عربي وإنجليزي.`));
    }
  });
  if (d.availableFrom && d.availableUntil && d.availableUntil < d.availableFrom) out.push(L("The end date is before the start date.", "تاريخ الانتهاء قبل تاريخ البدء."));
  return out;
}

function FormBuilder({ templates }: { templates: LiveTemplate[] }) {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const { create, update } = useCollection("form_templates");
  const sections = useFormSections();
  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(sections[0]?.id ?? "academic"));
  const [showIssues, setShowIssues] = useState(false);
  const counter = useRef(0);
  const editing = editId ? templates.find((x) => x.id === editId) ?? null : null;
  const issues = draftIssues(draft);
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const setField = (id: string, patch: Partial<FormField>) => set({ fields: draft.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) });

  const load = (id: string) => {
    const tpl = templates.find((x) => x.id === id);
    if (!tpl) { setEditId(null); return; }
    setEditId(id);
    setShowIssues(false);
    setDraft({
      code: tpl.code, title: asLText(tpl.title), description: asLText(tpl.description), category: tpl.category,
      fields: (tpl.fields ?? []).map((f) => ({ ...f, label: asLText(f.label), placeholder: f.placeholder ? asLText(f.placeholder) : undefined, options: f.options?.map(asLText) })),
      audience: tpl.audience ?? {}, availableFrom: tpl.availableFrom ?? "", availableUntil: tpl.availableUntil ?? "",
    });
  };
  const startNew = () => { setEditId(null); setShowIssues(false); setDraft(emptyDraft(sections[0]?.id ?? "academic")); };

  const addField = (type: FormField["type"]) => {
    counter.current += 1;
    const id = `fld${Date.now().toString(36)}${counter.current}`;
    set({ fields: [...draft.fields, { id, type, required: false, label: { en: "", ar: "" }, options: type === "select" ? [{ en: "", ar: "" }, { en: "", ar: "" }] : undefined }] });
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= draft.fields.length) return;
    const next = [...draft.fields];
    [next[i], next[j]] = [next[j], next[i]];
    set({ fields: next });
  };

  const save = (status: "draft" | "published") => {
    if (status === "published" && issues.length) { setShowIssues(true); return; }
    if (!draft.title.en.trim() && !draft.title.ar.trim()) { setShowIssues(true); return; }
    const values = {
      title: { en: draft.title.en.trim() || draft.title.ar.trim(), ar: draft.title.ar.trim() || draft.title.en.trim() },
      description: draft.description, category: draft.category,
      fields: draft.fields.map((f) => ({
        ...f, options: f.type === "select" ? f.options : undefined,
        placeholder: f.placeholder && (asLText(f.placeholder).en || asLText(f.placeholder).ar) ? f.placeholder : undefined,
      })),
      audience: draft.audience, availableFrom: draft.availableFrom || null, availableUntil: draft.availableUntil || null, status,
    };
    if (editing) {
      const res = update("form_templates", editing.id, { ...values, versions: (editing.versions ?? 1) + 1 },
        L(`Updated form “${values.title.en}”`, `تحديث نموذج «${values.title.ar}»`), status === "published" ? "publish" : "edit");
      if (!res.ok) { toast({ title: t(L("Not saved", "لم يُحفظ")), description: t(res.error!), variant: "destructive" }); return; }
    } else {
      const code = `F-CB-${String(templates.filter((x) => String(x.code ?? "").startsWith("F-CB-")).length + 1).padStart(2, "0")}`;
      const res = create("form_templates", { ...values, code, versions: 1, submissions: 0, avgDays: 0 }, L(`Added form “${values.title.en}”`, `إضافة نموذج «${values.title.ar}»`));
      if (!res.ok) { toast({ title: t(L("Not saved", "لم يُحفظ")), description: t(res.error!), variant: "destructive" }); return; }
      if (res.id) setEditId(res.id);
      set({ code });
    }
    toast({
      title: t(status === "published" ? L("Form published", "نُشر النموذج") : L("Draft saved", "حُفظت المسودة")),
      description: t(status === "published"
        ? L("Users in the selected audience can now submit it.", "يمكن للمستخدمين ضمن الجمهور المحدد تقديمه الآن.")
        : L("Drafts are visible to form managers only.", "المسودات تظهر لمديري النماذج فقط.")),
    });
  };

  const aria = (en: string, ar: string, i: number) => t(L(`${en} ${i + 1}`, `${ar} ${i + 1}`));

  return (
    <SectionCard
      title={{ en: "Form builder", ar: "منشئ النماذج" }}
      description={{ en: "Bilingual fields, audience and availability. Saved forms are stored as structured data and reopened exactly as saved.", ar: "حقول ثنائية اللغة وجمهور وفترة إتاحة. تُحفظ النماذج كبيانات منظمة وتُفتح كما حُفظت تماماً." }}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <SelectFilter value={editId ?? ""} onChange={load} options={templates.map((x) => ({ value: x.id, label: x.title }))} className="w-[240px]" />
          <Button variant="outline" size="sm" className="gap-1.5" onClick={startNew}><Plus className="size-3.5" /> {t(L("New form", "نموذج جديد"))}</Button>
        </div>
      }
    >
      <div className="space-y-5" data-testid="form-builder">
        <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
          <div className="space-y-3">
            <BiInput value={draft.title} onChange={(title) => set({ title })} labelEn={L("Title (English)", "العنوان (بالإنجليزية)")} labelAr={L("Title (Arabic)", "العنوان (بالعربية)")} testId="form-title" />
            <BiInput value={draft.description} onChange={(description) => set({ description })} labelEn={L("Description (English)", "الوصف (بالإنجليزية)")} labelAr={L("Description (Arabic)", "الوصف (بالعربية)")} multiline />
          </div>
          <div className="space-y-1">
            <Label className="text-[11.5px]">{t(common.category)}</Label>
            <SelectFilter value={draft.category} onChange={(category) => set({ category })} options={sections.map((c) => ({ value: c.id, label: c.label }))} className="w-full" />
            {editing && (
              <p className="pt-2 text-[11px] text-muted-foreground">
                <span dir="ltr">{editing.code}</span> · {t(STATUS_LABEL[String(editing.status)] ?? L("", ""))}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
          <div>
            <p className="mb-2 text-xs font-bold text-muted-foreground">{t(L("Add a field", "إضافة حقل"))}</p>
            <div className="space-y-2">
              {FIELD_TYPES.map((ft) => (
                <button key={ft.type} onClick={() => addField(ft.type)} data-add-field={ft.type}
                  className="flex w-full items-center justify-between rounded-lg border border-dashed border-border bg-background px-3.5 py-2.5 text-[12.5px] font-semibold transition-colors hover:border-primary/50 hover:bg-accent/40">
                  {t(ft.label)} <Plus className="size-3.5 text-primary" />
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            {draft.fields.length === 0 ? (
              <div className="rounded-xl border border-border bg-background"><EmptyState icon={Wand2} title={L("Add fields to compose the form.", "أضف حقولاً لتكوين النموذج.")} /></div>
            ) : draft.fields.map((f, i) => (
              <div key={f.id} className="rounded-xl border border-border bg-card p-3.5" data-builder-field={f.type}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="outline">{t(FIELD_TYPES.find((x) => x.type === f.type)?.label ?? L(f.type, f.type))}</Badge>
                  <div className="flex items-center gap-1">
                    <label className="me-2 inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold">
                      <input type="checkbox" checked={f.required} onChange={() => setField(f.id, { required: !f.required })} className="size-3.5" />
                      {t(L("Required", "مطلوب"))}
                    </label>
                    <button className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-primary disabled:opacity-30" aria-label={aria("Move up field", "تحريك لأعلى الحقل", i)} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="size-3.5" /></button>
                    <button className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-primary disabled:opacity-30" aria-label={aria("Move down field", "تحريك لأسفل الحقل", i)} disabled={i === draft.fields.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-3.5" /></button>
                    <button className="rounded p-1 text-muted-foreground hover:bg-danger/10 hover:text-danger" aria-label={aria("Remove field", "حذف الحقل", i)} onClick={() => set({ fields: draft.fields.filter((x) => x.id !== f.id) })}><Trash2 className="size-3.5" /></button>
                  </div>
                </div>
                <BiInput value={f.label} onChange={(label) => setField(f.id, { label })} labelEn={L("Label (English)", "العنوان (بالإنجليزية)")} labelAr={L("Label (Arabic)", "العنوان (بالعربية)")} testId={`field-${i}`} />
                {["text", "textarea", "number"].includes(f.type) && (
                  <div className="mt-2">
                    <BiInput value={asLText(f.placeholder)} onChange={(placeholder) => setField(f.id, { placeholder })} labelEn={L("Hint text (English, optional)", "نص إرشادي (بالإنجليزية، اختياري)")} labelAr={L("Hint text (Arabic, optional)", "نص إرشادي (بالعربية، اختياري)")} />
                  </div>
                )}
                {f.type === "select" && (
                  <div className="mt-3 space-y-2" data-options>
                    <p className="text-[11.5px] font-bold text-muted-foreground">{t(L("Options", "الخيارات"))}</p>
                    {(f.options ?? []).map((o, oi) => (
                      <div key={oi} className="flex items-center gap-2">
                        <Input dir="ltr" lang="en" value={o.en} placeholder={t(L(`Option ${oi + 1} (English)`, `الخيار ${oi + 1} (بالإنجليزية)`))} onChange={(e) => setField(f.id, { options: (f.options ?? []).map((x, k) => (k === oi ? { ...x, en: e.target.value } : x)) })} />
                        <Input dir="rtl" lang="ar" value={o.ar} placeholder={t(L(`Option ${oi + 1} (Arabic)`, `الخيار ${oi + 1} (بالعربية)`))} onChange={(e) => setField(f.id, { options: (f.options ?? []).map((x, k) => (k === oi ? { ...x, ar: e.target.value } : x)) })} />
                        <button className="rounded p-1 text-muted-foreground hover:text-danger disabled:opacity-30" disabled={(f.options ?? []).length <= 1} aria-label={t(L(`Remove option ${oi + 1}`, `حذف الخيار ${oi + 1}`))} onClick={() => setField(f.id, { options: (f.options ?? []).filter((_, k) => k !== oi) })}><X className="size-3.5" /></button>
                      </div>
                    ))}
                    <Button variant="outline" size="sm" className="gap-1" onClick={() => setField(f.id, { options: [...(f.options ?? []), { en: "", ar: "" }] })}><Plus className="size-3.5" /> {t(L("Add option", "إضافة خيار"))}</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <AudienceEditor
          value={draft.audience}
          onChange={(audience) => set({ audience })}
          window={{ from: draft.availableFrom, until: draft.availableUntil }}
          onWindowChange={(w) => set({ availableFrom: w.from, availableUntil: w.until })}
        />

        {showIssues && issues.length > 0 && (
          <ul className="space-y-1 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-[12.5px] text-danger" role="alert" data-testid="builder-issues">
            {issues.map((m, i) => <li key={i}>• {t(m)}</li>)}
          </ul>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-[11.5px] text-muted-foreground">
            {fmtNum(draft.fields.length, lang)} {t(L("fields", "حقول"))} · {fmtNum(draft.fields.filter((f) => f.required).length, lang)} {t(L("required", "مطلوبة"))}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => save("draft")} data-testid="form-save-draft"><Save className="size-4" /> {t(L("Save draft", "حفظ كمسودة"))}</Button>
            <Button size="sm" className="gap-1.5 bg-gold text-primary hover:bg-gold/90" onClick={() => save("published")} data-testid="form-publish"><CheckCircle2 className="size-4" /> {t(L("Publish", "نشر"))}</Button>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

/* ================= Submit ================= */

function SubmitPage({ preselect }: { preselect?: string }) {
  const { t, lang } = useLang();
  const tx = useTx();
  const navigate = useUI((s) => s.navigate);
  const { toast } = useToast();
  const user = useCurrentUser();
  const role = useRole();
  const manager = canAct(role ?? undefined, "view", "form_templates");
  const { items: all, status: loadStatus } = useCollection<LiveTemplate>("form_templates");
  const { items: depts } = useCollection<Dept>("departments");
  // Non-managers receive only eligible forms from the server. Managers see the
  // whole library, so the same rule is applied here for the submit list (the
  // server checks again on submission).
  const templates = useMemo(() => (manager
    ? all.filter((x) => formAvailable(x, { role: role ?? "", departmentId: user?.departmentId ?? null }))
    : all.filter((x) => x.status === "published" || x.status === "active")), [all, manager, role, user?.departmentId]);
  const [templateId, setTemplateId] = useState(preselect ?? "");
  const myDept = depts.find((d) => normDept(d.id) === normDept(user?.departmentId))?.id ?? "";
  const [dept, setDept] = useState("");
  const [values, setValues] = useState<Record<string, FieldValue>>({});
  const [errors, setErrors] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const template = templates.find((f) => f.id === templateId) ?? templates[0];
  const requester = user?.name ?? L("—", "—");

  const upload = async (fieldId: string, file: File | undefined) => {
    if (!file) return;
    setUploading(fieldId);
    let ref: AttachmentRef | null = null;
    let err = "";
    const fd = new FormData();
    fd.set("file", file);
    const r = await uploadRequestAttachment(fd);
    if (r.ok && r.file) ref = r.file;
    else err = r.ok ? "upload_failed" : r.error;
    setUploading(null);
    if (!ref) {
      toast({ title: t(L("Attachment not uploaded", "لم يُرفع المرفق")), description: t(ERRORS[err] ?? L(err, err)), variant: "destructive" });
      return;
    }
    const done = ref;
    setValues((v) => ({ ...v, [fieldId]: done }));
  };

  const submit = async () => {
    if (!template) return;
    setErrors(null);
    const missing = (template.fields ?? []).filter((f) => f.required && (values[f.id] === undefined || values[f.id] === ""));
    if (missing.length) {
      setErrors(t(L(`Please complete: ${missing.map((f) => f.label.en).join(", ")}`, `يرجى استكمال: ${missing.map((f) => f.label.ar).join("، ")}`)));
      return;
    }
    setBusy(true);
    const data = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== ""));
    const res = await submitFormRequest({ templateId: template.id, departmentId: dept || myDept || null, data });
    setBusy(false);
    if (!res.ok) {
      setErrors(t(ERRORS[res.error] ?? L(`Not submitted: ${res.error}`, `لم يُقدَّم الطلب: ${res.error}`)));
      return;
    }
    const id = String(res.item?.id ?? "");
    await useCollections.getState().reload("requests");
    toast({
      title: t(L("Request submitted", "تم تقديم الطلب")),
      description: t(L(`Tracking number ${id}.`, `رقم المتابعة ${id}.`)),
    });
    setValues({});
    navigate("forms", "requests", { req: id });
  };

  if (!template) {
    return (
      <SectionCard title={{ en: "Submit a request", ar: "تقديم طلب" }}>
        <EmptyState
          icon={Inbox}
          title={loadStatus === "loading" || loadStatus === "idle" ? L("Loading forms…", "جارٍ تحميل النماذج…") : L("No forms are currently available to you.", "لا توجد نماذج متاحة لك حالياً.")}
          sub={L("Forms appear here when the faculty publishes them for your role, department or level.", "تظهر النماذج هنا عندما تنشرها الكلية لدورك أو قسمك أو مستواك.")}
        />
      </SectionCard>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      <SectionCard title={{ en: "1 · Choose a form", ar: "1 · اختر النموذج" }}>
        <div className="max-h-[520px] space-y-2 overflow-y-auto pe-1 scrollbar-slim" data-testid="available-forms">
          {templates.map((f) => (
            <button
              key={f.id}
              data-form={f.id}
              onClick={() => { setTemplateId(f.id); setValues({}); setErrors(null); }}
              className={cn("w-full rounded-lg border px-3.5 py-3 text-start transition-colors", f.id === template.id ? "border-primary bg-primary/[0.06]" : "border-border bg-background hover:border-primary/40")}
            >
              <p className="text-[12.5px] font-bold leading-snug">{t(f.title)}</p>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                <span dir="ltr">{f.code}</span>
                {f.availableUntil ? <> · {t(L("until", "حتى"))} {fmtDate(f.availableUntil, lang)}</> : null}
              </p>
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard title={{ en: "2 · Complete and submit", ar: "2 · أكمل الطلب وأرسله" }} description={template.description} action={<Badge variant="outline" dir="ltr">{template.code}</Badge>}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }} data-testid="request-form">
          <div className="space-y-1.5">
            <Label className="text-[12.5px]">{t(L("Department handling the request", "القسم المعني بالطلب"))}</Label>
            <SelectFilter value={dept || myDept} onChange={setDept} options={depts.map((d) => ({ value: String(d.id), label: d.name }))} className="w-full" />
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 px-3.5 py-2.5 text-[12px]">
            <Chip>{t(requester)}</Chip>
            <span className="text-muted-foreground">{t(L("is recorded as the requester (from your signed-in account).", "مسجَّل كمقدم الطلب (من حسابك الحالي)."))}</span>
          </div>

          {template.fields?.map((f) => {
            const v = values[f.id];
            return (
              <div key={f.id} className="space-y-1.5">
                <Label className="text-[12.5px]" htmlFor={`fld-${f.id}`}>{t(f.label)}{f.required && <span className="ms-0.5 text-danger">*</span>}</Label>
                {f.type === "textarea" ? (
                  <Textarea id={`fld-${f.id}`} dir="auto" rows={3} required={f.required} placeholder={tx(f.placeholder)} value={typeof v === "string" ? v : ""} onChange={(e) => setValues((x) => ({ ...x, [f.id]: e.target.value }))} />
                ) : f.type === "select" ? (
                  <SelectFilter value={typeof v === "string" ? v : ""} onChange={(val) => setValues((x) => ({ ...x, [f.id]: val }))} options={(f.options ?? []).map((o) => ({ value: o.en, label: o }))} className="w-full" />
                ) : f.type === "file" ? (
                  isAttachment(v) ? (
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-success/40 bg-success/[0.06] px-3.5 py-2.5 text-[12.5px]" data-attachment>
                      <span className="flex min-w-0 items-center gap-2 font-semibold text-success"><Paperclip className="size-4 shrink-0" /><span className="truncate" dir="auto">{v.name}</span> <span className="text-muted-foreground">({sizeText(v.size, lang)})</span></span>
                      <Button type="button" variant="ghost" size="sm" onClick={() => setValues((x) => { const n = { ...x }; delete n[f.id]; return n; })}>{t(L("Remove", "إزالة"))}</Button>
                    </div>
                  ) : (
                    <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-background px-4 py-5 text-[12.5px] font-semibold text-muted-foreground hover:border-primary/50">
                      {uploading === f.id ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
                      {t(uploading === f.id ? L("Uploading…", "جارٍ الرفع…") : L("Choose a file — PDF, PNG or JPEG, up to 10 MB", "اختر ملفاً — PDF أو PNG أو JPEG حتى 10 ميجابايت"))}
                      <input id={`fld-${f.id}`} type="file" accept="application/pdf,image/png,image/jpeg" className="sr-only" data-file-input={f.id} onChange={(e) => void upload(f.id, e.target.files?.[0])} />
                    </label>
                  )
                ) : (
                  <Input
                    id={`fld-${f.id}`}
                    type={f.type === "date" ? "date" : f.type === "number" ? "number" : "text"}
                    dir={f.type === "date" || f.type === "number" ? "ltr" : "auto"}
                    required={f.required}
                    placeholder={tx(f.placeholder)}
                    value={typeof v === "string" ? v : ""}
                    onChange={(e) => setValues((x) => ({ ...x, [f.id]: e.target.value }))}
                  />
                )}
              </div>
            );
          })}
          {errors && <p className="rounded-lg bg-danger/10 px-3.5 py-2.5 text-[12.5px] font-semibold text-danger" role="alert" data-testid="request-error">{errors}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-[11px] text-muted-foreground">{t(L("You will receive a tracking number and can follow every stage of the request.", "ستحصل على رقم متابعة ويمكنك تتبّع كل مرحلة من مراحل الطلب."))}</p>
            <Button type="submit" disabled={busy || !!uploading} className="gap-2 bg-gold text-primary hover:bg-gold/90" data-testid="request-submit">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} {t(L("Submit request", "إرسال الطلب"))}
            </Button>
          </div>
        </form>
      </SectionCard>
    </div>
  );
}

/* ================= Requests tracking ================= */

const REQUEST_STATUSES: { value: string; label: LText }[] = [
  { value: "pending", label: { en: "Pending", ar: "قيد الانتظار" } },
  { value: "in_progress", label: { en: "In progress", ar: "جارٍ" } },
  { value: "under_review", label: { en: "Under review", ar: "قيد المراجعة" } },
  { value: "approved", label: { en: "Approved", ar: "معتمد" } },
  { value: "completed", label: { en: "Completed", ar: "مكتمل" } },
  { value: "rejected", label: { en: "Returned", ar: "مُعاد" } },
];

function RequestsPage() {
  const { t, lang } = useLang();
  const navigate = useUI((s) => s.navigate);
  const route = useUI((s) => s.route);
  const { toast } = useToast();
  const role = useRole();
  const user = useCurrentUser();
  const canReview = canAct(role ?? undefined, "approve", "requests");
  const canSubmit = canAct(role ?? undefined, "create", "requests");
  const { items: requests, update } = useCollection<LiveRequest>("requests");
  const { items: templates } = useCollection<LiveTemplate>("form_templates");
  const { items: depts } = useCollection<Dept>("departments");
  const [status, setStatus] = useState("__all__");
  const [detailId, setDetailId] = useState<string | null>(route.params.req ?? null);

  React.useEffect(() => { if (route.params.req) setDetailId(route.params.req); }, [route.params.req]);

  const rows = requests.filter((r) => status === "__all__" || r.status === status);
  const detail = requests.find((r) => r.id === detailId) ?? null;
  const actor = user?.name ?? L("Reviewer", "المراجع");
  const deptName = (r: LiveRequest) => depts.find((d) => normDept(d.id) === normDept(r.departmentId))?.name ?? r.department;

  const advance = (r: LiveRequest, approve: boolean) => {
    const at = new Date().toISOString().slice(0, 10);
    const next = Math.min((r.step ?? 0) + 1, 4);
    const patch: Record<string, unknown> = approve
      ? {
          step: next,
          status: next >= 4 ? "approved" : next === 1 ? "in_progress" : "under_review",
          history: [...(r.history ?? []), { step: next, actor, at, note: L(`Moved to stage ${next + 1} of 5`, `انتقل إلى المرحلة ${next + 1} من 5`) }],
        }
      : { step: -1, status: "rejected", history: [...(r.history ?? []), { step: -1, actor, at, note: L("Returned for revision", "أُعيد للتعديل") }] };
    const res = update("requests", r.id, patch,
      approve ? L(`Request ${r.id} advanced`, `تقدّم الطلب ${r.id}`) : L(`Request ${r.id} returned`, `أُعيد الطلب ${r.id}`), approve ? "approve" : "reject");
    if (!res.ok) { toast({ title: t(L("Action failed", "فشل الإجراء")), description: t(res.error!), variant: "destructive" }); return; }
    toast({ title: t(approve ? L("Request advanced", "تقدّم الطلب") : L("Request returned", "أُعيد الطلب")) });
  };

  const inFlight = requests.filter((r) => ["pending", "submitted", "in_progress", "under_review"].includes(r.status)).length;
  const done = requests.filter((r) => ["approved", "completed"].includes(r.status)).length;

  const columns: Column<LiveRequest>[] = [
    {
      key: "id",
      header: { en: "Request", ar: "الطلب" },
      sortValue: (r) => r.id,
      render: (r) => (
        <div>
          <p className="text-[12.5px] font-extrabold text-primary" dir="ltr">{r.id}</p>
          <p className="max-w-[260px] truncate text-[12px] text-muted-foreground">{t(r.title)}</p>
        </div>
      ),
    },
    ...(canReview ? [{ key: "requester", header: { en: "Requester", ar: "مقدم الطلب" }, render: (r: LiveRequest) => <span className="text-[12.5px]">{t(r.requester)}</span> } as Column<LiveRequest>] : []),
    { key: "dept", header: { en: "Department", ar: "القسم" }, render: (r) => <span className="text-[12.5px]">{t(deptName(r) ?? L("—", "—"))}</span> },
    { key: "submitted", header: { en: "Submitted", ar: "تاريخ التقديم" }, sortValue: (r) => r.submittedAt, render: (r) => <span className="text-[12.5px] tabular-nums">{fmtDate(r.submittedAt, lang)}</span> },
    {
      key: "stage",
      header: { en: "Stage", ar: "المرحلة" },
      render: (r) => <span className="text-[12px] font-semibold">{r.step < 0 ? t(L("Returned", "مُعاد")) : `${fmtNum(r.step + 1, lang)} / ${fmtNum(5, lang)} — ${t(workflowSteps[Math.min(r.step, 4)])}`}</span>,
    },
    { key: "status", header: common.status, render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "act",
      header: { en: "Actions", ar: "الإجراءات" },
      headerClassName: "sr-only",
      className: "text-end",
      render: (r) => (
        <Button variant="ghost" size="sm" className="gap-1 text-primary" onClick={() => setDetailId(r.id)} data-track={r.id}>
          <ChevronRight className="size-3.5 rtl:rotate-180" /> {t(L("Track", "تتبع"))}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4" data-testid="requests-page">
      <div className="grid grid-cols-3 gap-3">
        {[
          { l: canReview ? L("Requests in your scope", "الطلبات ضمن نطاقك") : L("My requests", "طلباتي"), v: requests.length, c: "text-primary" },
          { l: L("In progress", "قيد المعالجة"), v: inFlight, c: "text-secondary" },
          { l: L("Approved / completed", "معتمدة / مكتملة"), v: done, c: "text-success" },
        ].map((s, i) => (
          <div key={i} className="rounded-xl border border-border bg-card px-4 py-3.5 shadow-sm">
            <p className={cn("text-2xl font-extrabold tabular-nums", s.c)}>{fmtNum(s.v, lang)}</p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-muted-foreground">{t(s.l)}</p>
          </div>
        ))}
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        searchValue={(r) => `${r.id} ${r.title.en} ${r.title.ar} ${r.requester?.en ?? ""} ${r.requester?.ar ?? ""}`}
        searchPlaceholder={{ en: "Search by number, title or requester…", ar: "ابحث بالرقم أو العنوان أو مقدم الطلب…" }}
        pageSize={8}
        emptyTitle={canReview ? { en: "No requests in your scope.", ar: "لا توجد طلبات ضمن نطاقك." } : { en: "You have not submitted any requests yet.", ar: "لم تقدّم أي طلبات بعد." }}
        toolbarExtra={<SelectFilter value={status} onChange={setStatus} allLabel={common.allStatuses} options={REQUEST_STATUSES} />}
      />

      <Dialog open={!!detail} onOpenChange={(v) => !v && setDetailId(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          {detail && (() => {
            const tpl = templates.find((x) => x.id === detail.templateId);
            const fieldsById = new Map<string, FormField>((tpl?.fields ?? []).map((f) => [f.id, f]));
            return (
              <>
                <DialogHeader>
                  <DialogTitle className="flex flex-wrap items-center gap-2.5 text-lg">
                    <span className="rounded-lg bg-primary px-2.5 py-1 text-[12px] font-extrabold text-white" dir="ltr">{detail.id}</span>
                    <span className="text-[15px]">{t(detail.title)}</span>
                  </DialogTitle>
                  <DialogDescription className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span>{t(detail.requester)}</span>
                    <span>{fmtDate(detail.submittedAt, lang)}</span>
                    <StatusBadge status={detail.status} />
                  </DialogDescription>
                </DialogHeader>
                <div className="rounded-xl border border-border bg-background p-5"><WorkflowSteps steps={workflowSteps} current={detail.step} rejected={detail.step < 0} /></div>
                {detail.data && Object.keys(detail.data).length > 0 && (
                  <div>
                    <p className="mb-2.5 text-xs font-bold text-muted-foreground">{t(L("Submitted information", "البيانات المقدّمة"))}</p>
                    <dl className="grid gap-2 sm:grid-cols-2" data-testid="request-data">
                      {Object.entries(detail.data).map(([k, v]) => {
                        const f = fieldsById.get(k);
                        const opt = f?.type === "select" ? (f.options ?? []).find((o) => o.en === v) : undefined;
                        return (
                          <div key={k} className="rounded-lg border border-border bg-background px-3 py-2">
                            <dt className="text-[10.5px] font-bold text-muted-foreground">{f ? t(f.label) : k}</dt>
                            <dd className="mt-0.5 break-words text-[12.5px] font-medium" dir="auto">
                              {opt ? t(opt) : isAttachment(v) ? (
                                <a className="inline-flex items-center gap-1 text-primary hover:underline" href={`/api/files/request/${encodeURIComponent(detail.id)}/${encodeURIComponent(k)}`} target="_blank" rel="noopener noreferrer" data-attachment-link>
                                  <Paperclip className="size-3.5" />{v.name} ({sizeText(v.size, lang)})
                                </a>
                              ) : String(v ?? "—")}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  </div>
                )}
                <div>
                  <p className="mb-2.5 text-xs font-bold text-muted-foreground">{t(L("History", "السجل"))}</p>
                  <ol className="relative space-y-3.5 ps-5">
                    <span className="absolute inset-y-2 start-[6px] w-px bg-border" />
                    {(detail.history ?? []).map((h, i) => (
                      <li key={i} className="relative">
                        <span className={cn("absolute -start-5 top-0.5 size-3 rounded-full border-2 border-card", h.step < 0 ? "bg-danger" : h.at ? "bg-success" : "bg-muted-foreground/40")} />
                        <p className="text-[12.5px] font-bold">{h.step < 0 ? t(L("Returned", "إعادة")) : t(workflowSteps[Math.max(0, h.step)])}<span className="ms-2 font-medium text-muted-foreground">· {t(h.actor)}</span></p>
                        <p className="text-[11.5px] text-muted-foreground">{t(h.note)}{h.at ? ` · ${fmtDate(h.at, lang)}` : ""}</p>
                      </li>
                    ))}
                  </ol>
                </div>
                {canReview && detail.step >= 0 && detail.step < 4 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gold/[0.08] px-4 py-3">
                    <p className="flex items-center gap-2 text-[12px] font-semibold text-primary"><ArrowLeftRight className="size-4" />{t(L("Review: advance or return this request", "المراجعة: قدّم الطلب أو أعده"))}</p>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="gap-1.5 border-danger/40 text-danger hover:bg-danger/10 hover:text-danger" onClick={() => advance(detail, false)}><Undo2 className="size-3.5" /> {t(L("Return", "إعادة"))}</Button>
                      <Button size="sm" className="gap-1.5 bg-success text-white hover:bg-success/90" onClick={() => advance(detail, true)}><CheckCircle2 className="size-3.5" /> {t(L("Approve and advance", "اعتماد ونقل للمرحلة التالية"))}</Button>
                    </div>
                  </div>
                )}
                {detail.step >= 4 && <div className="flex items-center gap-2 rounded-xl bg-success/10 px-4 py-3 text-[13px] font-bold text-success"><Layers className="size-4" />{t(L("Completed.", "اكتمل الطلب."))}</div>}
                {detail.step < 0 && <div className="flex items-center gap-2 rounded-xl bg-danger/10 px-4 py-3 text-[13px] font-bold text-danger"><Undo2 className="size-4" />{t(L("Returned for revision — you may submit a new request.", "أُعيد للتعديل — يمكنك تقديم طلب جديد."))}</div>}
                {detail.ref && <InfoItem label={{ en: "Reference", ar: "المرجع" }} value={detail.ref} />}
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {canSubmit && (
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-5 py-4 shadow-sm">
          <p className="flex items-center gap-2 text-[12.5px] text-muted-foreground"><CalendarRange className="size-4" />{t(L("Need a new request?", "تحتاج إلى طلب جديد؟"))}</p>
          <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate("forms", "submit")}><Plus className="size-4" /> {t(L("New request", "طلب جديد"))}</Button>
        </div>
      )}
    </div>
  );
}
