import "server-only";

import type { ContextAction } from "@/components/site/contextual";
import { specFor } from "@/server/data/collection-map";
import { viewerCan, type Viewer } from "@/server/viewer";
import type { LText } from "@/lib/i18n-core";
import type { Action } from "@/lib/permissions/matrix";
import { SELF_SERVICE_FIELDS } from "@/lib/workflow";

export type ActionRequest = {
  collection: string;
  mode: "edit" | "add" | "manage";
  label: LText;
  id?: string;
  /** Record context for scoped permissions (department / owner). */
  record?: { departmentId?: string | null; ownerId?: string | null };
  defaults?: Record<string, unknown>;
  department?: string | null;
  ids?: string[];
};

/**
 * Contextual actions the viewer is allowed to see on a page. The decision
 * uses the viewer's database permissions with the record's scope; the server
 * action and RLS re-check every operation, so this is presentation only.
 */
export function allowedActions(viewer: Viewer | null, requests: ActionRequest[]): ContextAction[] {
  if (!viewer) return [];
  return requests.filter((r) => {
    const mod = specFor(r.collection).module;
    const action: Action = r.mode === "add" ? "create" : "edit";
    if (viewerCan(viewer, mod, action, r.record)) return true;
    // Owners of a faculty profile may edit their self-service fields.
    if (r.mode === "edit" && SELF_SERVICE_FIELDS[r.collection] && r.record?.ownerId && r.record.ownerId === viewer.id) {
      return viewerCan(viewer, mod, "edit", r.record);
    }
    return false;
  }).map(({ record: _r, ...a }) => a);
}
