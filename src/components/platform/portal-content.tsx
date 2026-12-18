"use client";

import React, { useEffect } from "react";
import { useUI, openStoredLink } from "@/lib/store";
import { useSession } from "@/lib/rbac";
import { BrandLoader } from "@/components/brand/brand-loader";

import { DashboardPortal } from "@/components/portals/dashboard-portal";
import { CollegePortal } from "@/components/portals/college-portal";
import { QualityPortal } from "@/components/portals/quality-portal";
import { FormsPortal } from "@/components/portals/forms-portal";
import { SurveysPortal } from "@/components/portals/surveys-portal";
import { RegulationsPortal } from "@/components/portals/regulations-portal";
import { JournalPortal } from "@/components/portals/journal-portal";
import { ResearchPortal } from "@/components/portals/research-portal";
import { StudentServicesPortal } from "@/components/portals/student-services-portal";
import { LabsPortal } from "@/components/portals/labs-portal";
import { ReportsPortal } from "@/components/portals/reports-portal";
import { AdminPortal } from "@/components/portals/admin-portal";

export type PortalProps = { page: string; params: Record<string, string> };

const PORTALS: Record<string, React.ComponentType<PortalProps>> = {
  dashboard: DashboardPortal,
  college: CollegePortal,
  quality: QualityPortal,
  forms: FormsPortal,
  surveys: SurveysPortal,
  regulations: RegulationsPortal,
  journal: JournalPortal,
  research: ResearchPortal,
  students: StudentServicesPortal,
  labs: LabsPortal,
  reports: ReportsPortal,
  admin: AdminPortal,
};

/**
 * The tool area of a workspace page. Rendered inside the unified website
 * shell (header, navigation and footer are the same as on public pages).
 */
export function PortalContent() {
  const route = useUI((s) => s.route);
  const identityReady = useSession((s) => s.workspace !== null);

  // Old bookmarks (#/quality/review) → the equivalent guarded path.
  useEffect(() => {
    if (window.location.hash.startsWith("#/")) openStoredLink(window.location.hash);
  }, []);

  if (!identityReady) return <BrandLoader />;
  const Portal = PORTALS[route.portal] ?? DashboardPortal;
  return <Portal key={route.portal} page={route.page} params={route.params} />;
}
