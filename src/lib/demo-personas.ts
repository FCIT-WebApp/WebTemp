/* ============================================================================
 * Demonstration personas (DEMO mode only — never used when Supabase is
 * configured). Fictional, role-named accounts without passwords, used by the
 * clearly labelled "role preview" on /login. The server validates the chosen
 * persona id against this list and applies the same route guard as live mode.
 * ==========================================================================*/

import { L, type LText } from "./i18n-core";
import { ROLES, type RoleKey } from "./permissions/matrix";
import { workspaceKey, type Workspace } from "./portal-access";

export type DemoPersona = {
  id: string;
  name: LText;
  email: string;
  title: LText;
  departmentId: string | null;
  /** Role assignments; the first one is the primary role. */
  assignments: { role: RoleKey; departmentId: string | null }[];
};

const roleDef = (role: RoleKey) => ROLES.find((x) => x.key === role)!;

const persona = (role: RoleKey, dept: string | null = null): DemoPersona => {
  const r = roleDef(role);
  return {
    id: `demo-${role}`,
    name: L(`${r.en} (demo)`, `${r.ar} (تجريبي)`),
    email: `${role.replace(/_/g, ".")}@demo.invalid`,
    title: L(`Demonstration account — ${r.en}`, `حساب تجريبي — ${r.ar}`),
    departmentId: dept,
    assignments: [{ role, departmentId: dept }],
  };
};

export const DEMO_PERSONAS: DemoPersona[] = [
  persona("dean"),
  persona("vice_dean"),
  persona("faculty_admin"),
  persona("quality_manager"),
  persona("quality_member", "ai"),
  persona("dept_head", "cs"),
  persona("program_coordinator", "cs"),
  persona("staff", "ai"),
  persona("teaching_assistant", "cs"),
  persona("admin_staff"),
  persona("editor"),
  persona("student", "cs"),
  persona("super_admin"),
  {
    id: "demo-multi",
    name: L("Faculty member & quality committee (demo)", "عضو هيئة تدريس وعضو لجنة جودة (تجريبي)"),
    email: "multi.role@demo.invalid",
    title: L("Demonstration account — two roles", "حساب تجريبي — دوران"),
    departmentId: "is",
    assignments: [{ role: "staff", departmentId: "is" }, { role: "quality_member", departmentId: "is" }],
  },
];

export function findPersona(id: string | null | undefined): DemoPersona | undefined {
  return id ? DEMO_PERSONAS.find((p) => p.id === id) : undefined;
}

export function personaWorkspaces(p: DemoPersona): Workspace[] {
  return p.assignments.map((a, i) => ({
    key: workspaceKey(a.role, a.departmentId),
    role: a.role,
    departmentId: a.departmentId,
    isPrimary: i === 0,
  }));
}
