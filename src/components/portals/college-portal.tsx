"use client";

import type { PortalProps } from "@/components/platform/portal-content";
import { CmsHub } from "@/components/portals/cms-hub";
import { CompletenessDashboard } from "@/components/portals/completeness";
import { CrudManager } from "@/components/platform/crud-manager";
import { contactMessagesEntity } from "@/components/platform/site-entities";

/**
 * Website management tools (V3.2). The public website itself is the real
 * site — there is no copy of it here; editors also manage content in place
 * from the public pages (contextual side panel).
 */
export function CollegePortal({ page, params }: PortalProps) {
  if (page === "completeness") return <CompletenessDashboard />;
  if (page === "messages") return <CrudManager entity={contactMessagesEntity} />;
  return <CmsHub initial={params.section} focusId={params.id} />;
}
