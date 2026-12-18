import type { PermissionIndex, RoleKey } from "@/lib/permissions/matrix";
import type { Workspace } from "@/lib/portal-access";
import type { LText } from "@/lib/i18n-core";

/** Serializable description of the signed-in viewer, passed to client components. */
export type ClientViewer = {
  source: "live" | "demo";
  id: string;
  email: string;
  name: LText;
  role: RoleKey;
  roleLabel: LText;
  departmentId: string | null;
  workspace: Workspace;
  workspaces: Workspace[];
  /** Permissions of the active workspace (role) only. */
  permissions: PermissionIndex;
};
