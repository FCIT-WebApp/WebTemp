import { DEPARTMENTS } from "@/content/institution";
import { ROLES } from "@/lib/permissions/matrix";
import type { Lang } from "@/lib/i18n-core";
import type { Workspace } from "@/lib/portal-access";

/** Verified department name (accepts "dept-cs" or the short demo id "cs"). */
export function departmentName(id: string | null | undefined, lang: Lang): string | null {
  if (!id) return null;
  const d = DEPARTMENTS.find((x) => x.id === id || x.id === `dept-${id}`);
  if (!d) return id;
  return lang === "ar" ? d.name_ar : d.name_en;
}

export function roleLabel(role: string, lang: Lang): string {
  const r = ROLES.find((x) => x.key === role);
  return r ? (lang === "ar" ? r.ar : r.en) : role;
}

export function workspaceLabel(ws: Pick<Workspace, "role" | "departmentId">, lang: Lang): { role: string; department: string | null } {
  return { role: roleLabel(ws.role, lang), department: departmentName(ws.departmentId, lang) };
}
