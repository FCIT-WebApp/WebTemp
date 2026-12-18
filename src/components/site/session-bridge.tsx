"use client";

import { useEffect, useLayoutEffect } from "react";
import type { ClientViewer } from "@/lib/viewer-types";
import { useSession, type DemoUser } from "@/lib/rbac";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Gives client tools (CMS editor) the identity the server resolved for this request. */
export function SessionBridge({ viewer }: { viewer: ClientViewer | null }) {
  const key = viewer ? `${viewer.id}|${viewer.workspace.key}` : "anon";
  useIso(() => {
    if (!viewer) { useSession.getState().setIdentity(null); return; }
    const user: DemoUser = { id: viewer.id, email: viewer.email, role: viewer.role, name: viewer.name, title: { en: "", ar: "" }, departmentId: viewer.departmentId };
    useSession.getState().setIdentity({ user, source: viewer.source, permissions: viewer.permissions, workspace: viewer.workspace, workspaces: viewer.workspaces });
  }, [key]);
  return null;
}

