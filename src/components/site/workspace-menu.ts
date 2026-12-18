import type { LucideIcon } from "lucide-react";
import { NAV_MENUS } from "@/lib/nav";
import { canOpen, portalPath } from "@/lib/portal-access";
import type { LText } from "@/lib/i18n-core";
import type { ClientViewer } from "@/lib/viewer-types";

export type ClientViewerLite = ClientViewer;

/** Personal overview pages are listed only for the roles they are written for. */
const PERSONAL: Record<string, string[]> = {
  faculty: ["staff", "teaching_assistant"],
  staff: ["admin_staff"],
  "quality-workspace": ["quality_member"],
  student: ["student"],
};

export type WorkspaceGroup = { id: string; label: LText; icon: LucideIcon; items: { label: LText; href: string }[] };

/**
 * Tools of the active workspace, grouped. Same rule as the server route
 * guard (canOpen); a hidden entry is a convenience only — the server
 * refuses the URL anyway.
 */
export function workspaceGroups(v: Pick<ClientViewer, "role" | "permissions">): WorkspaceGroup[] {
  return NAV_MENUS.map((m) => ({
    id: m.id, label: m.label, icon: m.icon,
    items: (m.children ?? [])
      .filter((c) => {
        const page = c.target.page ?? "";
        if (c.target.portal === "dashboard" && PERSONAL[page] && !PERSONAL[page].includes(v.role)) return false;
        return canOpen(v.permissions, v.role, c.target.portal, page);
      })
      .map((c) => ({ label: c.label, href: portalPath(c.target.portal, c.target.page ?? "") })),
  })).filter((g) => g.items.length > 0);
}
