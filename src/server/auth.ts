import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import {
  DEFAULT_PERMISSION_INDEX, buildIndex, checkPermission,
  type Action, type ExpandedGrant, type PermissionIndex, type RoleKey, type Scope,
} from "@/lib/permissions/matrix";
import {
  DEMO_SESSION_COOKIE, WORKSPACE_COOKIE, indexForRole, resolveWorkspace, workspaceKey, type Workspace,
} from "@/lib/portal-access";
import { findPersona, personaWorkspaces } from "@/lib/demo-personas";

/* ============================================================================
 * Identity on the server (JSON / demo personas only).
 * ==========================================================================*/

export type AccountState =
  | { status: "signed_out" }
  | { status: "inactive"; email: string }
  | { status: "no_role"; email: string }
  | { status: "ok"; account: Account };

export type Account = {
  source: "demo";
  id: string;
  email: string;
  nameEn: string;
  nameAr: string;
  titleEn: string | null;
  titleAr: string | null;
  departmentId: string | null;
  workspaces: Workspace[];
  index: PermissionIndex;
};

export type SessionUser = {
  id: string;
  email: string;
  nameEn: string;
  nameAr: string;
  titleEn: string | null;
  titleAr: string | null;
  role: RoleKey | null;
  departmentId: string | null;
  permissions: PermissionIndex;
  workspace: Workspace;
  workspaces: Workspace[];
  allPermissions: PermissionIndex;
  source: "demo";
};

type RolePermRow = { role_key: RoleKey; department_id: string | null; is_primary: boolean; module_key: string | null; action: Action | null; scope: Scope | null };
type AccountRow = { id: string; email: string; full_name_en: string | null; full_name_ar: string | null; title_en: string | null; title_ar: string | null; department_id: string | null; is_active: boolean; active_role_count: number };

/** Build an Account from RPC-shaped rows (unit tests). */
export function accountFromRows(source: "demo", acc: AccountRow, rows: RolePermRow[]): AccountState {
  if (!acc.is_active) return { status: "inactive", email: acc.email };
  const seen = new Map<string, Workspace>();
  const grants: ExpandedGrant[] = [];
  for (const r of rows) {
    const key = workspaceKey(r.role_key, r.department_id);
    if (!seen.has(key)) seen.set(key, { key, role: r.role_key, departmentId: r.department_id, isPrimary: r.is_primary });
    if (r.module_key && r.action && r.scope) grants.push({ role: r.role_key, module: r.module_key, action: r.action, scope: r.scope });
  }
  const workspaces = [...seen.values()].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.key.localeCompare(b.key));
  if (workspaces.length === 0) return { status: "no_role", email: acc.email };
  return {
    status: "ok",
    account: {
      source,
      id: acc.id,
      email: acc.email,
      nameEn: acc.full_name_en || acc.email,
      nameAr: acc.full_name_ar || acc.full_name_en || acc.email,
      titleEn: acc.title_en,
      titleAr: acc.title_ar,
      departmentId: acc.department_id,
      workspaces,
      index: buildIndex(grants),
    },
  };
}

export function demoAccount(personaId: string | null | undefined): Account | null {
  const p = findPersona(personaId);
  if (!p) return null;
  const roles = [...new Set(p.assignments.map((a) => a.role))];
  return {
    source: "demo", id: p.id, email: p.email, nameEn: p.name.en, nameAr: p.name.ar,
    titleEn: p.title.en, titleAr: p.title.ar, departmentId: p.departmentId,
    workspaces: personaWorkspaces(p),
    index: Object.fromEntries(roles.map((r) => [r, DEFAULT_PERMISSION_INDEX[r] ?? {}])),
  };
}

export const getAccount = cache(async (): Promise<AccountState> => {
  const jar = await cookies();
  const account = demoAccount(jar.get(DEMO_SESSION_COOKIE)?.value);
  return account ? { status: "ok", account } : { status: "signed_out" };
});

export function toSessionUser(account: Account, workspace: Workspace): SessionUser {
  return {
    id: account.id,
    email: account.email,
    nameEn: account.nameEn,
    nameAr: account.nameAr,
    titleEn: account.titleEn,
    titleAr: account.titleAr,
    role: workspace.role,
    departmentId: workspace.departmentId ?? account.departmentId,
    permissions: indexForRole(account.index, workspace.role),
    workspace,
    workspaces: account.workspaces,
    allPermissions: account.index,
    source: "demo",
  };
}

export const getPortalIdentity = cache(async (): Promise<{ state: AccountState; user: SessionUser | null; explicitWorkspace: boolean }> => {
  const state = await getAccount();
  if (state.status !== "ok") return { state, user: null, explicitWorkspace: false };
  const jar = await cookies();
  const requested = jar.get(WORKSPACE_COOKIE)?.value;
  const ws = resolveWorkspace(state.account.workspaces, requested);
  if (!ws) return { state, user: null, explicitWorkspace: false };
  return { state, user: toSessionUser(state.account, ws), explicitWorkspace: ws.key === requested };
});

/** Legacy name: live sessions never existed in JSON-only mode. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => null);

/** Persona validated on the server — used by all data actions. */
export const getActingUser = cache(async (): Promise<SessionUser | null> => (await getPortalIdentity()).user);

export class PermissionError extends Error {
  constructor(public readonly module: string, public readonly action: Action) {
    super(`permission_denied:${module}:${action}`);
  }
}

export function userCan(
  user: SessionUser | null,
  module: string,
  action: Action,
  record?: { departmentId?: string | null; ownerId?: string | null },
): boolean {
  if (!user?.role) return false;
  return checkPermission(user.permissions, user.role, module, action, record ? {
    userId: user.id,
    userDepartmentId: user.departmentId,
    recordDepartmentId: record.departmentId ?? null,
    recordOwnerId: record.ownerId ?? null,
  } : undefined);
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getActingUser();
  if (!user) throw new PermissionError("session", "view");
  return user;
}