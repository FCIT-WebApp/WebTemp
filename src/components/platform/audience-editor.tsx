"use client";

import React from "react";
import { Users } from "lucide-react";
import { useLang, type LText } from "@/lib/i18n";
import { useCollection } from "@/lib/collections";
import { ROLES } from "@/lib/permissions/matrix";
import type { Audience } from "@/lib/eligibility";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Roles that can be the audience of a form or survey (internal accounts). */
const AUDIENCE_ROLES = ROLES.filter((r) => !["super_admin", "editor"].includes(r.key));

const lt = (en: string, ar: string): LText => ({ en, ar });

function CheckList<T extends string | number>({
  legend, items, value, onChange, testId,
}: {
  legend: LText; items: { value: T; label: LText | string }[]; value: T[]; onChange: (v: T[]) => void; testId: string;
}) {
  const { t } = useLang();
  return (
    <fieldset className="space-y-1.5" data-audience={testId}>
      <legend className="text-[12px] font-bold">{t(legend)}</legend>
      <div className="flex flex-wrap gap-1.5">
        {items.map((it) => {
          const on = value.includes(it.value);
          return (
            <label
              key={String(it.value)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold transition-colors",
                on ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-muted-foreground hover:border-primary/40",
              )}
            >
              <input
                type="checkbox"
                className="size-3.5 accent-[var(--primary)]"
                checked={on}
                onChange={() => onChange(on ? value.filter((x) => x !== it.value) : [...value, it.value])}
              />
              {typeof it.label === "string" ? it.label : t(it.label)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Audience & eligibility editor shared by form templates and surveys.
 * An empty list means "no restriction" for that dimension. The server and
 * the database apply exactly these rules (src/lib/eligibility.ts,
 * public.audience_matches()).
 */
export function AudienceEditor({
  value, onChange, window, onWindowChange, windowLabels, showStudents = true,
}: {
  value: Audience;
  onChange: (a: Audience) => void;
  window?: { from: string; until: string };
  onWindowChange?: (w: { from: string; until: string }) => void;
  windowLabels?: { from: LText; until: LText };
  showStudents?: boolean;
}) {
  const { t } = useLang();
  const { items: departments } = useCollection<{ id: string; name: LText }>("departments");
  const { items: programs } = useCollection<{ id: string; name: LText }>("programs");
  const set = (patch: Partial<Audience>) => onChange({ ...value, ...patch });
  const studentsIncluded = !value.roles?.length || value.roles.includes("student");

  return (
    <div className="space-y-4 rounded-xl border border-border bg-background p-4" data-testid="audience-editor">
      <p className="flex items-center gap-2 text-[12.5px] font-extrabold text-primary">
        <Users className="size-4" /> {t(lt("Audience & eligibility", "الجمهور والأهلية"))}
      </p>
      <CheckList
        testId="roles"
        legend={lt("Roles (none selected = every role)", "الأدوار (عدم الاختيار = جميع الأدوار)")}
        items={AUDIENCE_ROLES.map((r) => ({ value: r.key as string, label: lt(r.en, r.ar) }))}
        value={value.roles ?? []}
        onChange={(roles) => set({ roles })}
      />
      <CheckList
        testId="departments"
        legend={lt("Departments (none = all departments)", "الأقسام (عدم الاختيار = جميع الأقسام)")}
        items={departments.map((d) => ({ value: String(d.id).replace(/^dept-/, ""), label: d.name }))}
        value={(value.departments ?? []).map((d) => d.replace(/^dept-/, ""))}
        onChange={(departments) => set({ departments })}
      />
      {showStudents && studentsIncluded && (
        <>
          <CheckList
            testId="levels"
            legend={lt("Student levels (none = all levels)", "المستويات الدراسية (عدم الاختيار = جميع المستويات)")}
            items={[1, 2, 3, 4].map((n) => ({ value: n, label: lt(`Level ${n}`, `المستوى ${n}`) }))}
            value={value.levels ?? []}
            onChange={(levels) => set({ levels: [...levels].sort() })}
          />
          {programs.length > 0 && (
            <CheckList
              testId="programmes"
              legend={lt("Programmes (none = all programmes)", "البرامج (عدم الاختيار = جميع البرامج)")}
              items={programs.map((p) => ({ value: String(p.id), label: p.name }))}
              value={value.programmes ?? []}
              onChange={(programmes) => set({ programmes })}
            />
          )}
        </>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        {window && onWindowChange && (
          <>
            <div className="space-y-1">
              <Label className="text-[12px]">{t(windowLabels?.from ?? lt("Available from", "متاح من"))}</Label>
              <Input type="date" dir="ltr" value={window.from} onChange={(e) => onWindowChange({ ...window, from: e.target.value })} data-audience="from" />
            </div>
            <div className="space-y-1">
              <Label className="text-[12px]">{t(windowLabels?.until ?? lt("Available until", "متاح حتى"))}</Label>
              <Input type="date" dir="ltr" value={window.until} onChange={(e) => onWindowChange({ ...window, until: e.target.value })} data-audience="until" />
            </div>
          </>
        )}
        <div className="space-y-1">
          <Label className="text-[12px]">{t(lt("Academic year (optional)", "العام الجامعي (اختياري)"))}</Label>
          <Input
            dir="ltr" placeholder="2026/2027" value={value.academicYear ?? ""}
            onChange={(e) => set({ academicYear: e.target.value.trim() || null })} data-audience="year"
          />
        </div>
      </div>
    </div>
  );
}

/** Short, readable description of an audience (for lists). */
export function useAudienceText() {
  const { t } = useLang();
  const { items: departments } = useCollection<{ id: string; name: LText }>("departments");
  return (a: Audience | null | undefined): string => {
    const x = a ?? {};
    const parts: string[] = [];
    parts.push(x.roles?.length
      ? x.roles.map((k) => { const r = ROLES.find((y) => y.key === k); return r ? t(lt(r.en, r.ar)) : k; }).join(t(lt(", ", "، ")))
      : t(lt("All roles", "جميع الأدوار")));
    if (x.departments?.length) {
      parts.push(x.departments.map((d) => {
        const dep = departments.find((y) => String(y.id).replace(/^dept-/, "") === d.replace(/^dept-/, ""));
        return dep ? t(dep.name) : d;
      }).join(t(lt(", ", "، "))));
    }
    if (x.levels?.length) parts.push(t(lt(`Levels ${x.levels.join(", ")}`, `المستويات ${x.levels.join("، ")}`)));
    if (x.academicYear) parts.push(x.academicYear);
    return parts.join(" · ");
  };
}
