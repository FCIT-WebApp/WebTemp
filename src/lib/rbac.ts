"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { L, type LText } from "./i18n-core";
import { DATA_MODE } from "./config";
import {
  ROLES, DEFAULT_PERMISSION_INDEX, checkPermission, type Action, type PermissionIndex, type Scope,
} from "./permissions/matrix";
import { DEMO_PERSONAS } from "./demo-personas";
import { canOpen, landingFor, type Workspace } from "./portal-access";

/* ============================================================
 * IU FCIT Digital Platform — client-side RBAC state
 * ------------------------------------------------------------
 * The permission matrix is defined once in src/lib/permissions/matrix.ts
 * and enforced by the server (server actions) and PostgreSQL (RLS).
 * This module only decides what the UI shows:
 *
 *  LIVE mode  identity + effective permissions come from the server
 *             (Supabase Auth session, profiles, role_permissions).
 *  DEMO mode  "role preview": pick a demonstration persona, no password.
 *             Clearly labelled; data stays in this browser.
 *
 * No passwords exist anywhere in client code.
 * ============================================================ */

import type { RoleKey } from "./permissions/matrix";
export type { RoleKey };

export const roleMeta = Object.fromEntries(
  ROLES.map((r) => [r.key, { label: L(r.en, r.ar), desc: L(r.descEn, r.descAr) }]),
) as Record<RoleKey, { label: LText; desc: LText }>;

export const ROLE_KEYS = ROLES.map((r) => r.key) as RoleKey[];

export type DemoUser = {
  id: string;
  name: LText;
  email: string;
  role: RoleKey;
  title: LText;
  departmentId?: string | null;
};

/* ---------- Demonstration personas (demo mode only) ----------
 * Defined in ./demo-personas (pure module shared with the server guard). */

export const DEMO_ACCOUNTS: DemoUser[] = DEMO_PERSONAS.map((p) => ({
  id: p.id, name: p.name, email: p.email, role: p.assignments[0].role, title: p.title, departmentId: p.departmentId,
}));

export function findDemoUser(id: string | null): DemoUser | undefined {
  if (!id) return undefined;
  const live = useSession.getState().liveUser;
  if (live && live.id === id) return live;
  return DEMO_ACCOUNTS.find((u) => u.id === id);
}

export type PortalId =
  | "dashboard" | "college" | "staff" | "quality" | "forms" | "surveys"
  | "regulations" | "journal" | "research" | "students"
  | "labs" | "reports" | "admin";

/**
 * May the ACTIVE workspace open this portal page? Same rules as the server
 * route guard (src/lib/portal-access.ts) — used only to build navigation.
 */
/** Landing page of the active workspace (same rule as the server). */
export function workspaceLanding(): { portal: string; page: string } | null {
  const s = useSession.getState();
  return s.workspace ? landingFor(s.navPermissions ?? {}, s.workspace.role) : null;
}

export function canOpenPage(portal: string, page = ""): boolean {
  const s = useSession.getState();
  const role = s.workspace?.role ?? null;
  return canOpen(s.navPermissions ?? {}, role, portal, page);
}

/* ---------- Entity-level permissions ---------- */

export type CrudAction = "view" | "create" | "edit" | "delete" | "approve" | "publish";
export const ALL_ACTIONS: CrudAction[] = ["view", "create", "edit", "delete", "approve", "publish"];

/** role → entity → actions (shape used by the permission-matrix editor). */
export type EntityMap = Partial<Record<string, CrudAction[]>>;

function indexToMaps(index: PermissionIndex): Record<RoleKey, EntityMap> {
  const out = {} as Record<RoleKey, EntityMap>;
  for (const role of ROLE_KEYS) {
    const m: EntityMap = {};
    for (const [module, acts] of Object.entries(index[role] ?? {})) {
      m[module] = (Object.keys(acts) as Action[]).filter((a): a is CrudAction => (ALL_ACTIONS as string[]).includes(a));
    }
    out[role] = m;
  }
  return out;
}

/** Default matrix as EntityMaps (kept for compatibility with V2 screens). */
export const ROLE_ENTITIES: Record<RoleKey, EntityMap> = indexToMaps(DEFAULT_PERMISSION_INDEX);

type PermissionsState = {
  /** Full matrix (scopes included). */
  index: PermissionIndex;
  /** Same matrix as EntityMaps for the editor UI. */
  map: Record<RoleKey, EntityMap>;
  setIndex: (index: PermissionIndex) => void;
  setRolePerms: (role: RoleKey, map: EntityMap) => void;
  resetPerms: () => void;
};

function mapToIndex(role: RoleKey, map: EntityMap, prev: PermissionIndex): PermissionIndex {
  const roleIdx: Record<string, Partial<Record<Action, Scope>>> = {};
  for (const [module, acts] of Object.entries(map)) {
    for (const a of acts ?? []) {
      roleIdx[module] ??= {};
      roleIdx[module][a] = prev[role]?.[module]?.[a] ?? "all";
    }
  }
  // keep non-CRUD actions (export, manage_permissions) untouched
  for (const [module, acts] of Object.entries(prev[role] ?? {})) {
    for (const [a, scope] of Object.entries(acts)) {
      if (!(ALL_ACTIONS as string[]).includes(a)) {
        roleIdx[module] ??= {};
        roleIdx[module][a as Action] = scope;
      }
    }
  }
  return { ...prev, [role]: roleIdx };
}

const isDemo = DATA_MODE === "demo";

export const usePermissions = create<PermissionsState>()(
  persist(
    (set, get) => ({
      index: DEFAULT_PERMISSION_INDEX,
      map: ROLE_ENTITIES,
      setIndex: (index) => set({ index, map: indexToMaps(index) }),
      setRolePerms: (role, map) => {
        const index = mapToIndex(role, map, get().index);
        set({ index, map: indexToMaps(index) });
      },
      resetPerms: () => set({ index: DEFAULT_PERMISSION_INDEX, map: ROLE_ENTITIES }),
    }),
    {
      name: "iu-fcit-permissions-v3-demo",
      version: 3,
      storage: createJSONStorage(() => localStorage),
      // Only the demonstration matrix is kept in the browser.
      partialize: (s) => (isDemo ? { index: s.index } : {}),
      merge: (persisted, current) => {
        const p = persisted as Partial<PermissionsState> | undefined;
        if (!isDemo || !p?.index) return current;
        return { ...current, index: p.index, map: indexToMaps(p.index) };
      },
    },
  ),
);

/**
 * UI permission check. Without a record context it answers "can this role
 * do this anywhere?"; the server and database apply record-level scopes.
 */
export function canAct(
  role: RoleKey | null | undefined,
  action: CrudAction | Action,
  entity: string,
  record?: { departmentId?: string | null; ownerId?: string | null },
): boolean {
  if (!role) return false;
  const session = useSession.getState();
  const me = session.liveUser ?? findDemoUser(session.userId);
  const index = session.livePermissions && me?.role === role ? session.livePermissions : usePermissions.getState().index;
  return checkPermission(index, role, entity, action as Action, record ? {
    userId: me?.id ?? null,
    userDepartmentId: me?.departmentId ?? null,
    recordDepartmentId: record.departmentId ?? null,
    recordOwnerId: record.ownerId ?? null,
  } : undefined);
}

/** Only holders of security.manage_permissions may manage roles, permissions and accounts. */
export function canManageSecurity(role: RoleKey | null | undefined): boolean {
  return canAct(role, "manage_permissions", "security");
}

const CONTENT_ENTITIES = new Set([
  "news", "events", "announcements", "gallery", "videos", "partnerships", "partnership_categories",
  "student_life", "testimonials", "org_charts", "blog_categories", "about_sections", "about_videos",
  "social_links", "hero_slides", "pages", "research_highlights", "dean_message", "units",
]);

export function isContentEntity(entity: string): boolean {
  return CONTENT_ENTITIES.has(entity);
}

/* ---------- Session store ----------
 * Filled on the client from the identity the SERVER resolved for this request
 * (Supabase session in live mode, demo persona cookie in demo mode). Never
 * persisted in the browser and never set from user input. */

type SessionState = {
  userId: string | null;
  /** The signed-in user (live or demo persona) in the active workspace. */
  liveUser: DemoUser | null;
  /** Live mode: permissions of the active workspace (from the database). */
  livePermissions: PermissionIndex | null;
  /** Permissions used to build navigation (same as the server route guard). */
  navPermissions: PermissionIndex | null;
  workspace: Workspace | null;
  workspaces: Workspace[];
  source: "live" | "demo" | null;
  setIdentity: (identity: {
    user: DemoUser; source: "live" | "demo"; permissions: PermissionIndex;
    workspace: Workspace; workspaces: Workspace[];
  } | null) => void;
};

export const useSession = create<SessionState>()((set) => ({
  userId: null,
  liveUser: null,
  livePermissions: null,
  navPermissions: null,
  workspace: null,
  workspaces: [],
  source: null,
  setIdentity: (id) => set(id ? {
    userId: id.user.id,
    liveUser: id.user,
    livePermissions: id.source === "live" ? id.permissions : null,
    navPermissions: id.permissions,
    workspace: id.workspace,
    workspaces: id.workspaces,
    source: id.source,
  } : { userId: null, liveUser: null, livePermissions: null, navPermissions: null, workspace: null, workspaces: [], source: null }),
}));

export function useCurrentUser(): DemoUser | null {
  const userId = useSession((s) => s.userId);
  const liveUser = useSession((s) => s.liveUser);
  if (liveUser) return liveUser;
  return findDemoUser(userId) ?? null;
}

export function useRole(): RoleKey | null {
  return useCurrentUser()?.role ?? null;
}
