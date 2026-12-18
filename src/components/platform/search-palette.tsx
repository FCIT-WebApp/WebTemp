"use client";

import React, { useEffect } from "react";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator,
} from "@/components/ui/command";
import {
  LayoutDashboard, Building2, Users, ShieldCheck, FileText, ClipboardList, BookOpen,
  Newspaper, GraduationCap, FlaskConical, HeartHandshake, MonitorCog, LineChart, Settings,
  Search, BookMarked, FileCheck2, Newspaper as JournalIcon,
} from "lucide-react";
import { useUI } from "@/lib/store";
import { useSession, canOpenPage } from "@/lib/rbac";
import { useLang } from "@/lib/i18n";
import { PORTAL_INDEX, EXTERNAL_SYSTEMS } from "@/lib/nav";
import { staffMembers, rankLabels } from "@/lib/data/staff";
import { departments } from "@/lib/data/core";
import { catalog } from "@/lib/data/regulations";
import { formTemplates } from "@/lib/data/forms";
import { standards } from "@/lib/data/quality";

const portalIcons: Record<string, React.ElementType> = {
  dashboard: LayoutDashboard, college: Building2, staff: Users, quality: ShieldCheck,
  forms: FileText, surveys: ClipboardList, regulations: BookOpen, journal: Newspaper,
  research: FlaskConical, students: HeartHandshake, labs: MonitorCog,
  reports: LineChart, admin: Settings,
};

export function SearchPalette() {
  const { t } = useLang();
  const open = useUI((s) => s.searchOpen);
  const setOpen = useUI((s) => s.setSearchOpen);
  const navigate = useUI((s) => s.navigate);
  // Re-render when the workspace changes; offer only pages the guard allows.
  useSession((s) => s.workspace?.key);
  const can = (portal: string, page = "") => canOpenPage(portal, page);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(!useUI.getState().searchOpen);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [setOpen]);

  const run = (fn: () => void) => {
    fn();
    setOpen(false);
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder={t({ en: "Search portals, people, courses, forms, standards…", ar: "ابحث في البوابات والأشخاص والمقررات والنماذج والمعايير…" })} />
      <CommandList className="scrollbar-slim">
        <CommandEmpty>{t({ en: "No results found.", ar: "لا توجد نتائج." })}</CommandEmpty>

        <CommandGroup heading={t({ en: "Portals & Pages", ar: "البوابات والصفحات" })}>
          {PORTAL_INDEX.filter((item) => can(item.id, item.firstPage)).map((item) => {
            const Icon = portalIcons[item.id] ?? Search;
            return (
              <CommandItem
                key={item.id}
                value={`${item.label.en} ${item.label.ar} ${item.id}`}
                onSelect={() => run(() => navigate(item.id, item.firstPage))}
              >
                <Icon className="size-4 text-primary" />
                <span className="truncate">{t(item.label)}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading={t({ en: "Official University Systems", ar: "أنظمة الجامعة الرسمية" })}>
          {EXTERNAL_SYSTEMS.map((x) => (
            <CommandItem
              key={x.id}
              value={`${x.label.en} ${x.label.ar} ${x.id}`}
              onSelect={() => {
                window.open(x.url, "_blank", "noreferrer");
                setOpen(false);
              }}
            >
              <GraduationCap className="size-4 text-gold" />
              <span className="truncate">{t(x.label)}</span>
              <span className="ms-auto text-[10px] font-bold text-muted-foreground">↗</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        {can("staff", "profile") && <CommandGroup heading={t({ en: "Academic Staff", ar: "أعضاء هيئة التدريس" })}>
          {staffMembers.slice(0, 8).map((m) => (
            <CommandItem
              key={m.id}
              value={`${m.name.en} ${m.name.ar} ${m.specialization.en} ${m.specialization.ar}`}
              onSelect={() => run(() => { window.location.href = `/academic/faculty/${(m as { slug?: string }).slug ?? ""}`; })}
            >
              <Users className="size-4 text-secondary" />
              <span className="truncate">{t(m.name)}</span>
              <span className="ms-auto text-[11px] text-muted-foreground truncate max-w-[180px]">
                {t(rankLabels[m.rank])}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>}

        <CommandSeparator />

        {can("regulations", "catalog") && <CommandGroup heading={t({ en: "Courses", ar: "المقررات" })}>
          {catalog.slice(0, 14).map((c) => (
            <CommandItem
              key={c.code}
              value={`${c.code} ${c.title.en} ${c.title.ar}`}
              onSelect={() => run(() => navigate("regulations", "catalog", { course: c.code }))}
            >
              <BookOpen className="size-4 text-success" />
              <span className="truncate">{c.code} — {t(c.title)}</span>
            </CommandItem>
          ))}
        </CommandGroup>}

        <CommandSeparator />

        {can("forms", "submit") && <CommandGroup heading={t({ en: "Forms", ar: "النماذج" })}>
          {formTemplates.map((f) => (
            <CommandItem
              key={f.id}
              value={`${f.code} ${f.title.en} ${f.title.ar}`}
              onSelect={() => run(() => navigate("forms", "submit", { form: f.id }))}
            >
              <FileCheck2 className="size-4 text-warning" />
              <span className="truncate">{f.code} — {t(f.title)}</span>
            </CommandItem>
          ))}
        </CommandGroup>}

        <CommandSeparator />

        {can("quality", "standards") && <CommandGroup heading={t({ en: "Accreditation Standards", ar: "معايير الاعتماد" })}>
          {standards.map((s) => (
            <CommandItem
              key={s.id}
              value={`${s.code} ${s.title.en} ${s.title.ar}`}
              onSelect={() => run(() => navigate("quality", "standards", { std: s.id }))}
            >
              <ShieldCheck className="size-4 text-primary" />
              <span className="truncate">{s.code} — {t(s.title)}</span>
            </CommandItem>
          ))}
        </CommandGroup>}

        <CommandSeparator />

        <CommandGroup heading={t({ en: "Journal & Departments", ar: "المجلة والأقسام" })}>
          <CommandItem value="journal issues" onSelect={() => run(() => navigate("journal", "issues"))}>
            <JournalIcon className="size-4 text-secondary" />
            {t({ en: "Browse all published issues", ar: "استعراض كل الأعداد المنشورة" })}
          </CommandItem>
          <CommandItem value="submit research journal" onSelect={() => run(() => navigate("journal", "submit"))}>
            <BookMarked className="size-4 text-secondary" />
            {t({ en: "Submit research to IUJCIT", ar: "تقديم بحث إلى المجلة" })}
          </CommandItem>
          {departments.map((d) => (
            <CommandItem
              key={d.id}
              value={`${d.name.en} ${d.name.ar} department`}
              onSelect={() => run(() => { window.location.href = `/academic/departments/${(d as { slug?: string }).slug ?? ""}`; })}
            >
              <Building2 className="size-4 text-muted-foreground" />
              {t(d.nameFull)}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
