/**
 * Writes docs/PERMISSION_MATRIX.md from the permission matrix in code
 * (the same matrix seeded into role_permissions). Run:
 *   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/generate-permission-matrix.ts
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { DEFAULT_PERMISSION_INDEX, MODULES, ROLES } from "../src/lib/permissions/matrix.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const A = ["view", "create", "edit", "delete", "approve", "publish"] as const;
const short: Record<string, string> = { view: "V", create: "C", edit: "E", delete: "D", approve: "A", publish: "P" };
const sc: Record<string, string> = { all: "", department: "ᵈ", own: "ᵒ" };
const cell = (role: string, mod: string) => {
  const m = DEFAULT_PERMISSION_INDEX[role]?.[mod] ?? DEFAULT_PERMISSION_INDEX[role]?.["*"];
  if (!m) return "·";
  return A.filter((a) => m[a]).map((a) => short[a] + sc[m[a]!]).join("") || "·";
};
const focus = ["pages", "hero_slides", "news", "events", "announcements", "student_activities", "partnerships", "units", "social_links", "academic_documents",
  "departments", "programs", "staff_members", "labs", "research_projects", "publications", "evidence", "kpis", "students", "requests", "contact_messages",
  "users", "security", "audit", "settings"];
const roles = ROLES.map((r) => r.key);
const lines = [
  "# Role–permission matrix (V3.2)",
  "",
  "Generated from `src/lib/permissions/matrix.ts` — the same grants are seeded into `role_permissions` (supabase/seeds/01_rbac.sql)",
  "and enforced by PostgreSQL RLS (`can_access`), the server actions, the demo store and the route guard.",
  "",
  "Legend: V view · C create · E edit · D delete · A approve · P publish. Scope: none = all · ᵈ = own department · ᵒ = own records.",
  "`·` = no access. Roles come from `user_roles` in the database; a multi-role user acts with ONE active role at a time.",
  "",
  "## Roles",
  "",
  "| Key | Role | Description | Privileged |",
  "|---|---|---|---|",
  ...ROLES.map((r) => `| \`${r.key}\` | ${r.en} / ${r.ar} | ${r.descEn} | ${r.privileged ? "yes" : ""} |`),
  "",
  "## Website & academic content, quality, services, system",
  "",
  `| Module | ${roles.join(" | ")} |`,
  `|---|${roles.map(() => "---").join("|")}|`,
  ...focus.map((m) => `| ${MODULES.find((x) => x.key === m)?.en ?? m} (\`${m}\`) | ${roles.map((r) => cell(r, m)).join(" | ")} |`),
  "",
  "## Rules that are not visible in the grid",
  "",
  "- **Workflow**: content is created as *Draft*; *Submit* needs edit, *Approve* needs approve, *Publish* needs publish. Published content can be changed directly only with the publish permission; editors without it submit a **proposed revision** (`attributes.pending_revision`) that an approver applies — the public page is unchanged meanwhile (DB trigger `content_workflow_guard`).",
  "- **Self-service profile**: the owner of a faculty profile (`faculty_profiles.profile_id`) may change biography, research interests, qualifications, publications, courses, links, office, photo, ORCID/Scholar and e-mail of the published profile without re-approval; name, rank, position, department and account link need an editor/approver.",
  "- **Department scope** for the departments table uses the department's own id (a head edits only his department page).",
  "- **Confidential evidence** (`quality_evidence.is_confidential`) is visible only to the responsible person, the reviewer and approvers in scope — not to every holder of evidence:view.",
  "- **Account administration**: no self-assignment or self-deactivation; privileged roles only by holders of security.manage_permissions; super_admin only by a super_admin (DB guards + demo store).",
  "- **Contact messages**: visitors can only submit through `submit_contact_message()` (validated, rate-limited); reading needs contact_messages:view.",
  "- **Students** read only their own record (RLS `students` policies; demo store owner check).",
  "",
];
writeFileSync(resolve(root, "docs/PERMISSION_MATRIX.md"), lines.join("\n"));
console.log("wrote docs/PERMISSION_MATRIX.md");
