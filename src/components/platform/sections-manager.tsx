"use client";

import React, { useState } from "react";
import { Plus, X, Check, AlertTriangle, ArrowRightLeft, Layers } from "lucide-react";
import { useLang, L, type LText } from "@/lib/i18n";
import { useCollection } from "@/lib/collections";
import { canAct, useRole } from "@/lib/rbac";
import { SectionCard, EmptyState, StatusBadge } from "./ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

/* ============================================================
 * Sections Manager — manages the categories/sections of another
 * collection (e.g. form_sections for form_templates).
 *
 * - Add / edit / delete sections with bilingual names
 * - Display order control
 * - Publish / unpublish (active/draft)
 * - DELETE PROTECTION: a section that still contains records can
 *   only be deleted through a reassignment step — the records are
 *   moved to another section first, never orphaned.
 * ============================================================ */

export function SectionsManager({
  sectionsKey,
  itemsKey,
  itemsJoinField,
  itemLabel,
  sectionsLabel,
}: {
  sectionsKey: string;
  itemsKey: string;
  /** field on the item records that stores the section id */
  itemsJoinField: string;
  itemLabel: LText;
  sectionsLabel: LText;
}) {
  const { t } = useLang();
  const { toast } = useToast();
  const role = useRole();
  const canManage = canAct(role ?? undefined, "edit", sectionsKey);
  const { items: sections, hardDelete } = useCollection(sectionsKey);
  const { items: allItems, update: updateItem } = useCollection(itemsKey);

  const [dialog, setDialog] = useState<{ mode: "create" | "edit"; item?: any } | null>(null);
  const [confirming, setConfirming] = useState<any | null>(null);
  const [reassignTo, setReassignTo] = useState<string>("");

  const rows = [...sections].sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
  const countFor = (sectionId: string) =>
    allItems.filter((x: any) => String(x[itemsJoinField]) === sectionId && !x.archived).length;

  if (!canManage) {
    return (
      <p className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-4 py-2.5 text-[12px] text-muted-foreground">
        <Layers className="size-4 shrink-0 text-secondary" />
        {t(L(
          "Read-only access — your role cannot manage this sections list.",
          "وصول للقراءة فقط — دورك لا يملك صلاحية إدارة هذه الأقسام."
        ))}
      </p>
    );
  }

  return (
    <SectionCard
      title={sectionsLabel}
      description={L(
        "Add, edit, reorder, publish or unpublish sections. Sections still containing records can only be deleted through reassignment.",
        "أضف أو حرر أو أعد ترتيب أو انشر أو أوقف الأقسام. لا تُحذف الأقسام التي تحوي سجلات إلا عبر إعادة إسناد."
      )}
      action={
        <Button size="sm" className="gap-1.5" onClick={() => setDialog({ mode: "create" })}>
          <Plus className="size-4" /> {t(L("New section", "قسم جديد"))}
        </Button>
      }
    >
      {rows.length === 0 ? (
        <EmptyState
          icon={Layers}
          title={L("No sections yet", "لا توجد أقسام بعد")}
          sub={L("Create the first section to start organizing records.", "أنشئ أول قسم لتنظيم السجلات.")}
        />
      ) : (
        <ul className="space-y-2.5">
          {rows.map((s: any) => {
            const count = countFor(s.id);
            return (
              <li
                key={s.id}
                className={cn(
                  "flex flex-wrap items-center gap-3 rounded-xl border bg-background px-4 py-3",
                  s.status === "draft" ? "border-dashed border-border" : "border-border"
                )}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[11px] font-extrabold text-primary">
                  {s.order ?? 0}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-bold">{t(s.name)}</p>
                  {s.description ? <p className="truncate text-[11.5px] text-muted-foreground">{t(s.description)}</p> : null}
                </div>
                <Badge variant="outline" className="shrink-0 text-[10.5px] font-bold">
                  {count} {t(itemLabel)}
                </Badge>
                <StatusBadge status={s.status ?? "active"} />
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1 text-primary"
                    onClick={() => setDialog({ mode: "edit", item: { ...s } })}
                  >
                    {t(L("Edit", "تعديل"))}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1 text-danger hover:text-danger"
                    onClick={() => { setConfirming(s); setReassignTo(""); }}
                  >
                    {t(L("Delete", "حذف"))}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Add / edit dialog */}
      <Dialog open={!!dialog} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent className="sm:max-w-lg">
          {dialog && (
            <SectionForm
              key={`${dialog.mode}-${dialog.item?.id ?? "new"}`}
              sectionsKey={sectionsKey}
              mode={dialog.mode}
              item={dialog.item}
              sectionsLabel={sectionsLabel}
              onClose={() => setDialog(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation (with reassignment when the section has records) */}
      <AlertDialog open={!!confirming} onOpenChange={(v) => !v && setConfirming(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-danger" />
              {t(L("Delete this section?", "حذف هذا القسم؟"))}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirming && countFor(confirming.id) > 0
                ? t(L(
                    `This section still contains ${countFor(confirming.id)} records. Choose a target section to move them to first — the section can only be deleted after reassignment.`,
                    `لا يزال هذا القسم يحوي ${countFor(confirming.id)} سجلاً. اختر قسم الهدف لنقلها أولاً — لا يمكن حذف القسم إلا بعد إعادة الإسناد.`
                  ))
                : t(L("The section is empty — it will be deleted permanently.", "القسم فارغ — سيُحذف نهائياً."))}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {confirming && countFor(confirming.id) > 0 && (
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">{t(L("Move its records to:", "نقل سجلاته إلى:"))}</Label>
              <Select value={reassignTo} onValueChange={setReassignTo}>
                <SelectTrigger><SelectValue placeholder={t(L("Select target section…", "اختر قسم الهدف…"))} /></SelectTrigger>
                <SelectContent>
                  {sections
                    .filter((s: any) => s.id !== confirming.id)
                    .map((s: any) => (
                      <SelectItem key={s.id} value={s.id}>{t(s.name)}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>{t(L("Cancel", "إلغاء"))}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-white hover:bg-danger/90"
              disabled={!!confirming && countFor(confirming.id) > 0 && !reassignTo}
              onClick={() => {
                if (!confirming) return;
                const count = countFor(confirming.id);
                if (count > 0) {
                  if (!reassignTo) return;
                  let moved = 0;
                  allItems.forEach((x: any) => {
                    if (String(x[itemsJoinField]) === confirming.id && !x.archived) {
                      const res = updateItem(itemsKey, x.id, { [itemsJoinField]: reassignTo }, L("Reassigned record to another section", "إعادة إسناد سجل إلى قسم آخر"));
                      if (res.ok) moved++;
                    }
                  });
                  const res = hardDelete(sectionsKey, confirming.id);
                  if (!res.ok) {
                    toast({ title: t(L("Permission denied", "الصلاحية مرفوضة")), description: t(res.error!), variant: "destructive" });
                    return;
                  }
                  toast({
                    title: t(L("Section deleted after reassignment", "حُذف القسم بعد إعادة الإسناد")),
                    description: t(L(`${moved} records were moved to the selected section.`, `نُقل ${moved} سجلاً إلى القسم المحدد.`)),
                  });
                } else {
                  const res = hardDelete(sectionsKey, confirming.id);
                  if (!res.ok) {
                    toast({ title: t(L("Permission denied", "الصلاحية مرفوضة")), description: t(res.error!), variant: "destructive" });
                    return;
                  }
                  toast({ title: t(L("Section deleted", "تم حذف القسم")) });
                }
                setConfirming(null);
              }}
            >
              <ArrowRightLeft className="me-1 size-3.5" />
              {confirming && countFor(confirming.id) > 0 ? t(L("Move & delete", "نقل وحذف")) : t(L("Delete permanently", "حذف نهائي"))}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SectionCard>
  );
}

/** Section add/edit form — writes through the collections layer. */
function SectionForm({
  sectionsKey, mode, item, sectionsLabel, onClose,
}: {
  sectionsKey: string;
  mode: "create" | "edit";
  item?: any;
  sectionsLabel: LText;
  onClose: () => void;
}) {
  const { t } = useLang();
  const { toast } = useToast();
  const { create, update } = useCollection(sectionsKey);
  const [draft, setDraft] = useState<Record<string, any>>(
    item ?? { name: { en: "", ar: "" }, description: { en: "", ar: "" }, order: 10, status: "active" }
  );

  const set = (k: string, v: any) => setDraft((d) => ({ ...d, [k]: v }));
  const setLang = (k: string, part: "en" | "ar", v: string) =>
    setDraft((d) => ({ ...d, [k]: { ...(d[k] ?? { en: "", ar: "" }), [part]: v } }));

  const save = () => {
    if (!draft.name?.en && !draft.name?.ar) {
      toast({ title: t(L("Section name is required", "اسم القسم مطلوب")), variant: "destructive" });
      return;
    }
    const res = mode === "edit" && item
      ? update(sectionsKey, item.id, draft, L(`Updated section “${draft.name?.en ?? ""}”`, `تحديث قسم «${draft.name?.ar ?? ""}»`))
      : create(sectionsKey, { ...draft, status: draft.status ?? "active" }, L(`Added section “${draft.name?.en ?? ""}”`, `إضافة قسم «${draft.name?.ar ?? ""}»`));
    if (!res.ok) {
      toast({ title: t(L("Permission denied", "الصلاحية مرفوضة")), description: t(res.error!), variant: "destructive" });
      return;
    }
    toast({ title: t(L("Section saved", "تم حفظ القسم")), description: t(L("Forms and filters reflect the change immediately.", "تعكس النماذج والتصفية التغيير فوراً.")) });
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Layers className="size-5 text-primary" />
          {mode === "edit" ? t(L("Edit section", "تعديل القسم")) : t(sectionsLabel)}
        </DialogTitle>
        <DialogDescription>
          {t(L("Bilingual names, description and display order.", "أسماء ثنائية اللغة ووصف وترتيب عرض."))}
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">{t(L("Name (English)", "الاسم (إنجليزي)"))} <span className="text-danger">*</span></Label>
          <Input value={draft.name?.en ?? ""} onChange={(e) => setLang("name", "en", e.target.value)} dir="ltr" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">{t(L("Name (Arabic)", "الاسم (عربي)"))} <span className="text-danger">*</span></Label>
          <Input value={draft.name?.ar ?? ""} onChange={(e) => setLang("name", "ar", e.target.value)} dir="rtl" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold">{t(L("Description", "الوصف"))}</Label>
          <Textarea rows={2} value={draft.description?.en ?? ""} onChange={(e) => setLang("description", "en", e.target.value)} dir="ltr" placeholder="English description" />
          <Textarea rows={2} value={draft.description?.ar ?? ""} onChange={(e) => setLang("description", "ar", e.target.value)} dir="rtl" placeholder="الوصف بالعربية" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">{t(L("Display order", "ترتيب العرض"))}</Label>
            <Input type="number" value={draft.order ?? 10} onChange={(e) => set("order", Number(e.target.value))} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">{t(L("Status", "الحالة"))}</Label>
            <Select value={draft.status ?? "active"} onValueChange={(v) => set("status", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">{t(L("Published", "منشور"))}</SelectItem>
                <SelectItem value="draft">{t(L("Unpublished (draft)", "غير منشور (مسودة)"))}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
      <DialogFooter className="gap-2">
        <Button variant="outline" onClick={onClose} className="gap-1.5">
          <X className="size-4" /> {t(L("Cancel", "إلغاء"))}
        </Button>
        <Button onClick={save} className="gap-1.5">
          <Check className="size-4" /> {mode === "edit" ? t(L("Save changes", "حفظ التغييرات")) : t(L("Add section", "إضافة القسم"))}
        </Button>
      </DialogFooter>
    </>
  );
}
