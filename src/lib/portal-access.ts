/* ============================================================================
 * Portal access rules — ONE pure module used by
 *   • the server route guard  (src/app/portal/[[...slug]]/page.tsx),
 *   • the sign-in redirect    (src/server/actions/auth.ts),
 *   • the navigation filter   (src/components/platform/app-shell.tsx),
 *   • the unit tests          (tests/unit/portal-access.test.ts).
 *
 * Access is derived from PERMISSIONS (the database matrix), never from a role
 * name chosen in the browser. A workspace is one of the user's role
 * assignments; inside it the user only sees what that role allows, which is
 * always a subset of what the database allows (the union of all assignments).
 * Hiding navigation is a convenience: the server guard and PostgreSQL RLS are
 * the actual security boundary.
 * ==========================================================================*/

import type { Action, PermissionIndex, RoleKey, Scope } from "./permissions/matrix";

export type Workspace = {
  /** "<role>" or "<role>@<department>" */
  key: string;
  role: RoleKey;
  departmentId: string | null;
  isPrimary: boolean;
};

export type PortalRoute = { portal: string; page: string; params: Record<string, string> };

export const WORKSPACE_COOKIE = "iu_ws";
export const DEMO_SESSION_COOKIE = "iu_demo_session";
export const SESSION_ONLY_COOKIE = "iu_session_only";

export function workspaceKey(role: string, departmentId: string | null | undefined): string {
  return departmentId ? `${role}@${departmentId}` : role;
}

/* ---------------------------------------------------------------------------
 * Landing dashboard of each role (V3.1 requirement 3).
 * -------------------------------------------------------------------------*/
export const ROLE_LANDING: Record<RoleKey, { portal: string; page: string }> = {
  dean: { portal: "dashboard", page: "executive" },
  vice_dean: { portal: "dashboard", page: "academic" },
  faculty_admin: { portal: "dashboard", page: "administration" },
  quality_manager: { portal: "dashboard", page: "quality" },
  quality_member: { portal: "dashboard", page: "quality-workspace" },
  dept_head: { portal: "dashboard", page: "department" },
  program_coordinator: { portal: "dashboard", page: "program" },
  staff: { portal: "dashboard", page: "faculty" },
  teaching_assistant: { portal: "dashboard", page: "faculty" },
  admin_staff: { portal: "dashboard", page: "staff" },
  student: { portal: "dashboard", page: "student" },
  editor: { portal: "college", page: "cms" },
  super_admin: { portal: "admin", page: "users" },
};

/* ---------------------------------------------------------------------------
 * Route rules
 *   "module:action"          the workspace holds the permission (any scope)
 *   "module:action@department" … with department or institution-wide scope
 *   "module:action@all"      … with institution-wide scope
 * all: every requirement must hold; any: at least one; roles: the workspace
 * role must be listed (used only for the student portal, which is about the
 * student's own record rather than a permission).
 * -------------------------------------------------------------------------*/
export type Requirement = `${string}:${Action}` | `${string}:${Action}@${"department" | "all"}`;
export type RouteRule = { all?: Requirement[]; any?: Requirement[]; roles?: RoleKey[] };

const ANY_ROLE: RouteRule = {};

export const PORTAL_RULES: Record<string, { rule: RouteRule; pages: Record<string, RouteRule>; defaultPage: string }> = {
  dashboard: {
    rule: ANY_ROLE,
    defaultPage: "",
    pages: {
      executive: { all: ["kpis:view@all", "evidence:view@all", "students:view@all", "reports:view"] },
      academic: { all: ["programs:view@all", "students:view@all", "study_plans:view"] },
      administration: { any: ["users:edit", "settings:edit"] },
      quality: { all: ["evidence:approve@all", "kpis:edit@all"] },
      "quality-workspace": { all: ["evidence:view", "standards:view"] },
      department: { all: ["students:view@department", "staff_members:view"], any: ["evidence:approve@department", "tasks:edit@department"] },
      program: { all: ["programs:edit@department", "study_plans:edit@department"] },
      faculty: { any: ["staff_members:edit", "advising:edit"] },
      staff: { any: ["service_requests:approve", "tickets:edit"] },
      student: { roles: ["student"] },
    },
  },
  college: {
    // The public website lives at its own routes for everyone; only the
    // management tools remain here (V3.2 removed the in-portal website copy).
    rule: { any: ["news:edit", "pages:edit", "events:edit", "hero_slides:edit", "departments:edit", "programs:edit", "site_settings:edit", "academic_documents:edit", "labs:edit", "contact_messages:view"] },
    defaultPage: "cms",
    pages: {
      cms: { any: ["news:edit", "pages:edit", "events:edit", "hero_slides:edit", "departments:edit", "programs:edit", "site_settings:edit", "academic_documents:edit", "labs:edit"] },
      completeness: { any: ["pages:edit", "news:edit", "site_settings:edit", "departments:edit"] },
      messages: { any: ["contact_messages:view"] },
    },
  },
  quality: {
    rule: { any: ["evidence:view", "standards:view", "kpis:view"] },
    defaultPage: "dashboard",
    pages: {
      dashboard: { any: ["evidence:view", "kpis:view"] },
      standards: { any: ["standards:view"] },
      review: { any: ["evidence:view"] },
      evidence: { any: ["evidence:view"] },
      kpis: { any: ["kpis:view"] },
      strategic: { any: ["strategic_goals:view"] },
      committees: { any: ["committees:view"] },
      improvement: { any: ["swot_items:view", "improvement:view"] },
    },
  },
  forms: {
    rule: { any: ["form_templates:view", "requests:view", "requests:create"] },
    defaultPage: "library",
    pages: {
      library: { any: ["form_templates:view"] },
      sections: { any: ["form_sections:view"] },
      submit: { any: ["requests:create", "service_requests:create"] },
      requests: { any: ["requests:view", "service_requests:view"] },
    },
  },
  surveys: {
    rule: { any: ["surveys:view", "survey_responses:create"] },
    defaultPage: "library",
    pages: {
      // Respondents: the surveys assigned to them.
      my: { any: ["survey_responses:create"] },
      // Management (authorised roles only).
      library: { any: ["surveys:view"] },
      sections: { any: ["survey_sections:view"] },
      builder: { any: ["surveys:create", "surveys:edit"] },
      analytics: { all: ["surveys:view"] },
    },
  },
  regulations: {
    rule: { any: ["regulation_docs:view", "courses:view", "rules:view"] },
    defaultPage: "overview",
    pages: {
      overview: { any: ["regulation_docs:view"] }, catalog: { any: ["courses:view"] }, plans: { any: ["study_plans:view"] },
      cohorts: { any: ["cohorts:view"] }, rules: { any: ["rules:view"] },
    },
  },
  journal: {
    rule: { any: ["issues:view", "articles:view"] },
    defaultPage: "overview",
    pages: { overview: { any: ["issues:view", "articles:view"] }, board: { any: ["issues:view"] }, issues: { any: ["issues:view"] }, submit: { any: ["articles:create"] } },
  },
  research: {
    rule: { any: ["research_projects:view", "publications:view"] },
    defaultPage: "projects",
    pages: { projects: { any: ["research_projects:view"] }, publications: { any: ["publications:view"] }, innovation: { any: ["research_projects:view"] } },
  },
  students: {
    rule: { any: ["students:view", "service_requests:view", "requests:view", "activities:view", "internships:view"] },
    defaultPage: "requests",
    pages: {
      requests: { any: ["service_requests:view", "requests:view"] },
      advising: { any: ["advising:view"] },
      activities: { any: ["activities:view"] },
      internships: { any: ["internships:view"] },
    },
  },
  labs: {
    rule: { any: ["labs:view", "equipment:view"] },
    defaultPage: "directory",
    pages: { directory: { any: ["labs:view"] }, equipment: { any: ["equipment:view"] }, maintenance: { any: ["maintenance:view"] } },
  },
  reports: {
    rule: { any: ["reports:view"] },
    defaultPage: "overview",
    pages: { overview: { any: ["reports:view"] }, departments: { any: ["reports:view"] } },
  },
  admin: {
    rule: { any: ["users:view", "security:view", "audit:view", "settings:edit", "site_settings:edit"] },
    defaultPage: "users",
    pages: {
      users: { any: ["users:view", "security:view"] },
      permissions: { any: ["security:view"] },
      portals: { any: ["settings:edit", "security:manage_permissions"] },
      audit: { any: ["audit:view"] },
      settings: { any: ["settings:edit", "site_settings:edit"] },
    },
  },
};

/* ---------------------------------------------------------------------------
 * Evaluation
 * -------------------------------------------------------------------------*/
const SCOPE_RANK: Record<Scope, number> = { own: 1, department: 2, all: 3 };

export function scopeOf(index: PermissionIndex, role: string, module: string, action: Action): Scope | null {
  const byModule = index[role];
  if (!byModule) return null;
  return byModule[module]?.[action] ?? byModule["*"]?.[action] ?? null;
}

export function meets(index: PermissionIndex, role: string, req: Requirement): boolean {
  const [perm, min] = req.split("@") as [string, "department" | "all" | undefined];
  const [module, action] = perm.split(":") as [string, Action];
  const scope = scopeOf(index, role, module, action);
  if (!scope) return false;
  return !min || SCOPE_RANK[scope] >= SCOPE_RANK[min];
}

export function satisfies(index: PermissionIndex, role: RoleKey | null | undefined, rule: RouteRule): boolean {
  if (!role) return false;
  if (rule.roles && !rule.roles.includes(role)) return false;
  if (rule.all && !rule.all.every((r) => meets(index, role, r))) return false;
  if (rule.any && !rule.any.some((r) => meets(index, role, r))) return false;
  return true;
}

export type RouteDecision = "allow" | "forbidden" | "not_found";

/** May the active workspace open /portal/<portal>/<page>? */
export function authorizeRoute(index: PermissionIndex, role: RoleKey | null | undefined, portal: string, page: string): RouteDecision {
  const def = PORTAL_RULES[portal];
  if (!def) return "not_found";
  if (page && !def.pages[page]) return "not_found";
  if (!satisfies(index, role, def.rule)) return "forbidden";
  if (page && !satisfies(index, role, def.pages[page])) return "forbidden";
  return "allow";
}

export function canOpen(index: PermissionIndex, role: RoleKey | null | undefined, portal: string, page = ""): boolean {
  return authorizeRoute(index, role, portal, page) === "allow";
}

/** Landing page of a workspace; falls back to the first page it may open. */
export function landingFor(index: PermissionIndex, role: RoleKey): { portal: string; page: string } {
  const preferred = ROLE_LANDING[role];
  if (preferred && canOpen(index, role, preferred.portal, preferred.page)) return preferred;
  for (const [portal, def] of Object.entries(PORTAL_RULES)) {
    for (const page of Object.keys(def.pages)) {
      if (canOpen(index, role, portal, page)) return { portal, page };
    }
  }
  return { portal: "college", page: "home" };
}

/** First page of a portal the workspace may open (for /portal/<portal>). */
export function firstPageOf(index: PermissionIndex, role: RoleKey, portal: string): string | null {
  const def = PORTAL_RULES[portal];
  if (!def) return null;
  const order = [def.defaultPage, ...Object.keys(def.pages)].filter(Boolean);
  return order.find((p) => canOpen(index, role, portal, p)) ?? null;
}

/* ---------------------------------------------------------------------------
 * Paths
 * -------------------------------------------------------------------------*/
export function portalPath(portal: string, page = "", params: Record<string, string> = {}): string {
  const q = new URLSearchParams(params).toString();
  return `/portal/${portal}${page ? `/${page}` : ""}${q ? `?${q}` : ""}`;
}

/** Parse /portal/<portal>/<page> segments (already split by Next). */
export function parsePortalSegments(slug: string[] | undefined): { portal: string; page: string } | null {
  const parts = (slug ?? []).filter(Boolean);
  if (parts.length > 2) return null;
  const ok = (s: string) => /^[a-z][a-z0-9-]{0,40}$/.test(s);
  if (parts.some((p) => !ok(p))) return null;
  return { portal: parts[0] ?? "", page: parts[1] ?? "" };
}

/**
 * Post-login destination (V3.2). Any same-site page path is accepted — the
 * user returns to the page they came from — except the sign-in and auth
 * endpoints themselves. Absolute URLs, protocol-relative URLs, backslashes,
 * control characters and unusual characters are rejected (no open redirect).
 * Authorisation is NOT implied: every page re-checks permissions on render.
 */
export function safeNextPath(next: unknown): string | null {
  if (typeof next !== "string" || next.length === 0 || next.length > 300) return null;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\") || /[\u0000-\u001f\u007f]/.test(next)) return null;
  // Dot segments (raw or percent-encoded) are refused before normalisation.
  const rawPath = next.split(/[?#]/)[0];
  if (/(^|\/)\.\.?(\/|$)|%2e|%2f|%5c/i.test(rawPath)) return null;
  try {
    const url = new URL(next, "https://placeholder.invalid");
    if (url.origin !== "https://placeholder.invalid") return null;
    if (!/^\/[A-Za-z0-9\-._~/%]*$/.test(url.pathname)) return null;
    if (/^\/(login|auth|api|_next)(\/|$)/.test(url.pathname)) return null;
    if (url.pathname.includes("/..") || url.pathname.includes("//")) return null;
    return url.pathname + url.search;
  } catch {
    return null;
  }
}

/** Split a /portal path into portal + page + params (after safeNextPath). */
export function routeFromPath(path: string): PortalRoute {
  const url = new URL(path, "https://placeholder.invalid");
  const seg = url.pathname.replace(/^\/portal\/?/, "").split("/").filter(Boolean);
  const params: Record<string, string> = {};
  url.searchParams.forEach((v, k) => { params[k] = v; });
  return { portal: seg[0] ?? "", page: seg[1] ?? "", params };
}

/* ---------------------------------------------------------------------------
 * Workspaces
 * -------------------------------------------------------------------------*/

/** Permission index restricted to one workspace role. */
export function indexForRole(index: PermissionIndex, role: RoleKey): PermissionIndex {
  return { [role]: index[role] ?? {} };
}

/**
 * The workspace to use for a request: the one named by the (untrusted)
 * cookie if — and only if — it is one of the user's own assignments,
 * otherwise the primary assignment.
 */
export function resolveWorkspace(workspaces: Workspace[], requested: string | null | undefined): Workspace | null {
  if (workspaces.length === 0) return null;
  const match = requested ? workspaces.find((w) => w.key === requested) : undefined;
  return match ?? workspaces.find((w) => w.isPrimary) ?? workspaces[0];
}

/** For a deep link: the first workspace (primary first) that may open it. */
export function workspaceForPath(index: PermissionIndex, workspaces: Workspace[], path: string): Workspace | null {
  const r = routeFromPath(path);
  if (!r.portal) return null;
  const ordered = [...workspaces].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  return ordered.find((w) => canOpen(index, w.role, r.portal, r.page || (firstPageOf(index, w.role, r.portal) ?? ""))) ?? null;
}

/** Map legacy V2/V3 hash links (#/quality/review?id=x) to paths. */
export function hashToPath(hash: string): string | null {
  const s = hash.replace(/^#\/?/, "");
  if (!s) return null;
  const [path, query] = s.split("?");
  const parts = path.split("/").filter(Boolean);
  const parsed = parsePortalSegments(parts);
  if (!parsed?.portal) return null;
  // V3 page names that moved in V3.1.
  if (parsed.portal === "quality" && parsed.page === "evidence") parsed.page = "review";
  if (parsed.portal === "operations") return portalPath("dashboard");
  return portalPath(parsed.portal, parsed.page, Object.fromEntries(new URLSearchParams(query ?? "")));
}

/**
 * Where to send an account after sign-in (V3.2 unified website): back to the
 * page the user came from, or the homepage. Never an automatic role
 * dashboard and never a forced workspace selector. For a /portal tool page
 * the workspace that may open it is selected (primary first); if none of the
 * user's roles may open it, the user goes to the homepage instead of a 403.
 * Inputs are the roles/permissions read from the database on the server.
 */
export function destinationFor(
  index: PermissionIndex,
  workspaces: Workspace[],
  nextRaw: unknown,
): { path: string; workspace: Workspace | null } {
  if (workspaces.length === 0) return { path: "/access-denied?reason=no_role", workspace: null };
  const primary = workspaces.find((w) => w.isPrimary) ?? workspaces[0];
  const next = safeNextPath(nextRaw);
  if (!next) return { path: "/", workspace: primary };
  if (next.startsWith("/portal/") && routeFromPath(next).portal) {
    const ws = workspaceForPath(index, workspaces, next);
    return ws ? { path: next, workspace: ws } : { path: "/", workspace: primary };
  }
  if (next === "/portal" || next.startsWith("/portal?")) return { path: "/", workspace: primary };
  return { path: next, workspace: primary };
}
