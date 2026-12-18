"use server";

import { z } from "zod";
import { getActingUser, userCan } from "@/server/auth";

const CRUD = ["view", "create", "edit", "delete", "approve", "publish"] as const;
const roleSchema = z.string().regex(/^[a-z][a-z0-9_]{1,40}$/);
const mapSchema = z.record(z.string().regex(/^[a-z*][a-z0-9_]{0,48}$/), z.array(z.enum(CRUD)));

type Result = { ok: true } | { ok: false; error: string };

/** Permission matrix edits are not persisted in JSON demonstration mode. */
export async function saveRolePermissions(role: string, map: Record<string, string[]>): Promise<Result> {
  const r = roleSchema.safeParse(role);
  const m = mapSchema.safeParse(map);
  if (!r.success || !m.success) return { ok: false, error: "invalid input" };
  const user = await getActingUser();
  if (!user) return { ok: false, error: "not signed in" };
  if (!userCan(user, "security", "manage_permissions")) return { ok: false, error: "permission_denied:security:manage_permissions" };
  void map;
  return { ok: false, error: "The permission matrix is read-only in demonstration mode." };
}

export async function resetRolePermissions(): Promise<Result> {
  const user = await getActingUser();
  if (!user) return { ok: false, error: "not signed in" };
  if (!userCan(user, "security", "manage_permissions")) return { ok: false, error: "permission_denied:security:manage_permissions" };
  return { ok: false, error: "The permission matrix is read-only in demonstration mode." };
}