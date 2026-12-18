"use server";

import { z } from "zod";
import { getActingUser, userCan } from "@/server/auth";
import { ROLES, type RoleKey } from "@/lib/permissions/matrix";

export type DirectoryRole = { id: string; role: string; department_id: string | null; is_primary: boolean; expires_at: string | null };
export type DirectoryUser = {
  id: string; email: string; full_name_en: string | null; full_name_ar: string | null; department_id: string | null;
  is_active: boolean; roles: DirectoryRole[]; last_sign_in_at: string | null; created_at: string;
};
export type UserActionResult = { ok: true; id?: string; warning?: string } | { ok: false; error: string; code?: "forbidden" | "validation" | "config" | "db" };

const ROLE_KEYS = ROLES.map((r) => r.key) as [string, ...string[]];
const idSchema = z.string().uuid();
const deptSchema = z.string().regex(/^[a-z0-9-]{1,40}$/).nullable();

async function actor() {
  return getActingUser();
}

function toDirectoryUser(u: Record<string, unknown>): DirectoryUser {
  const name = (u.name ?? {}) as { en?: string; ar?: string };
  const roles = (u.roles as DirectoryRole[] | undefined) ?? (u.role
    ? [{ id: `${u.id}-r0`, role: String(u.role), department_id: (u.departmentId as string) ?? null, is_primary: true, expires_at: null }]
  : []);
  return {
    id: String(u.id),
    email: String(u.email ?? ""),
    full_name_en: name.en ?? String(u.email ?? ""),
    full_name_ar: name.ar ?? "",
    department_id: (u.departmentId as string) ?? null,
    is_active: u.status !== "inactive",
    roles,
    last_sign_in_at: u.lastLogin ? `${u.lastLogin}T09:00:00.000Z` : null,
    created_at: String(u.createdAt ?? "2026-01-01T00:00:00.000Z"),
  };
}

export async function listUserDirectory(): Promise<{ ok: true; users: DirectoryUser[] } | { ok: false; error: string }> {
  const user = await actor();
  if (!user) return { ok: false, error: "not signed in" };
  if (!userCan(user, "users", "view") && !userCan(user, "security", "view")) return { ok: false, error: "permission_denied:users:view" };
  const { readState } = await import("@/server/demo/store");
  const s = await readState();
  const users = (s.data.users ?? []).filter((u) => !u.archived).map((u) => toDirectoryUser(u));
  return { ok: true, users };
}

const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  nameEn: z.string().trim().min(2).max(120),
  nameAr: z.string().trim().max(120).default(""),
  departmentId: deptSchema.default(null),
  role: z.enum(ROLE_KEYS).nullable().default(null),
  roleDepartmentId: deptSchema.default(null),
});

export async function inviteUserAccount(input: z.input<typeof inviteSchema>): Promise<UserActionResult> {
  const v = inviteSchema.safeParse(input);
  if (!v.success) return { ok: false, code: "validation", error: "Check the e-mail address and name." };
  const user = await actor();
  if (!user) return { ok: false, error: "not signed in" };
  if (!userCan(user, "users", "edit") && !userCan(user, "security", "manage_permissions")) {
    return { ok: false, code: "forbidden", error: "permission_denied:users:edit" };
  }
  const privileged = v.data.role ? ROLES.find((r) => r.key === v.data.role)?.privileged : false;
  if (privileged && !userCan(user, "security", "manage_permissions")) {
    return { ok: false, code: "forbidden", error: "Granting privileged roles requires security.manage_permissions" };
  }
  const { mutate, newId } = await import("@/server/demo/store");
  const id = newId("usr");
  return mutate((s) => {
    const list = (s.data.users ??= []);
    if (list.some((u) => String(u.email).toLowerCase() === v.data.email)) return { ok: false as const, code: "validation" as const, error: "This e-mail is already registered." };
    list.unshift({
      id, email: v.data.email, name: { en: v.data.nameEn, ar: v.data.nameAr || v.data.nameEn },
      departmentId: v.data.departmentId, status: "active", role: v.data.role,
      roles: v.data.role ? [{ id: `${id}-r0`, role: v.data.role, department_id: v.data.roleDepartmentId, is_primary: true, expires_at: null }] : [],
      createdAt: new Date().toISOString(), archived: false,
    });
    return { ok: true as const, id };
  });
}

const assignSchema = z.object({
  profileId: idSchema,
  role: z.enum(ROLE_KEYS),
  departmentId: deptSchema.default(null),
  expiresAt: z.string().datetime().nullable().default(null),
  primary: z.boolean().default(false),
});

export async function assignRole(input: z.input<typeof assignSchema>): Promise<UserActionResult> {
  const v = assignSchema.safeParse(input);
  if (!v.success) return { ok: false, code: "validation", error: "invalid assignment" };
  const user = await actor();
  if (!user) return { ok: false, error: "not signed in" };
  if (v.data.profileId === user.id) return { ok: false, code: "forbidden", error: "You cannot change your own role assignments" };
  if (!userCan(user, "users", "edit") && !userCan(user, "security", "manage_permissions")) {
    return { ok: false, code: "forbidden", error: "permission_denied:users:edit" };
  }
  return { ok: false, error: "Use the portal user management screen in demonstration mode." };
}

export async function revokeRole(assignmentId: string): Promise<UserActionResult> {
  void assignmentId;
  const user = await actor();
  if (!user) return { ok: false, error: "not signed in" };
  return { ok: false, error: "Use the portal user management screen in demonstration mode." };
}

export async function makePrimaryRole(assignmentId: string): Promise<UserActionResult> {
  void assignmentId;
  const user = await actor();
  if (!user) return { ok: false, error: "not signed in" };
  return { ok: false, error: "Use the portal user management screen in demonstration mode." };
}

export async function setAccountDepartment(profileId: string, departmentId: string | null): Promise<UserActionResult> {
  void profileId;
  void departmentId;
  const user = await actor();
  if (!user) return { ok: false, error: "not signed in" };
  return { ok: false, error: "Use the portal user management screen in demonstration mode." };
}

export async function setAccountActive(profileId: string, active: boolean): Promise<UserActionResult> {
  const p = idSchema.safeParse(profileId);
  if (!p.success) return { ok: false, code: "validation", error: "invalid account" };
  const user = await actor();
  if (!user) return { ok: false, error: "not signed in" };
  if (p.data === user.id) return { ok: false, code: "forbidden", error: "You cannot deactivate your own account." };
  if (!userCan(user, "users", "edit")) return { ok: false, code: "forbidden", error: "permission_denied:users:edit" };
  const { mutate } = await import("@/server/demo/store");
  return mutate((s) => {
    const row = (s.data.users ?? []).find((u) => u.id === p.data);
    if (!row) return { ok: false as const, code: "forbidden" as const, error: "Not permitted." };
    const roles = Array.isArray(row.roles) ? row.roles as { role: string }[] : [];
    if (roles.some((r) => ROLES.find((x) => x.key === r.role)?.privileged) && !userCan(user, "security", "manage_permissions")) {
      return { ok: false as const, code: "forbidden" as const, error: "Deactivating privileged role holders requires security.manage_permissions" };
    }
    row.status = active ? "active" : "inactive";
    return { ok: true as const };
  });
}

export async function sendPasswordRecovery(profileId: string): Promise<UserActionResult> {
  void profileId;
  const user = await actor();
  if (!user) return { ok: false, error: "not signed in" };
  return { ok: false, error: "Password recovery is not available in demonstration mode." };
}