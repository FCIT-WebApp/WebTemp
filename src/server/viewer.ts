import "server-only";

import { cache } from "react";
import { getPortalIdentity, type SessionUser } from "@/server/auth";
import { checkPermission, ROLES, type Action, type PermissionIndex, type RoleKey } from "@/lib/permissions/matrix";
import type { Workspace } from "@/lib/portal-access";
import type { LText } from "@/lib/i18n-core";

/* ============================================================================
 * The VIEWER of a page (V3.2 unified website)
 * ----------------------------------------------------------------------------
 * Resolved on the server for every request from the trusted identity
 * (Supabase session + user_roles in live mode; validated demo persona in
 * demo mode). Pages use it to add authorised sections and contextual
 * actions to the SAME page; it never replaces server-side checks in actions
 * and RLS.
 * ==========================================================================*/

export type Viewer = {
  source: "live" | "demo";
  id: string;
  email: string;
  name: LText;
  title: LText | null;
  role: RoleKey;
  roleLabel: LText;
  departmentId: string | null;
  workspace: Workspace;
  workspaces: Workspace[];
  /** Permissions of the active workspace (role). */
  permissions: PermissionIndex;
};

export function toViewer(user: SessionUser): Viewer {
  const role = user.role!;
  const def = ROLES.find((r) => r.key === role);
  return {
    source: user.source, id: user.id, email: user.email,
    name: { en: user.nameEn, ar: user.nameAr }, title: user.titleEn ? { en: user.titleEn, ar: user.titleAr ?? user.titleEn } : null,
    role, roleLabel: { en: def?.en ?? role, ar: def?.ar ?? role },
    departmentId: user.departmentId, workspace: user.workspace, workspaces: user.workspaces, permissions: user.permissions,
  };
}

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const { user } = await getPortalIdentity();
  return user?.role ? toViewer(user) : null;
});

const norm = (v: string | null | undefined) => (v ? v.replace(/^dept-/, "") : null);

/**
 * Permission check for rendering decisions. With a record context it applies
 * the scope (all / department / own) exactly like the server does.
 */
export function viewerCan(
  v: Viewer | null, module: string, action: Action,
  record?: { departmentId?: string | null; ownerId?: string | null },
): boolean {
  if (!v) return false;
  return checkPermission(v.permissions, v.role, module, action, record ? {
    userId: v.id,
    userDepartmentId: norm(v.departmentId),
    recordDepartmentId: norm(record.departmentId ?? null),
    recordOwnerId: record.ownerId ?? null,
  } : undefined);
}

export type { ClientViewer } from "@/lib/viewer-types";
import type { ClientViewer } from "@/lib/viewer-types";

export function clientViewer(v: Viewer | null): ClientViewer | null {
  if (!v) return null;
  const { source, id, email, name, role, roleLabel, departmentId, workspace, workspaces, permissions } = v;
  return { source, id, email, name, role, roleLabel, departmentId, workspace, workspaces, permissions };
}
