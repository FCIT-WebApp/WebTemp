"use client";

import { useEffect, useLayoutEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PortalContent } from "./portal-content";
import { useSession, usePermissions, type DemoUser, type RoleKey } from "@/lib/rbac";
import { useUI, registerRouter, type Route } from "@/lib/store";
import type { PermissionIndex } from "@/lib/permissions/matrix";
import type { Workspace } from "@/lib/portal-access";

export type PortalIdentity = {
  source: "live" | "demo";
  id: string;
  email: string;
  nameEn: string;
  nameAr: string;
  titleEn: string | null;
  titleAr: string | null;
  role: RoleKey;
  departmentId: string | null;
  /** Permissions of the ACTIVE workspace (resolved by the server). */
  permissions: PermissionIndex;
  workspace: Workspace;
  workspaces: Workspace[];
  /** Full role matrix, when the user may view it (security.view, live only). */
  matrix: PermissionIndex | null;
};

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Client entry of the internal portal. The server has already authorised
 * this exact route for this identity; the client only renders it.
 * Stores are filled in a layout effect (client only), so nothing about one
 * request can leak into another on the server.
 */
export function PortalApp({ identity, route }: { identity: PortalIdentity; route: Route }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  useIsoLayoutEffect(() => {
    registerRouter((path) => startTransition(() => router.push(path)));
    return () => registerRouter(null);
  }, [router]);

  const identityKey = `${identity.id}|${identity.workspace.key}`;
  useIsoLayoutEffect(() => {
    const user: DemoUser = {
      id: identity.id,
      email: identity.email,
      role: identity.role,
      name: { en: identity.nameEn, ar: identity.nameAr },
      title: { en: identity.titleEn ?? "", ar: identity.titleAr ?? identity.titleEn ?? "" },
      departmentId: identity.departmentId,
    };
    useSession.getState().setIdentity({
      user, source: identity.source, permissions: identity.permissions,
      workspace: identity.workspace, workspaces: identity.workspaces,
    });
    if (identity.matrix) usePermissions.getState().setIndex(identity.matrix);
  }, [identityKey]);

  const routeKey = JSON.stringify(route);
  useIsoLayoutEffect(() => {
    useUI.setState({ route, mobileNavOpen: false });
  }, [routeKey]);

  return (
    <>
      {pending && <div className="brand-progress fixed inset-x-0 top-0 z-[100] h-[3px]" role="progressbar" aria-label="Loading" />}
      <PortalContent />
    </>
  );
}
