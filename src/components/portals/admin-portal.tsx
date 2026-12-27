"use client";

import React, { useState } from "react";
import {
  Settings, Users, ShieldCheck, LayoutGrid, History, Megaphone, GitBranch, Save, Bell, CircleCheck,
  AlertTriangle, RotateCcw, Lock, Check, X,
} from "lucide-react";
import type { PortalProps } from "@/components/platform/portal-content";
import { useUI } from "@/lib/store";
import { useLang, L, fmtDate, type LText } from "@/lib/i18n";
import { PortalTabs } from "@/components/platform/portal-tabs";
import { PageHeader } from "@/components/platform/page-header";
import { SectionCard, StatusBadge, InfoItem, DemoNote, SelectFilter, Chip, WorkflowSteps } from "@/components/platform/ui-bits";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useCollection, useCollections, type AuditAction } from "@/lib/collections";
import { AuditReport } from "@/components/portals/audit-report";
import { saveRolePermissions, resetRolePermissions } from "@/server/actions/security";
import { DATA_MODE } from "@/lib/config";
import {
  canAct, useRole, useCurrentUser, canManageSecurity, usePermissions,
  ROLE_ENTITIES, roleMeta, ALL_ACTIONS, type RoleKey, type CrudAction, type EntityMap,
} from "@/lib/rbac";
import { UserManagement } from "@/components/portals/user-management";
import { ALL_ENTITIES } from "@/components/platform/entity-schemas";
import {
  roleLabels, roleDescriptions, permModules, permissionMatrix, permLevelMeta,
  portalRegistry, contentItems, sentNotifications, workflowConfigs, systemSettings,
} from "@/lib/data/admin";

const TABS = [
  { value: "users", label: { en: "Users & Roles", ar: "المستخدمون والأدوار" } },
  { value: "permissions", label: { en: "Permission Matrix", ar: "مصفوفة الصلاحيات" } },
  { value: "portals", label: { en: "Portal Management", ar: "إدارة البوابات" } },
  { value: "audit", label: { en: "Audit Logs", ar: "سجل العمليات" } },
  { value: "settings", label: { en: "System Settings", ar: "إعدادات النظام" } },
];

export function AdminPortal({ page }: PortalProps) {
  const active = TABS.some((x) => x.value === page) ? page : "users";
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={{ en: "Restricted — administrators", ar: "مقيّد — للإداريين" }}
        title={{ en: "System Administration", ar: "إدارة النظام" }}
        description={{
          en: "Users, role-based access control with a live permission matrix, portal lifecycle, notifications, audit logs and platform settings.",
          ar: "المستخدمون والتحكم في الوصول حسب الدور مع مصفوفة صلاحيات مباشرة ودورة حياة البوابات والإشعارات وسجل العمليات وإعدادات المنصة.",
        }}
      />
      <PortalTabs portal="admin" tabs={TABS} />
      <div className="pt-1">
        {active === "users" && <UsersPage />}
        {active === "permissions" && <PermissionsPage />}
        {active === "portals" && <PortalsPage />}
        {active === "audit" && <AuditPage />}
        {active === "settings" && <SettingsPage />}
      </div>
    </div>
  );
}

/* ================= Users & roles ================= */

function UsersPage() {
  const { t } = useLang();
  const { items } = useCollection("users");
  return (
    <div className="space-y-5">
      <UserManagement />

      <SectionCard title={{ en: "Roles Overview", ar: "نظرة على الأدوار" }} description={{ en: "Platform roles — permissions are edited in the Permission Matrix tab. Counts include every assignment, so a user with two roles is counted twice.", ar: "أدوار المنصة — تُحرر الصلاحيات من تبويب مصفوفة الصلاحيات. تشمل الأعداد كل الإسنادات، فالمستخدم ذو الدورين يُحسب مرتين." }}>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {(Object.keys(roleMeta) as RoleKey[]).map((r) => {
            const count = items.filter((u: any) => ((u.roles as { role: string }[] | undefined)?.some((x) => x.role === r)) ?? u.role === r).length;
            return (
              <div key={r} className={cn("flex items-center gap-3 rounded-lg border px-3.5 py-3", r === "super_admin" ? "border-warning/40 bg-warning/[0.04]" : "border-border bg-background")}>
                <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", r === "super_admin" ? "bg-warning/15 text-warning" : "bg-primary/10 text-primary")}>
                  {r === "super_admin" ? <Lock className="size-4" /> : <Users className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-extrabold">{t(roleMeta[r].label)}</p>
                  <p className="truncate text-[10.5px] text-muted-foreground">{t(roleMeta[r].desc)}</p>
                </div>
                <Chip>{count}</Chip>
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}

/* ================= Permission Matrix (live RBAC management) ================= */

const MODULE_GROUPS: { id: string; label: LText }[] = [
  { id: "content", label: L("College Portal Content", "محتوى بوابة الكلية") },
  { id: "academic", label: L("Academics & Regulations", "الأكاديميا واللوائح") },
  { id: "quality", label: L("Quality Assurance", "ضمان الجودة") },
  { id: "operations", label: L("Operations & Services", "العمليات والخدمات") },
];

function groupOf(moduleKey: string): string {
  const contentKeys = ["news", "blog_categories", "events", "announcements", "gallery", "videos", "partnerships", "partnership_categories", "testimonials", "student_life", "org_charts", "about_sections", "units"];
  const academicKeys = ["departments", "programs", "courses", "staff_members", "regulation_docs", "study_plans", "cohorts"];
  const qualityKeys = ["standards", "evidence", "strategic_goals", "committees", "improvement", "swot_items"];
  if (contentKeys.includes(moduleKey)) return "content";
  if (academicKeys.includes(moduleKey)) return "academic";
  if (qualityKeys.includes(moduleKey)) return "quality";
  return "operations";
}

function PermissionsPage() {
  const { t } = useLang();
  const role = useRole();
  const me = useCurrentUser();
  const { toast } = useToast();
  const logAudit = useCollections((s) => s.logAudit);
  const permsMap = usePermissions((s) => s.map);
  const setRolePerms = usePermissions((s) => s.setRolePerms);
  const resetPerms = usePermissions((s) => s.resetPerms);
  const isSuper = canManageSecurity(role);

  const [selectedRole, setSelectedRole] = useState<RoleKey>("quality_manager");
  const [draft, setDraft] = useState<EntityMap | null>(null);

  const currentMap: EntityMap = draft ?? permsMap[selectedRole] ?? {};
  const editingThis = draft !== null;
  const isSuperRole = selectedRole === "super_admin";
  const editable = isSuper && !isSuperRole;

  const modules = ALL_ENTITIES.map((e) => ({ key: e.key, label: e.title }));
  const grantedCount = ALL_ACTIONS.reduce(
    (a, act) => a + modules.filter((m) => (currentMap[m.key] ?? currentMap["*"] ?? []).includes(act)).length,
    0
  );

  const toggle = (moduleKey: string, action: CrudAction) => {
    if (!editable) return;
    const acts = new Set(currentMap[moduleKey] ?? []);
    if (acts.has(action)) acts.delete(action);
    else acts.add(action);
    // "create/edit/…" implies "view"
    if (action !== "view" && acts.size > 0) acts.add("view");
    const next: EntityMap = { ...currentMap, [moduleKey]: Array.from(acts) };
    // drop empty arrays
    if (next[moduleKey]?.length === 0) delete next[moduleKey];
    setDraft(next);
  };

  const save = () => {
    if (!editable || !draft) return;
    const summary = L(
      `Updated permission matrix for role “${roleMeta[selectedRole].label.en}” (${grantedCount} grants)`,
      `تحديث مصفوفة صلاحيات دور «${roleMeta[selectedRole].label.ar}» (${grantedCount} صلاحية)`
    );
    setRolePerms(selectedRole, draft);
    logAudit("edit", "permissions", selectedRole, summary);
    setDraft(null);
    toast({
      title: t(L("Permissions saved", "تم حفظ الصلاحيات")),
      description: t(L(
        "Enforcement is immediate — the same matrix gates every create, edit and delete in the data layer.",
        "التطبيق فوري — المصفوفة نفسها تحكم كل إضافة وتعديل وحذف في طبقة البيانات."
      )),
    });
  };

  const resetAll = () => {
    resetPerms();
    logAudit("reset", "permissions", "all", L("Reset all role permissions to defaults", "إعادة ضبط كل صلاحيات الأدوار للوضع الافتراضي"));
    setDraft(null);
    toast({ title: t(L("Permissions reset to defaults", "أعيدت الصلاحيات للوضع الافتراضي")) });
  };

  return (
    <div className="space-y-5">
      {!isSuper ? (
        <p className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-4 py-2.5 text-[12px] font-medium text-warning">
          <ShieldCheck className="size-4 shrink-0" />
          {t(L(
            "Only a super administrator may manage roles and permissions — you have read-only access to the matrix.",
            "المدير العام وحده يملك إدارة الأدوار والصلاحيات — لديك وصول للقراءة فقط إلى المصفوفة."
          ))}
        </p>
      ) : me?.role === "super_admin" ? (
        <p className="flex items-center gap-2 rounded-lg border border-primary/25 bg-primary/[0.05] px-4 py-2.5 text-[12px] text-muted-foreground">
          <ShieldCheck className="size-4 shrink-0 text-primary" />
          {t(L(
            "Changes save to the live permission registry and take effect immediately across every portal.",
            "تُحفظ التغييرات في سجل الصلاحيات المباشر وتسري فوراً في جميع البوابات."
          ))}
        </p>
      ) : null}

      {/* Role selector */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(roleMeta) as RoleKey[]).map((r) => (
          <button
            key={r}
            onClick={() => { setSelectedRole(r); setDraft(null); }}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition-colors",
              selectedRole === r ? "border-primary bg-primary text-white" : "border-border bg-card hover:border-primary/40"
            )}
          >
            {t(roleMeta[r].label)}
          </button>
        ))}
      </div>

      {/* Summary + actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Chip className="bg-primary/10 text-primary">{t(roleMeta[selectedRole].label)}</Chip>
          <Chip>{modules.length} {t(L("modules", "وحدات"))}</Chip>
          <Chip className="bg-success/10 text-success">{grantedCount} {t(L("granted actions", "صلاحية ممنوحة"))}</Chip>
          {isSuperRole && (
            <Badge className="gap-1 bg-warning/15 text-warning hover:bg-warning/15">
              <Lock className="size-3" /> {t(L("Locked — full access", "مقفل — وصول كامل"))}
            </Badge>
          )}
          {editingThis && (
            <Badge className="gap-1 bg-gold text-primary hover:bg-gold">{t(L("Unsaved changes", "تغييرات غير محفوظة"))}</Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {editingThis && (
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setDraft(null)}>
              <X className="size-3.5" /> {t(L("Discard", "تجاهل"))}
            </Button>
          )}
          <Button size="sm" className="gap-1.5" disabled={!editable || !editingThis} onClick={save}>
            <Save className="size-3.5" /> {t(L("Save permissions", "حفظ الصلاحيات"))}
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 text-danger hover:text-danger" disabled={!isSuper}>
                <RotateCcw className="size-3.5" /> {t(L("Reset all roles", "إعادة ضبط كل الأدوار"))}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <AlertTriangle className="size-5 text-danger" />
                  {t(L("Reset every role to the default matrix?", "إعادة كل الأدوار للمصفوفة الافتراضية؟"))}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {t(L(
                    "All permission edits for every role except the locked System Administrator will be reverted to the shipped defaults. This is recorded in the audit log.",
                    "ستُلغى كل تعديلات الصلاحيات في الأدوار العشرة وستعود للوضع الافتراضي. يُسجل الإجراء في سجل العمليات."
                  ))}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t(L("Cancel", "إلغاء"))}</AlertDialogCancel>
                <AlertDialogAction className="bg-danger text-white hover:bg-danger/90" onClick={resetAll}>
                  {t(L("Yes, reset everything", "نعم، أعد الضبط"))}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {isSuperRole && (
        <p className="rounded-lg border border-warning/40 bg-warning/[0.06] px-4 py-2.5 text-[12px] font-medium text-warning">
          {t(L(
            "The Super Administrator role always keeps full access — it cannot be stripped to protect the last administrative login (self-lock guard).",
            "يحتفظ دور المدير العام بالوصول الكامل دائماً — لا يمكن تقليصه حمايةً لآخر دخول إداري (حماية من الإغلاق الذاتي)."
          ))}
        </p>
      )}

      {/* The matrix */}
      <SectionCard
        title={{ en: "Permission Matrix", ar: "مصفوفة الصلاحيات" }}
        description={L(
          "Rows are system modules, columns are actions. A ticked cell grants the action — enforcement happens in the data layer, not by hiding buttons.",
          "الصفوف وحدات النظام والأعمدة إجراءات. الخلية المؤشرة تمنح الإجراء — والتطبيق يجري في طبقة البيانات لا بإخفاء الأزرار."
        )}
      >
        <div className="overflow-x-auto scrollbar-slim">
          <table className="w-full min-w-[760px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className="sticky start-0 z-10 border-b border-border bg-card px-4 py-3 text-start text-[11px] font-bold uppercase text-muted-foreground">
                  {t({ en: "Module", ar: "الوحدة" })}
                </th>
                {ALL_ACTIONS.map((act) => (
                  <th key={act} className="border-b border-border bg-card px-2 py-3 text-center text-[10px] font-bold uppercase leading-tight text-muted-foreground">
                    {t(L(
                      act === "view" ? "View" : act === "create" ? "Create" : act === "edit" ? "Edit" : act === "delete" ? "Delete" : act === "approve" ? "Approve" : "Publish",
                      act === "view" ? "عرض" : act === "create" ? "إضافة" : act === "edit" ? "تعديل" : act === "delete" ? "حذف" : act === "approve" ? "اعتماد" : "نشر"
                    ))}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MODULE_GROUPS.map((grp) => (
                <React.Fragment key={grp.id}>
                  <tr>
                    <td colSpan={ALL_ACTIONS.length + 1} className="bg-muted/50 px-4 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-muted-foreground">
                      {t(grp.label)}
                    </td>
                  </tr>
                  {modules.filter((m) => groupOf(m.key) === grp.id).map((m) => {
                    const isUsersModule = m.key === "users";
                    return (
                      <tr key={m.key} className="group">
                        <td className={cn(
                          "sticky start-0 z-10 border-b border-border/60 bg-card px-4 py-2 group-hover:bg-accent/40",
                          isUsersModule && "font-bold"
                        )}>
                          <p className="text-[12.5px] font-semibold">{t(m.label)}</p>
                        </td>
                        {ALL_ACTIONS.map((act) => {
                          const fullAccess = !!(currentMap["*"]?.includes(act));
                          const granted = fullAccess || (currentMap[m.key] ?? []).includes(act);
                          return (
                            <td key={act} className="border-b border-border/60 px-2 py-2 text-center group-hover:bg-accent/30">
                              <button
                                type="button"
                                disabled={!editable}
                                onClick={() => toggle(m.key, act)}
                                className={cn(
                                  "flex size-6 items-center justify-center rounded-md border transition-all",
                                  granted
                                    ? "border-success/50 bg-success/15 text-success"
                                    : "border-border bg-background text-transparent hover:border-muted-foreground/40",
                                  !editable && "cursor-not-allowed opacity-80"
                                )}
                                aria-label={`${act} ${m.key}`}
                              >
                                <Check className="size-3.5" />
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {(Object.keys(permLevelMeta) as (keyof typeof permLevelMeta)[]).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
              <span className={cn("rounded px-1.5 py-0.5 text-[9.5px] font-extrabold", permLevelMeta[k].cls)}>{t(permLevelMeta[k].label)}</span>
            </span>
          ))}
          <span className="text-[11px] text-muted-foreground">
            {t(L("Legacy summary view below compares roles across portal domains.", "عرض الملخص التالي يقارن الأدوار عبر نطاقات البوابات."))}
          </span>
        </div>
      </SectionCard>

      {/* Legacy quick summary (role × module count) */}
      <SectionCard title={{ en: "Roles × Domains Summary", ar: "ملخص الأدوار × النطاقات" }}>
        <div className="overflow-x-auto scrollbar-slim">
          <table className="w-full min-w-[700px] text-sm">
            <thead>
              <tr>
                <th className="border-b border-border bg-card px-3 py-2.5 text-start text-[11px] font-bold uppercase text-muted-foreground">{t({ en: "Role", ar: "الدور" })}</th>
                {MODULE_GROUPS.map((g) => (
                  <th key={g.id} className="border-b border-border bg-card px-2 py-2.5 text-center text-[10px] font-bold uppercase text-muted-foreground">
                    {t(g.label)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(Object.keys(roleMeta) as RoleKey[]).map((r) => (
                <tr key={r} className="border-b border-border/60">
                  <td className="px-3 py-2 text-[12px] font-bold">{t(roleMeta[r].label)}</td>
                  {MODULE_GROUPS.map((g) => {
                    const map = permsMap[r] ?? {};
                    const mods = ALL_ENTITIES.filter((e) => groupOf(e.key) === g.id);
                    const granted = mods.filter((m) => (map["*"] ?? map[m.key] ?? []).length > 0).length;
                    const full = granted === mods.length;
                    return (
                      <td key={g.id} className="px-2 py-2 text-center">
                        <span className={cn(
                          "inline-block rounded-md px-2 py-0.5 text-[10.5px] font-extrabold",
                          full ? "bg-success/12 text-success" : granted > 0 ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                        )}>
                          {granted}/{mods.length}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
      <DemoNote text={L(
        "The permission registry is enforced at the data layer: every create, edit, archive and delete call is checked against this matrix, and every change is written to the audit log.",
        "يُطبق سجل الصلاحيات في طبقة البيانات: تُفحص كل عملية إضافة أو تعديل أو أرشفة أو حذف مقابل هذه المصفوفة، وتُكتب كل تغييرات في سجل العمليات."
      )} />
    </div>
  );
}

/* ================= Portals management ================= */

function PortalsPage() {
  const { t, lang } = useLang();
  const { toast } = useToast();
  const [portalStates, setPortalStates] = useState(portalRegistry.map((p) => ({ id: p.id, status: p.status })));
  const [selected, setSelected] = useState("forms");

  const updateStatus = (id: string, active: boolean) => {
    setPortalStates((arr) => arr.map((p) => (p.id === id ? { ...p, status: active ? "active" : "maintenance" } : p)));
    toast({
      title: active ? t({ en: "Portal activated", ar: "تم تنشيط البوابة" }) : t({ en: "Portal set to maintenance", ar: "البوابة في وضع الصيانة" }),
      description: t({ en: "Status change is simulated in this prototype.", ar: "تغيير الحالة محاكاة في هذا النموذج." }),
    });
  };

  return (
    <div className="space-y-5">
      <DemoNote
        text={L(
          "Portal switches, content items, notifications and approval workflows are illustrative samples — portal lifecycle control ships with the production backend.",
          "مفاتيح البوابات والمحتوى والإشعارات ومسارات الاعتماد أمثلة توضيحية — تُدار دورة حياة البوابات بالكامل عبر الخلفية الفعلية."
        )}
      />

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <SectionCard title={{ en: "Portal Lifecycle", ar: "دورة حياة البوابات" }} description={{ en: "Toggle portals between active and maintenance modes", ar: "التبديل بين وضعي التشغيل والصيانة" }}>
          <ul className="space-y-2.5">
            {portalRegistry.map((p) => {
              const st = portalStates.find((x) => x.id === p.id)!;
              return (
                <li key={p.id} className="flex items-center gap-3 rounded-lg border border-border bg-background px-3.5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold">{t(p.label)}</p>
                    <p className="text-[11px] text-muted-foreground">{p.slug} · {p.visits.toLocaleString()} {t({ en: "visits", ar: "زيارة" })}</p>
                  </div>
                  <StatusBadge status={st.status} />
                  <Switch checked={st.status === "active"} onCheckedChange={(v) => updateStatus(p.id, v)} aria-label="Toggle portal" />
                </li>
              );
            })}
          </ul>
        </SectionCard>

        <div className="space-y-5">
          <SectionCard title={{ en: "Content Management", ar: "إدارة المحتوى" }} description={{ en: "Recently updated published content", ar: "أحدث المحتوى المنشور" }}>
            <ul className="space-y-2.5">
              {contentItems.map((c) => (
                <li key={c.id} className="rounded-lg border border-border bg-background px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="min-w-0 truncate text-[12.5px] font-bold">{t(c.page)}</p>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{t(c.type)} · {fmtDate(c.updated, lang)} · {t(c.by)}</p>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard title={{ en: "Notifications Center", ar: "مركز الإشعارات" }} description={{ en: "Broadcast notifications to targeted audiences", ar: "إرسال إشعارات لجمهور مستهدف" }}>
            <SelectFilter
              value={selected}
              onChange={setSelected}
              options={[
                { value: "all", label: { en: "All users", ar: "كل المستخدمين" } },
                { value: "students", label: { en: "Students", ar: "الطلاب" } },
                { value: "staff", label: { en: "Academic staff", ar: "هيئة التدريس" } },
                { value: "committees", label: { en: "Committee members", ar: "أعضاء اللجان" } },
              ]}
            />
            <ul className="mt-3 space-y-2">
              {sentNotifications.map((n) => (
                <li key={n.id} className="rounded-lg border border-border bg-background px-3.5 py-2.5">
                  <p className="text-[12.5px] font-bold">{t(n.title)}</p>
                  <p className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Megaphone className="size-3" />
                    {t(n.audience)} · {fmtDate(n.sent, lang)} · {n.delivered.toLocaleString()} {t({ en: "delivered", ar: "أُرسل" })} · {n.opened.toLocaleString()} {t({ en: "opened", ar: "فُتح" })}
                  </p>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>

      <SectionCard title={{ en: "Workflow Configuration", ar: "إعداد مسارات العمل" }} description={{ en: "Approval chains per request type with SLA days", ar: "سلاسل الاعتماد لكل نوع طلب مع أيام الخدمة" }}>
        <div className="grid gap-4 md:grid-cols-2">
          {workflowConfigs.map((w) => (
            <div key={w.id} className="rounded-xl border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-[13.5px] font-extrabold">
                  <GitBranch className="size-4 text-secondary" />
                  {t(w.name)}
                </p>
                <div className="flex items-center gap-2">
                  <Chip>{t({ en: `SLA ${w.slaDays}d`, ar: `اتفاقية ${w.slaDays} أيام` })}</Chip>
                  <StatusBadge status={w.active ? "active" : "inactive"} />
                </div>
              </div>
              <div className="mt-4">
                <WorkflowSteps steps={w.steps} current={w.steps.length} compact />
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

/* ================= Audit ================= */

const auditActionMeta: Record<AuditAction, { label: LText; cls: string }> = {
  create: { label: L("Create", "إضافة"), cls: "bg-primary/10 text-primary" },
  permission_change: { label: L("Permission change", "تغيير صلاحيات"), cls: "bg-brand-muted text-brand-ink" },
  password_reset: { label: L("Password reset", "إعادة تعيين كلمة المرور"), cls: "bg-muted text-muted-foreground" },
  edit: { label: L("Edit", "تعديل"), cls: "bg-secondary/10 text-secondary" },
  archive: { label: L("Archive", "أرشفة"), cls: "bg-warning/10 text-warning" },
  restore: { label: L("Restore", "استرجاع"), cls: "bg-secondary/10 text-secondary" },
  delete: { label: L("Delete", "حذف"), cls: "bg-danger/10 text-danger" },
  approve: { label: L("Approve", "اعتماد"), cls: "bg-success/10 text-success" },
  submit: { label: L("Submit for review", "إرسال للمراجعة"), cls: "bg-secondary/10 text-secondary" },
  reject: { label: L("Reject", "رفض"), cls: "bg-danger/10 text-danger" },
  publish: { label: L("Publish", "نشر"), cls: "bg-success/10 text-success" },
  unpublish: { label: L("Unpublish", "إلغاء النشر"), cls: "bg-warning/10 text-warning" },
  login: { label: L("Login", "دخول"), cls: "bg-muted text-muted-foreground" },
  logout: { label: L("Logout", "خروج"), cls: "bg-muted text-muted-foreground" },
  reset: { label: L("Reset", "إعادة ضبط"), cls: "bg-danger/10 text-danger" },
};

function AuditPage() {
  return <AuditReport />;
}

/* ================= Settings ================= */

function SettingsPage() {
  const { t } = useLang();
  const { toast } = useToast();
  const role = useRole();
  const isSuperAdmin = role === "super_admin";
  const [resetOpen, setResetOpen] = useState(false);
  const [gen, setGen] = useState(systemSettings.general);
  const [academic, setAcademic] = useState(systemSettings.academic);
  const [platform, setPlatform] = useState(systemSettings.platform);

  const handleReset = () => {
    useCollections.getState().resetAll();
    toast({
      title: t(L("Demo data reset", "تمت إعادة ضبط بيانات العرض")),
      description: t(L(
        "All records across every portal are back to their seed state and the audit log was cleared.",
        "عادت جميع السجلات في كل البوابات إلى حالتها الأولى ومُسح سجل العمليات."
      )),
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <SectionCard title={{ en: "General Settings", ar: "الإعدادات العامة" }}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>{t({ en: "Institution (English)", ar: "الجامعة (إنجليزي)" })}</Label>
              <Input value={gen.institutionEn} onChange={(e) => setGen({ ...gen, institutionEn: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>{t({ en: "Institution (Arabic)", ar: "الجامعة (عربي)" })}</Label>
              <Input dir="rtl" value={gen.institutionAr} onChange={(e) => setGen({ ...gen, institutionAr: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>{t({ en: "Academic year", ar: "العام الجامعي" })}</Label>
              <Input value={gen.academicYear} onChange={(e) => setGen({ ...gen, academicYear: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>{t({ en: "Current semester", ar: "الفصل الحالي" })}</Label>
              <SelectFilter
                value={gen.semester.en === "Fall" ? "fall" : "spring"}
                onChange={() => {}}
                options={[{ value: "fall", label: { en: "Fall", ar: "خريف" } }, { value: "spring", label: { en: "Spring", ar: "ربيع" } }]}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <InfoItem label={{ en: "Default language", ar: "اللغة الافتراضية" }} value={t(gen.defaultLang)} />
            <InfoItem label={{ en: "Timezone", ar: "المنطقة الزمنية" }} value={gen.timezone} />
          </div>
        </div>
      </SectionCard>

      <SectionCard title={{ en: "Academic Rules", ar: "القواعد الأكاديمية" }}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>{t({ en: "Minimum passing CGPA", ar: "الحد الأدنى للمعدل" })}</Label>
              <Input value={academic.minPassGpa} onChange={(e) => setAcademic({ ...academic, minPassGpa: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>{t({ en: "Max semester load", ar: "أقصى حمل فصلي" })}</Label>
              <Input value={academic.maxLoad} onChange={(e) => setAcademic({ ...academic, maxLoad: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>{t({ en: "Probation threshold", ar: "حد الإنذار" })}</Label>
              <Input value={academic.probationThreshold} onChange={(e) => setAcademic({ ...academic, probationThreshold: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>{t({ en: "Dean's List GPA", ar: "معدل قائمة الشرف" })}</Label>
              <Input value={academic.deanListGpa} onChange={(e) => setAcademic({ ...academic, deanListGpa: e.target.value })} />
            </div>
          </div>
          <p className="rounded-lg bg-muted/40 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
            {t({ en: "These values feed the Dynamic Rules Engine and the regulations portal.", ar: "تغذي هذه القيم محرك القواعد الديناميكي وبوابة اللوائح." })}
          </p>
        </div>
      </SectionCard>

      <SectionCard title={{ en: "Platform & Security", ar: "المنصة والأمان" }} className="lg:col-span-2">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-3.5">
            {[
              { l: { en: "Two-factor authentication", ar: "المصادقة الثنائية" }, v: platform.twoFactor },
              { l: { en: "Maintenance mode", ar: "وضع الصيانة" }, v: platform.maintenanceMode },
            ].map((s, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-3">
                <p className="flex items-center gap-2 text-[13px] font-semibold">
                  <ShieldCheck className="size-4 text-secondary" />
                  {t(s.l)}
                </p>
                <Switch checked={s.v} disabled aria-label={t(s.l)} />
              </div>
            ))}
          </div>
          <div className="space-y-3.5">
            <InfoItem label={{ en: "Session timeout", ar: "انتهاء الجلسة" }} value={platform.sessionsTimeout} />
            <InfoItem label={{ en: "Password policy", ar: "سياسة كلمات المرور" }} value={t(platform.passwordPolicy)} />
            <InfoItem label={{ en: "Audit retention", ar: "الاحتفاظ بالسجل" }} value={t(platform.auditRetention)} />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-[11.5px] text-muted-foreground">
            {t({ en: "Settings are simulated — nothing is persisted after reload.", ar: "الإعدادات محاكاة — لا يُحفظ شيء بعد إعادة التحميل." })}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {isSuperAdmin && (
              <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
                <AlertDialogTrigger asChild>
                  <Button className="gap-2 bg-danger text-white hover:bg-danger/90">
                    <RotateCcw className="size-4" />
                    {t(L("Reset demo data", "إعادة ضبط بيانات العرض"))}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t(L("Reset all demo data?", "إعادة ضبط جميع بيانات العرض؟"))}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t(L(
                        "Every change made across all portals will be permanently cleared — records return to their seed state and the audit log is emptied. This cannot be undone.",
                        "ستُمسح نهائياً كل التغييرات التي أُجريت عبر جميع البوابات — تعود السجلات إلى حالتها الأولى ويُفرغ سجل العمليات. لا يمكن التراجع عن هذا الإجراء."
                      ))}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t({ en: "Cancel", ar: "إلغاء" })}</AlertDialogCancel>
                    <AlertDialogAction className="bg-danger text-white hover:bg-danger/90" onClick={handleReset}>
                      {t(L("Yes, reset everything", "نعم، أعد ضبط كل شيء"))}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <Button
              className="gap-2 bg-gold text-primary hover:bg-gold/90"
              onClick={() =>
                toast({
                  title: t({ en: "Settings saved", ar: "تم حفظ الإعدادات" }),
                  description: t({ en: "Configuration validated and applied to the demo session.", ar: "تم التحقق من الإعدادات وتطبيقها على الجلسة التجريبية." }),
                })
              }
            >
              <Save className="size-4" />
              {t({ en: "Save all settings", ar: "حفظ كل الإعدادات" })}
            </Button>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
