"use client";

/* Contextual management on the public pages (V3.2). Buttons appear only for
 * viewers whose permissions allow the action (decided on the server); they
 * open a side panel with the same CMS editor. Every save is authorised again
 * by the server action and, in live mode, by PostgreSQL RLS. */

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { loc, type Lang, type LText } from "@/lib/i18n-core";
import { useSession } from "@/lib/rbac";
import { useUI } from "@/lib/store";
import { whenIdle } from "@/lib/collections";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

const ContextualEditor = dynamic(() => import("./contextual-editor"), {
  ssr: false,
  loading: () => <p className="flex items-center gap-2 py-10 text-sm text-ink-soft"><Loader2 className="size-4 animate-spin" aria-hidden />Loading editor…</p>,
});

const TITLES: Record<string, LText> = {
  departments: { en: "Departments", ar: "الأقسام العلمية" }, staff_members: { en: "Faculty profiles", ar: "ملفات أعضاء هيئة التدريس" },
  labs: { en: "Laboratories", ar: "المعامل" }, research_projects: { en: "Research projects", ar: "المشروعات البحثية" },
  publications: { en: "Publications", ar: "المنشورات" }, partnerships: { en: "Partnerships", ar: "الشراكات" },
  partnership_categories: { en: "Partnership categories", ar: "فئات الشراكات" }, academic_documents: { en: "Academic documents", ar: "الوثائق الأكاديمية" },
  student_activities: { en: "Student activities", ar: "الأنشطة الطلابية" }, news: { en: "News", ar: "الأخبار" }, events: { en: "Events", ar: "الفعاليات" },
  social_links: { en: "Social media links", ar: "روابط التواصل الاجتماعي" }, pages: { en: "Website pages", ar: "صفحات الموقع" },
  programs: { en: "Academic programmes", ar: "البرامج الأكاديمية" }, hero_slides: { en: "Homepage hero", ar: "واجهة الصفحة الرئيسية" },
  announcements: { en: "Announcements", ar: "الإعلانات" }, contact_messages: { en: "Contact messages", ar: "رسائل التواصل" },
  units: { en: "Units & centres", ar: "الوحدات والمراكز" },
};

export type ContextAction = {
  collection: string;
  mode: "edit" | "add" | "manage";
  label: LText;
  id?: string;
  defaults?: Record<string, unknown>;
  /** Restrict the manager list to one department (normalised id). */
  department?: string | null;
  /** Restrict the manager list to these record ids. */
  ids?: string[];
};

const norm = (v: unknown) => (typeof v === "string" ? v.replace(/^dept-/, "") : null);

/** One contextual action button + side panel with the CMS editor. */
export function ContextualAction({ action, lang, tone = "light" }: { action: ContextAction; lang: Lang; tone?: "light" | "dark" }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const ready = useSession((s) => s.workspace !== null);
  useEffect(() => { if (open) useUI.setState({ lang }); }, [open, lang]);
  if (!TITLES[action.collection]) return null;
  const Icon = action.mode === "add" ? Plus : action.mode === "edit" ? Pencil : Settings2;
  const scope = action.ids ? (x: any) => action.ids!.includes(String(x.id))
    : action.department ? (x: any) => norm(x.dep ?? x.departmentId ?? (action.collection === "departments" ? x.id : null)) === norm(action.department) : undefined;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-context-action={`${action.mode}:${action.collection}`} disabled={!ready}
        className={cn("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-semibold transition-colors disabled:opacity-50",
          tone === "dark" ? "bg-white/12 text-white ring-1 ring-white/30 hover:bg-white/20" : "border border-brand/25 bg-white text-brand-ink hover:border-brand hover:bg-brand-soft")}>
        <Icon className="size-3.5" aria-hidden /> {loc(action.label, lang)}
      </button>
      <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) void whenIdle().then(() => router.refresh()); }}>
        <SheetContent side={lang === "ar" ? "left" : "right"} className="w-full overflow-y-auto p-0 sm:max-w-[920px]">
          <SheetHeader className="border-b border-line px-6 py-4">
            <SheetTitle className="text-start text-brand-ink">{loc(TITLES[action.collection], lang)}</SheetTitle>
            <SheetDescription className="text-start">
              {lang === "ar" ? "تُحفظ التغييرات وفق صلاحياتك ومسار المراجعة والنشر. أغلق اللوحة لتحديث الصفحة." : "Changes follow your permissions and the review & publishing workflow. Close the panel to refresh the page."}
            </SheetDescription>
          </SheetHeader>
          <div className="p-6">
            {open && ready && (
              <ContextualEditor collection={action.collection} scope={scope}
                autoOpen={action.mode === "edit" && action.id ? { id: action.id } : action.mode === "add" ? { create: true, defaults: action.defaults as Record<string, any> } : undefined} />
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

/** Row of contextual actions with a small "you can manage this" label. */
export function ManageBar({ actions, lang, tone = "light", className }: { actions: ContextAction[]; lang: Lang; tone?: "light" | "dark"; className?: string }) {
  if (!actions.length) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)} data-manage-bar>
      <span className={cn("text-[11.5px] font-semibold uppercase tracking-wide", tone === "dark" ? "text-white/70" : "text-ink-soft")}>
        {lang === "ar" ? "إدارة:" : "Manage:"}
      </span>
      {actions.map((a, i) => <ContextualAction key={`${a.collection}-${a.mode}-${a.id ?? i}`} action={a} lang={lang} tone={tone} />)}
    </div>
  );
}
