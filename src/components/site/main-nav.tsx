"use client";

/* Main navigation of the unified website (V3.2): the same structure for every
 * visitor and role. Academic is a top-level item with a mega-menu; Units &
 * Centres and News & Events have dropdowns; signed-in users get a "My workspace" menu listing
 * only the tools their active role may open (same rules as the server). */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen, Building2, ChevronDown, ClipboardList, Download, FlaskConical, GraduationCap, LayoutGrid, Menu, Users, X,
  CalendarDays, ClipboardCheck, Newspaper,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { loc, type Lang, type LText } from "@/lib/i18n-core";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { NavNode } from "./header-nav";
import { workspaceGroups, type ClientViewerLite } from "./workspace-menu";
import { LangSwitch } from "./lang-switch";
import { UNIT_GROUPS, UNITS_PATH } from "@/lib/units";
import { unitGroupIcon } from "./unit-icons";

/** Icon and description of the drop-down entries, by address. */
const NAV_META: Record<string, { icon: React.ElementType; desc: LText }> = {
  "/academic/programmes": { icon: GraduationCap, desc: { en: "Bachelor's programme, specialisations and careers", ar: "برنامج البكالوريوس وتخصصاته ومساراته المهنية" } },
  "/academic/departments": { icon: Building2, desc: { en: "The four academic departments", ar: "الأقسام العلمية الأربعة" } },
  "/academic/faculty": { icon: Users, desc: { en: "Directory and academic profiles", ar: "دليل أعضاء هيئة التدريس وملفاتهم" } },
  "/academic/laboratories": { icon: FlaskConical, desc: { en: "Teaching and research labs", ar: "معامل التدريس والبحث" } },
  "/academic/study-plans": { icon: ClipboardList, desc: { en: "Plans by specialisation and level", ar: "الخطط حسب التخصص والمستوى" } },
  "/academic/regulations": { icon: Download, desc: { en: "Download the academic regulations", ar: "تحميل اللائحة الأكاديمية" } },
  "/news": { icon: Newspaper, desc: { en: "Stories from the faculty", ar: "أخبار الكلية" } },
  "/events": { icon: CalendarDays, desc: { en: "Upcoming and past events", ar: "الفعاليات القادمة والسابقة" } },
  ...Object.fromEntries(UNIT_GROUPS.map((g) => [`${UNITS_PATH}?group=${g.id}`, { icon: unitGroupIcon(g.id), desc: g.summary }])),
  "/quality-assurance": { icon: ClipboardCheck, desc: { en: "How the faculty assures quality, and its documents", ar: "كيف تضمن الكلية الجودة، ووثائقها" } },
};

function active(pathname: string, node: NavNode) {
  const m = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  return m(node.href) || node.children.some((c) => m(c.href));
}

export function MainNav({ items, lang }: { items: NavNode[]; lang: Lang }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const t = (v: LText) => loc(v, lang);

  // Entries that differ only in their query (?group=…) keep the pathname: they also close the menu on click.
  useEffect(() => setOpen(null), [pathname]);
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(null); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, []);

  const itemCls = (on: boolean) => cn(
    "relative flex h-full items-center gap-1 whitespace-nowrap px-[7px] text-[13.5px] font-semibold text-white/90 transition-colors hover:bg-white/10 hover:text-white",
    "after:absolute after:inset-x-2.5 after:bottom-0 after:h-[3px] after:rounded-t after:bg-iu-orange after:transition-opacity",
    on ? "text-white after:opacity-100" : "after:opacity-0",
  );

  return (
    // The items need about 1150px: narrower screens use the drawer (MobileMainNav).
    <div ref={ref} className="hidden h-12 items-stretch justify-between xl:flex" role="navigation" aria-label={lang === "ar" ? "التنقل الرئيسي" : "Main navigation"}>
      {items.map((item) => {
        const on = active(pathname, item);
        if (!item.children.length) {
          return <Link key={item.id} href={item.href} aria-current={on ? "page" : undefined} className={itemCls(on)}>{t(item.label)}</Link>;
        }
        const expanded = open === item.id;
        const mega = item.href === "/academic";
        return (
          <div key={item.id} className="relative flex" onMouseEnter={() => setOpen(item.id)} onMouseLeave={() => setOpen((o) => (o === item.id ? null : o))}>
            <Link href={item.href} aria-current={on ? "page" : undefined} className={cn(itemCls(on || expanded), "pe-1.5")}>{t(item.label)}</Link>
            <button type="button" aria-expanded={expanded} aria-controls={`menu-${item.id}`} aria-label={`${t(item.label)} — ${lang === "ar" ? "القائمة" : "menu"}`}
              onClick={() => setOpen(expanded ? null : item.id)} className="flex items-center pe-2 text-white/80 hover:text-white">
              <ChevronDown className={cn("size-3.5 transition-transform", expanded && "rotate-180")} aria-hidden />
            </button>
            <div id={`menu-${item.id}`} hidden={!expanded}
              className={cn("absolute top-full z-50 rounded-b-lg border border-t-0 border-line bg-white shadow-xl", mega ? "w-[640px] p-5 ltr:left-0 rtl:right-0" : "w-80 p-3 ltr:left-0 rtl:right-0")}>
              {mega && (
                <div className="mb-3 flex items-end justify-between border-b border-line pb-3">
                  <div>
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-brand">{lang === "ar" ? "الشؤون الأكاديمية" : "Academic"}</p>
                    <p className="mt-0.5 text-[13px] text-ink-soft">{lang === "ar" ? "البرامج والأقسام وأعضاء هيئة التدريس والمعامل والوثائق" : "Programmes, departments, faculty, laboratories and documents"}</p>
                  </div>
                  <Link href="/academic" className="text-[12.5px] font-semibold text-brand hover:underline">{lang === "ar" ? "نظرة عامة" : "Overview"}</Link>
                </div>
              )}
              <ul className={cn(mega ? "grid grid-cols-2 gap-1" : "space-y-1")}>
                {item.children.map((c) => {
                  const m = NAV_META[c.href];
                  const Icon = m?.icon ?? BookOpen;
                  return (
                    <li key={c.id}>
                      <Link href={c.href} onClick={() => setOpen(null)} className="group flex items-start gap-3 rounded-md p-2.5 hover:bg-brand-soft">
                        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand group-hover:bg-brand group-hover:text-white" aria-hidden>
                          <Icon className="size-[18px]" />
                        </span>
                        <span>
                          <span className="block text-[14px] font-semibold text-brand-ink">{t(c.label)}</span>
                          {m && <span className="block text-[12.5px] leading-snug text-ink-soft">{t(m.desc)}</span>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        );
      })}

    </div>
  );
}

/** Mobile navigation drawer: same items, accordions for sub-menus. */
export function MobileMainNav({ items, lang, viewer }: { items: NavNode[]; lang: Lang; viewer: ClientViewerLite | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const t = (v: LText) => loc(v, lang);
  const groups = viewer ? workspaceGroups(viewer) : [];
  useEffect(() => setOpen(false), [pathname]);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" className="inline-flex size-10 items-center justify-center rounded-md border border-line text-brand-ink xl:hidden" aria-label={lang === "ar" ? "فتح القائمة" : "Open menu"}>
          <Menu className="size-5" aria-hidden />
        </button>
      </SheetTrigger>
      <SheetContent side={lang === "ar" ? "right" : "left"} className="w-[88vw] max-w-sm overflow-y-auto p-0">
        <SheetHeader className="border-b border-line px-5 py-4">
          <SheetTitle className="text-start text-[15px] text-brand-ink">{lang === "ar" ? "القائمة" : "Menu"}</SheetTitle>
        </SheetHeader>
        <nav className="px-3 py-3" aria-label={lang === "ar" ? "التنقل الرئيسي" : "Main navigation"}>
          <ul className="space-y-0.5">
            {items.map((item) => (
              <li key={item.id}>
                {item.children.length ? (
                  <>
                    <div className="flex items-center">
                      <Link href={item.href} className={cn("flex-1 rounded-md px-3 py-2.5 text-[15px] font-semibold", active(pathname, item) ? "bg-brand-soft text-brand-ink" : "text-ink")}>{t(item.label)}</Link>
                      <button type="button" className="rounded-md p-2.5 text-ink-soft" aria-expanded={expanded === item.id} aria-label={`${t(item.label)} — ${lang === "ar" ? "القائمة" : "menu"}`} onClick={() => setExpanded(expanded === item.id ? null : item.id)}>
                        <ChevronDown className={cn("size-4 transition-transform", expanded === item.id && "rotate-180")} aria-hidden />
                      </button>
                    </div>
                    {expanded === item.id && (
                      <ul className="mb-1 ms-3 border-s-2 border-brand-muted ps-2">
                        {item.children.map((c) => <li key={c.id}><Link href={c.href} onClick={() => setOpen(false)} className="block rounded-md px-3 py-2 text-[14px] text-ink hover:bg-brand-soft">{t(c.label)}</Link></li>)}
                      </ul>
                    )}
                  </>
                ) : (
                  <Link href={item.href} className={cn("block rounded-md px-3 py-2.5 text-[15px] font-semibold", active(pathname, item) ? "bg-brand-soft text-brand-ink" : "text-ink")}>{t(item.label)}</Link>
                )}
              </li>
            ))}
          </ul>
          {groups.length > 0 && (
            <div className="mt-4 border-t border-line pt-4">
              <p className="px-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-brand">{lang === "ar" ? "مساحة العمل" : "My workspace"}</p>
              <ul className="mt-1">
                {groups.flatMap((g) => g.items).map((it) => <li key={it.href}><Link href={it.href} className="block rounded-md px-3 py-2 text-[14px] text-ink hover:bg-brand-soft">{t(it.label)}</Link></li>)}
              </ul>
            </div>
          )}
          <div className="mt-4 flex items-center justify-between border-t border-line px-3 pt-4">
            <LangSwitch lang={lang} />
            <button type="button" onClick={() => setOpen(false)} className="inline-flex items-center gap-1 text-[13px] text-ink-soft"><X className="size-4" aria-hidden />{lang === "ar" ? "إغلاق" : "Close"}</button>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}

/** "My workspace" menu (signed-in users): the tools of the active role, same rule as the server guard. */
export function WorkspaceMenu({ lang, viewer }: { lang: Lang; viewer: ClientViewerLite }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const t = (v: LText) => loc(v, lang);
  const groups = workspaceGroups(viewer);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, []);
  if (!groups.length) return null;
  return (
    <div ref={ref} className="relative hidden md:block">
      <button type="button" aria-expanded={open} aria-controls="menu-ws" onClick={() => setOpen(!open)} data-testid="workspace-menu"
        className={cn("inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-[13.5px] font-semibold", pathname.startsWith("/portal") ? "border-brand bg-brand text-white" : "border-brand/30 text-brand-ink hover:bg-brand-soft")}>
        <LayoutGrid className="size-4" aria-hidden /> {lang === "ar" ? "مساحة العمل" : "My workspace"}
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      <div id="menu-ws" hidden={!open} className="absolute top-full z-50 mt-2 max-h-[72vh] w-[min(760px,92vw)] overflow-y-auto rounded-xl border border-line bg-white p-5 shadow-xl ltr:right-0 rtl:left-0">
        <p className="mb-3 text-[12.5px] text-ink-soft">
          {lang === "ar" ? `الأدوات المتاحة لدورك الحالي: ${loc(viewer.roleLabel, "ar")}` : `Tools available to your current role: ${loc(viewer.roleLabel, "en")}`}
        </p>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <div key={g.id}>
              <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-brand"><g.icon className="size-3.5" aria-hidden />{t(g.label)}</p>
              <ul className="mt-1.5 space-y-0.5">
                {g.items.map((it) => (
                  <li key={it.href}><Link href={it.href} className="block rounded px-2 py-1.5 text-[13.5px] text-ink hover:bg-brand-soft hover:text-brand-ink">{t(it.label)}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
