/* ============================================================================
 * Units & Centres — shared definitions (public pages, CMS form, seed, tests)
 * ----------------------------------------------------------------------------
 * A unit belongs to ONE group; the groups structure the public directory so
 * a visitor finds a unit by what it does, not by its place in a long list.
 * ==========================================================================*/

import { L, type LText } from "./i18n-core";

export const UNITS_PATH = "/units-and-centres";

export type UnitGroup = { id: string; label: LText; summary: LText };

export const UNIT_GROUPS: UnitGroup[] = [
  { id: "quality", label: L("Quality & planning", "الجودة والتخطيط"),
    summary: L("Plan, measure and improve the faculty's work.", "تخطيط أعمال الكلية وقياسها وتحسينها.") },
  { id: "students", label: L("Students & graduates", "الطلاب والخريجون"),
    summary: L("Guidance from the first level until after graduation.", "الدعم والتوجيه من المستوى الأول وحتى ما بعد التخرج.") },
  { id: "community", label: L("Innovation & community", "الابتكار وخدمة المجتمع"),
    summary: L("Projects, start-up ideas, training and advice for organisations.", "المشروعات والأفكار الريادية والتدريب وتقديم المشورة للمؤسسات.") },
  { id: "operations", label: L("Technology & safety", "التقنية والسلامة"),
    summary: L("Digital services and a safe place to study and work.", "الخدمات الرقمية وبيئة آمنة للدراسة والعمل.") },
];

export const UNIT_KINDS: Record<string, LText> = {
  unit: L("Unit", "وحدة"),
  centre: L("Centre", "مركز"),
  office: L("Office", "مكتب"),
};

/** Public address of a unit; the directory when the record has no slug yet. */
export const unitPath = (slug: unknown): string => (slug ? `${UNITS_PATH}/${String(slug)}` : UNITS_PATH);

type Grouped = { group?: unknown };

/** Units by group in display order; units without a known group come last (never hidden). */
export function groupUnits<T extends Grouped>(units: T[]): { group: UnitGroup; units: T[] }[] {
  const known = new Set(UNIT_GROUPS.map((g) => g.id));
  const other: UnitGroup = { id: "other", label: L("Other units", "وحدات أخرى"), summary: L("", "") };
  return [
    ...UNIT_GROUPS.map((group) => ({ group, units: units.filter((u) => u.group === group.id) })),
    { group: other, units: units.filter((u) => !known.has(String(u.group ?? ""))) },
  ].filter((g) => g.units.length > 0);
}
