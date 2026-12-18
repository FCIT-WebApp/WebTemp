import type { Metadata } from "next";
import { forbidden, notFound, redirect } from "next/navigation";
import { getPortalIdentity, userCan } from "@/server/auth";
import { DEFAULT_PERMISSION_INDEX } from "@/lib/permissions/matrix";
import {
  authorizeRoute, firstPageOf, landingFor, parsePortalSegments, portalPath,
} from "@/lib/portal-access";
import { PortalApp, type PortalIdentity } from "@/components/platform/portal-app";
import { WorkspaceFrame } from "@/components/platform/workspace-frame";

export const metadata: Metadata = { title: "Portal", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function PortalPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const parsed = parsePortalSegments(slug);
  if (!parsed) notFound();

  const query: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string") query[k] = v;
  const here = portalPath(parsed.portal, parsed.page, query);

  const { state, user } = await getPortalIdentity();
  if (state.status === "signed_out") redirect(`/login?next=${encodeURIComponent(here)}`);
  if (state.status !== "ok" || !user?.role) redirect(`/access-denied?reason=${state.status === "ok" ? "no_role" : state.status}`);

  const index = user.permissions;
  const role = user.role;

  if (!parsed.portal) {
    const l = landingFor(index, role);
    redirect(portalPath(l.portal, l.page));
  }
  const MOVED: Record<string, string> = { staff: "/academic/faculty", "college/home": "/", "college/overview": "/faculty-identity", "college/dean": "/dean-message",
    "college/organization": "/leadership", "college/departments": "/academic/departments", "college/programs": "/academic/programmes", "college/facilities": "/academic/laboratories",
    "college/student-life": "/student-activities", "college/news": "/news", "college/partnerships": "/partnerships", "college/contact": "/contact", "regulations/overview": "/academic/regulations" };
  const moved = MOVED[`${parsed.portal}/${parsed.page}`] ?? (parsed.portal === "staff" ? MOVED.staff : undefined);
  if (moved) redirect(moved);

  if (!parsed.page) {
    if (parsed.portal === "dashboard") {
      const l = landingFor(index, role);
      if (l.portal === "dashboard") redirect(portalPath("dashboard", l.page));
    }
    const decision = authorizeRoute(index, role, parsed.portal, "");
    if (decision === "not_found") notFound();
    const first = decision === "allow" ? firstPageOf(index, role, parsed.portal) : null;
    if (!first) forbidden();
    redirect(portalPath(parsed.portal, first, query));
  }

  const decision = authorizeRoute(index, role, parsed.portal, parsed.page);
  if (decision === "not_found") notFound();
  if (decision === "forbidden") forbidden();

  const matrix: PortalIdentity["matrix"] = userCan(user, "security", "view") ? DEFAULT_PERMISSION_INDEX : null;

  const identity: PortalIdentity = {
    source: user.source,
    id: user.id, email: user.email, nameEn: user.nameEn, nameAr: user.nameAr, titleEn: user.titleEn, titleAr: user.titleAr,
    role, departmentId: user.departmentId, permissions: index,
    workspace: user.workspace, workspaces: user.workspaces, matrix,
  };
  return (
    <WorkspaceFrame portal={parsed.portal} page={parsed.page} role={role} permissions={index}>
      <PortalApp identity={identity} route={{ portal: parsed.portal, page: parsed.page, params: query }} />
    </WorkspaceFrame>
  );
}