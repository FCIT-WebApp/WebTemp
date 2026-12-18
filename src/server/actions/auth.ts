"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  DEMO_SESSION_COOKIE, WORKSPACE_COOKIE,
  safeNextPath, canOpen, routeFromPath, destinationFor,
  type Workspace,
} from "@/lib/portal-access";
import { findPersona } from "@/lib/demo-personas";
import { demoAccount, getAccount } from "@/server/auth";

export type AuthActionState = {
  ok: boolean;
  code?: "invalid_input" | "invalid_credentials" | "inactive" | "not_configured" | "weak_password" | "mismatch"
    | "no_session" | "reset_sent" | "password_updated" | "rate_limited" | "unknown" | "session_expired" | "signed_out";
  field?: "email" | "password" | "confirm";
};

const secure = process.env.NODE_ENV === "production";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

async function setWorkspaceCookie(ws: Workspace | null, remember: boolean) {
  const jar = await cookies();
  if (!ws) { jar.delete(WORKSPACE_COOKIE); return; }
  jar.set(WORKSPACE_COOKIE, ws.key, {
    httpOnly: true, sameSite: "lax", secure, path: "/", ...(remember ? { maxAge: THIRTY_DAYS } : {}),
  });
}

/** Password sign-in is not available in JSON-only mode. */
export async function signInAction(_prev: AuthActionState, _form?: FormData): Promise<AuthActionState> {
  return { ok: false, code: "not_configured" };
}

export async function selectWorkspaceAction(form: FormData): Promise<void> {
  const state = await getAccount();
  if (state.status !== "ok") redirect(state.status === "signed_out" ? "/login" : `/access-denied?reason=${state.status}`);
  const key = String(form.get("workspace") ?? "");
  const ws = state.account.workspaces.find((w) => w.key === key);
  if (!ws) redirect("/account?error=invalid_workspace");

  await setWorkspaceCookie(ws, false);

  const next = safeNextPath(form.get("next")) ?? "/";
  if (next.startsWith("/portal/")) {
    const r = routeFromPath(next);
    if (!r.portal || !canOpen(state.account.index, ws.role, r.portal, r.page)) redirect("/portal/dashboard");
  }
  redirect(next);
}

export async function startDemoSessionAction(form: FormData): Promise<void> {
  const persona = findPersona(String(form.get("persona") ?? ""));
  if (!persona) redirect("/login?error=persona");
  const jar = await cookies();
  jar.set(DEMO_SESSION_COOKIE, persona.id, { httpOnly: true, sameSite: "lax", secure, path: "/" });
  jar.delete(WORKSPACE_COOKIE);
  const account = demoAccount(persona.id)!;
  const dest = destinationFor(account.index, account.workspaces, form.get("next"));
  await setWorkspaceCookie(dest.workspace, false);
  redirect(dest.path);
}

export async function signOutAction(form?: FormData): Promise<void> {
  const jar = await cookies();
  jar.delete(WORKSPACE_COOKIE);
  jar.delete(DEMO_SESSION_COOKIE);
  const next = safeNextPath(form?.get("next"));
  redirect(next && !/^\/(portal|account)(\/|$|\?)/.test(next) ? next : "/?signed_out=1");
}

export async function requestPasswordResetAction(_prev: AuthActionState, _form?: FormData): Promise<AuthActionState> {
  return { ok: false, code: "not_configured" };
}

export async function updatePasswordAction(_prev: AuthActionState, _form?: FormData): Promise<AuthActionState> {
  return { ok: false, code: "not_configured" };
}