"use client";

/* ============================================================================
 * User management (V3.1 requirement 5)
 *   view / search / filter accounts, invite, activate / deactivate,
 *   assign multiple roles with department scope and optional expiry,
 *   choose the primary role, set the department, send password recovery,
 *   show last sign-in when Supabase Auth provides it.
 *
 * LIVE: every change is a server action executed with the administrator's
 * own session; PostgreSQL RLS and guards decide and the audit log records it
 * (see src/server/actions/users.ts). DEMO: the same rules are applied to the
 * sample accounts in this browser and the changes are written to the demo
 * audit trail.
 * ==========================================================================*/

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  KeyRound, Loader2, MailPlus, Search, ShieldAlert, ShieldCheck, Star, Trash2, UserCheck, UserCog, UserX,
} from "lucide-react";
import { useLang, L, fmtDateTime, type LText } from "@/lib/i18n";
import { DATA_MODE } from "@/lib/config";
import { canAct, canManageSecurity, useCurrentUser, useRole } from "@/lib/rbac";
import { ROLES, type RoleKey } from "@/lib/permissions/matrix";
import { DEPARTMENTS } from "@/content/institution";
import { departmentName, roleLabel } from "@/lib/workspace-label";
import { useCollection, useCollections } from "@/lib/collections";
import {
  assignRole, inviteUserAccount, listUserDirectory, makePrimaryRole, revokeRole, sendPasswordRecovery, setAccountActive, setAccountDepartment,
  type DirectoryRole, type DirectoryUser, type UserActionResult,
} from "@/server/actions/users";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

const isLive = false;

/** Department-scoped roles ask for a department when assigned. */
const DEPT_SCOPED = new Set<RoleKey>(["dept_head", "program_coordinator", "quality_member", "staff", "student"]);

type Account = DirectoryUser;

/* ---------- Demo adapter (sample accounts in this browser) ---------- */

function demoDept(id: string | null | undefined): string | null {
  if (!id) return null;
  return id.startsWith("dept-") ? id.slice(5) : id;
}

function useDemoAccounts(): Account[] {
  const { all } = useCollection("users");
  return useMemo(() => (all as any[]).filter((u) => !u.archived).map((u) => ({
    id: u.id, email: u.email, full_name_en: u.name?.en ?? u.email, full_name_ar: u.name?.ar ?? "",
    department_id: u.departmentId ?? null, is_active: u.status === "active",
    roles: (u.roles as DirectoryRole[] | undefined) ?? (u.role ? [{ id: `${u.id}-r0`, role: u.role, department_id: u.departmentId ?? null, is_primary: true, expires_at: null }] : []),
    last_sign_in_at: u.lastLogin ? `${u.lastLogin}T09:00:00.000Z` : null, created_at: u.createdAt ?? "2026-01-01T00:00:00.000Z",
  })), [all]);
}

/* ---------- Component ---------- */

export function UserManagement() {
  const { t, lang } = useLang();
  const role = useRole();
  const me = useCurrentUser();
  const canEdit = canAct(role, "edit", "users") || canManageSecurity(role);
  const canPrivileged = canManageSecurity(role);
  const isSuper = role === "super_admin";

  const demoAccounts = useDemoAccounts();
  const [liveAccounts, setLiveAccounts] = useState<Account[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (!isLive) return;
    const res = await listUserDirectory();
    if (res.ok) { setLiveAccounts(res.users); setLoadError(null); } else setLoadError(res.error);
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  const accounts = isLive ? liveAccounts : demoAccounts;

  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);

  const filtered = (accounts ?? []).filter((a) => {
    const text = `${a.full_name_en ?? ""} ${a.full_name_ar ?? ""} ${a.email}`.toLowerCase();
    if (q && !text.includes(q.toLowerCase())) return false;
    if (roleFilter === "_none" && a.roles.length) return false;
    if (roleFilter && roleFilter !== "_none" && !a.roles.some((r) => r.role === roleFilter)) return false;
    if (statusFilter === "active" && !a.is_active) return false;
    if (statusFilter === "inactive" && a.is_active) return false;
    return true;
  });
  const selected = (accounts ?? []).find((a) => a.id === selectedId) ?? null;

  const stats = {
    total: accounts?.length ?? 0,
    active: accounts?.filter((a) => a.is_active).length ?? 0,
    noRole: accounts?.filter((a) => a.roles.length === 0).length ?? 0,
    privileged: accounts?.filter((a) => a.roles.some((r) => ROLES.find((x) => x.key === r.role)?.privileged)).length ?? 0,
  };

  /* ----- mutations (live: server actions; demo: local store with the same rules) ----- */
  const update = useCollections((s) => s.update);
  const create = useCollections((s) => s.create);
  const logAudit = useCollections((s) => s.logAudit);

  const demoGuard = (target: Account, roleKey?: string): LText | null => {
    if (me && target.id === me.id) return L("You cannot change your own account or roles.", "لا يمكنك تعديل حسابك أو أدوارك بنفسك.");
    if (roleKey === "super_admin" && !isSuper) return L("Only a system administrator can grant the system administrator role.", "مدير النظام وحده يمكنه منح دور مدير النظام.");
    if (roleKey && ROLES.find((r) => r.key === roleKey)?.privileged && !canPrivileged) {
      return L("Privileged roles can only be granted by security administrators.", "الأدوار ذات الامتيازات لا يمنحها إلا مسؤولو الأمان.");
    }
    if (!canEdit) return L("You do not have permission to manage accounts.", "لا تملك صلاحية إدارة الحسابات.");
    return null;
  };

  const report = (res: UserActionResult | { ok: false; error: string }, okMsg: LText) => {
    if (res.ok) {
      toast({ title: t(okMsg), description: "warning" in res && res.warning ? res.warning : undefined });
      return true;
    }
    toast({ variant: "destructive", title: t(L("Refused", "تم الرفض")), description: res.error });
    return false;
  };

  const demoWriteRoles = (target: Account, roles: DirectoryRole[], summary: LText) => {
    const primary = roles.find((r) => r.is_primary) ?? roles[0];
    update("users", target.id, { roles, role: primary?.role ?? null }, summary, "permission_change");
  };

  const actions = {
    async setActive(target: Account, active: boolean) {
      if (isLive) { if (report(await setAccountActive(target.id, active), active ? L("Account activated", "تم تفعيل الحساب") : L("Account deactivated — sessions revoked", "تم إيقاف الحساب — أُلغيت الجلسات"))) await reload(); return; }
      const g = demoGuard(target);
      if (g) return report({ ok: false, error: t(g) }, L("", ""));
      if (target.roles.some((r) => ROLES.find((x) => x.key === r.role)?.privileged) && !canPrivileged) {
        return report({ ok: false, error: t(L("Deactivating a privileged role holder requires security administration rights.", "إيقاف حامل دور ذي امتيازات يتطلب صلاحيات إدارة الأمان.")) }, L("", ""));
      }
      update("users", target.id, { status: active ? "active" : "inactive" }, L(`${active ? "Activated" : "Deactivated"} ${target.email}`, `${active ? "تفعيل" : "إيقاف"} ${target.email}`), "permission_change");
      report({ ok: true }, active ? L("Account activated", "تم تفعيل الحساب") : L("Account deactivated", "تم إيقاف الحساب"));
    },
    async assign(target: Account, roleKey: RoleKey, dept: string | null, expires: string | null) {
      if (isLive) { if (report(await assignRole({ profileId: target.id, role: roleKey, departmentId: dept, expiresAt: expires }), L("Role assigned", "تم إسناد الدور"))) await reload(); return; }
      const g = demoGuard(target, roleKey);
      if (g) return report({ ok: false, error: t(g) }, L("", ""));
      if (target.roles.some((r) => r.role === roleKey && (r.department_id ?? null) === dept)) {
        return report({ ok: false, error: t(L("This role is already assigned for that department.", "هذا الدور مُسند بالفعل لهذا القسم.")) }, L("", ""));
      }
      const roles = [...target.roles, { id: `${target.id}-${Date.now().toString(36)}`, role: roleKey, department_id: dept, is_primary: target.roles.length === 0, expires_at: expires }];
      demoWriteRoles(target, roles, L(`Granted ${roleKey} to ${target.email}`, `منح ${roleKey} إلى ${target.email}`));
      report({ ok: true }, L("Role assigned", "تم إسناد الدور"));
    },
    async revoke(target: Account, a: DirectoryRole) {
      if (isLive) { if (report(await revokeRole(a.id), L("Role revoked — effective immediately", "تم سحب الدور — نافذ فوراً"))) await reload(); return; }
      const g = demoGuard(target, a.role);
      if (g) return report({ ok: false, error: t(g) }, L("", ""));
      const rest = target.roles.filter((r) => r.id !== a.id);
      if (a.is_primary && rest.length) rest[0] = { ...rest[0], is_primary: true };
      demoWriteRoles(target, rest, L(`Revoked ${a.role} from ${target.email}`, `سحب ${a.role} من ${target.email}`));
      report({ ok: true }, L("Role revoked", "تم سحب الدور"));
    },
    async primary(target: Account, a: DirectoryRole) {
      if (isLive) { if (report(await makePrimaryRole(a.id), L("Primary role changed", "تم تغيير الدور الأساسي"))) await reload(); return; }
      const g = demoGuard(target, a.role);
      if (g) return report({ ok: false, error: t(g) }, L("", ""));
      demoWriteRoles(target, target.roles.map((r) => ({ ...r, is_primary: r.id === a.id })), L(`Primary role of ${target.email} → ${a.role}`, `الدور الأساسي لـ ${target.email} ← ${a.role}`));
      report({ ok: true }, L("Primary role changed", "تم تغيير الدور الأساسي"));
    },
    async department(target: Account, dept: string | null) {
      if (isLive) { if (report(await setAccountDepartment(target.id, dept), L("Department updated", "تم تحديث القسم"))) await reload(); return; }
      const g = demoGuard(target);
      if (g) return report({ ok: false, error: t(g) }, L("", ""));
      update("users", target.id, { departmentId: dept }, L(`Department of ${target.email} → ${dept ?? "none"}`, `قسم ${target.email} ← ${dept ?? "بدون"}`));
      report({ ok: true }, L("Department updated", "تم تحديث القسم"));
    },
    async recovery(target: Account) {
      if (isLive) { report(await sendPasswordRecovery(target.id), L("Password-recovery e-mail sent", "تم إرسال رابط استعادة كلمة المرور")); return; }
      logAudit("password_reset", "users", target.id, L(`Recovery e-mail requested for ${target.email} (demo: not sent)`, `طلب استعادة كلمة مرور لـ ${target.email} (تجريبي: لم يُرسل)`));
      report({ ok: true }, L("Demo mode: no e-mail is sent (logged only)", "الوضع التجريبي: لا يُرسل بريد (تسجيل فقط)"));
    },
    async invite(v: { email: string; nameEn: string; nameAr: string; dept: string | null; role: RoleKey | null; roleDept: string | null }) {
      if (isLive) {
        const ok = report(await inviteUserAccount({ email: v.email, nameEn: v.nameEn, nameAr: v.nameAr, departmentId: v.dept, role: v.role, roleDepartmentId: v.roleDept }), L("Invitation sent", "تم إرسال الدعوة"));
        if (ok) { await reload(); setInviteOpen(false); }
        return;
      }
      if (v.role && ROLES.find((r) => r.key === v.role)?.privileged && !canPrivileged) {
        return report({ ok: false, error: t(L("Privileged roles can only be granted by security administrators.", "الأدوار ذات الامتيازات لا يمنحها إلا مسؤولو الأمان.")) }, L("", ""));
      }
      const res = create("users", {
        name: { en: v.nameEn, ar: v.nameAr || v.nameEn }, email: v.email, departmentId: v.dept, status: "active",
        role: v.role, roles: v.role ? [{ id: `inv-${Date.now().toString(36)}`, role: v.role, department_id: v.roleDept, is_primary: true, expires_at: null }] : [],
      }, L(`Invited ${v.email}`, `دعوة ${v.email}`));
      if (res.ok) { report({ ok: true }, L("Demo mode: account created (no e-mail sent)", "الوضع التجريبي: أُنشئ الحساب (لم يُرسل بريد)")); setInviteOpen(false); }
    },
  };

  return (
    <div className="space-y-5" data-testid="user-management">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { l: L("Accounts", "الحسابات"), v: stats.total },
          { l: L("Active", "نشطة"), v: stats.active },
          { l: L("Without a role", "بلا دور"), v: stats.noRole, alert: stats.noRole > 0 },
          { l: L("Privileged role holders", "حاملو أدوار ذات امتيازات"), v: stats.privileged },
        ].map((s) => (
          <div key={s.l.en} className={cn("rounded-lg border bg-card px-4 py-3", s.alert ? "border-cta/40" : "border-border")}>
            <p className="text-2xl font-semibold tabular-nums text-brand-ink">{accounts ? s.v : "—"}</p>
            <p className="mt-0.5 text-[12px] font-semibold text-muted-foreground">{t(s.l)}</p>
          </div>
        ))}
      </div>

      {!canEdit && (
        <p className="flex items-center gap-2 rounded-lg border border-border bg-brand-soft px-4 py-2.5 text-[13px] text-ink-soft">
          <ShieldCheck className="size-4 shrink-0 text-brand" aria-hidden />
          {t(L("Read-only: your role may view accounts but not change them.", "للقراءة فقط: يمكن لدورك عرض الحسابات دون تعديلها."))}
        </p>
      )}

      <section className="rounded-lg border border-border bg-card">
        <header className="flex flex-col gap-3 border-b border-border px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-brand-ink">{t(L("Accounts & role assignments", "الحسابات وإسناد الأدوار"))}</h2>
            <p className="text-[12.5px] text-muted-foreground">
              {t(L("Every change is checked by the database and recorded in the audit log.", "كل تغيير تتحقق منه قاعدة البيانات ويُسجَّل في سجل التدقيق."))}
            </p>
          </div>
          {canEdit && (
            <button type="button" onClick={() => setInviteOpen(true)} data-testid="invite-user"
              className="inline-flex items-center gap-2 self-start rounded-md bg-brand px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-brand-hover">
              <MailPlus className="size-4" aria-hidden /> {t(L("Invite user", "دعوة مستخدم"))}
            </button>
          )}
        </header>

        <div className="flex flex-col gap-2 border-b border-border px-5 py-3 md:flex-row md:items-center">
          <label className="relative flex-1">
            <span className="sr-only">{t(L("Search accounts", "البحث في الحسابات"))}</span>
            <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(L("Search by name or e-mail", "ابحث بالاسم أو البريد"))}
              className="h-9 w-full rounded-md border border-input bg-white pe-3 ps-8 text-[13.5px] outline-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20" data-testid="user-search" />
          </label>
          <select aria-label={t(L("Filter by role", "تصفية حسب الدور"))} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="h-9 rounded-md border border-input bg-white px-2 text-[13.5px]">
            <option value="">{t(L("All roles", "كل الأدوار"))}</option>
            <option value="_none">{t(L("No role assigned", "بلا دور"))}</option>
            {ROLES.map((r) => <option key={r.key} value={r.key}>{lang === "ar" ? r.ar : r.en}</option>)}
          </select>
          <select aria-label={t(L("Filter by status", "تصفية حسب الحالة"))} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 rounded-md border border-input bg-white px-2 text-[13.5px]">
            <option value="">{t(L("All statuses", "كل الحالات"))}</option>
            <option value="active">{t(L("Active", "نشط"))}</option>
            <option value="inactive">{t(L("Deactivated", "موقوف"))}</option>
          </select>
        </div>

        {loadError && <p role="alert" className="px-5 py-4 text-[13px] text-danger">{loadError}</p>}
        {!accounts && !loadError && <p className="flex items-center gap-2 px-5 py-6 text-[13px] text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden /> {t(L("Loading accounts…", "جارٍ تحميل الحسابات…"))}</p>}

        {accounts && (
          <div className="relative overflow-x-auto" /* relative keeps sr-only text inside the scroll box */>
            <table className="w-full min-w-[760px] text-[13.5px]">
              <thead className="bg-brand-soft text-start text-[12px] uppercase tracking-wide text-ink-soft">
                <tr>
                  <th scope="col" className="px-5 py-2.5 text-start font-semibold">{t(L("User", "المستخدم"))}</th>
                  <th scope="col" className="px-3 py-2.5 text-start font-semibold">{t(L("Roles", "الأدوار"))}</th>
                  <th scope="col" className="px-3 py-2.5 text-start font-semibold">{t(L("Department", "القسم"))}</th>
                  <th scope="col" className="px-3 py-2.5 text-start font-semibold">{t(L("Status", "الحالة"))}</th>
                  <th scope="col" className="px-3 py-2.5 text-start font-semibold">{t(L("Last sign-in", "آخر دخول"))}</th>
                  <th scope="col" className="px-5 py-2.5"><span className="sr-only">{t(L("Actions", "إجراءات"))}</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((a) => (
                  <tr key={a.id} data-user={a.email}>
                    <td className="px-5 py-3">
                      <span className="block font-semibold text-ink">{lang === "ar" ? a.full_name_ar || a.full_name_en : a.full_name_en}</span>
                      <span className="block text-[12px] text-muted-foreground" dir="ltr">{a.email}</span>
                    </td>
                    <td className="px-3 py-3">
                      {a.roles.length === 0 ? (
                        <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-cta"><ShieldAlert className="size-3.5" aria-hidden />{t(L("No role", "بلا دور"))}</span>
                      ) : (
                        <span className="flex flex-wrap gap-1">
                          {a.roles.map((r) => (
                            <span key={r.id} className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11.5px] font-semibold",
                              ROLES.find((x) => x.key === r.role)?.privileged ? "border-brand/40 bg-brand-muted text-brand-ink" : "border-border bg-white text-ink")}>
                              {r.is_primary && <Star className="size-3 fill-current text-brand" aria-label={t(L("Primary", "أساسي"))} />}
                              {roleLabel(r.role, lang)}{r.department_id ? ` · ${departmentName(r.department_id, lang)}` : ""}
                            </span>
                          ))}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-[13px]">{departmentName(a.department_id, lang) ?? "—"}</td>
                    <td className="px-3 py-3">
                      <span className={cn("inline-flex items-center gap-1 text-[12.5px] font-semibold", a.is_active ? "text-success" : "text-danger")}>
                        {a.is_active ? <UserCheck className="size-3.5" aria-hidden /> : <UserX className="size-3.5" aria-hidden />}
                        {a.is_active ? t(L("Active", "نشط")) : t(L("Deactivated", "موقوف"))}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-[12.5px] text-muted-foreground">{a.last_sign_in_at ? fmtDateTime(a.last_sign_in_at, lang) : t(L("Never", "لم يسجل الدخول"))}</td>
                    <td className="px-5 py-3 text-end">
                      <button type="button" onClick={() => setSelectedId(a.id)} data-testid={`manage-${a.email}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-[12.5px] font-semibold text-brand hover:bg-brand-soft">
                        <UserCog className="size-3.5" aria-hidden /> {canEdit ? t(L("Manage", "إدارة")) : t(L("View", "عرض"))}
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={6} className="px-5 py-8 text-center text-[13px] text-muted-foreground">{t(L("No accounts match.", "لا توجد حسابات مطابقة."))}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelectedId(null)}>
        <SheetContent side={lang === "ar" ? "left" : "right"} className="w-full overflow-y-auto sm:max-w-lg">
          {selected && (
            <AccountPanel account={selected} isSelf={!!me && me.id === selected.id} canEdit={canEdit} canPrivileged={canPrivileged} isSuper={isSuper} actions={actions} />
          )}
        </SheetContent>
      </Sheet>

      <Sheet open={inviteOpen} onOpenChange={setInviteOpen}>
        <SheetContent side={lang === "ar" ? "left" : "right"} className="w-full overflow-y-auto sm:max-w-lg">
          <InvitePanel canPrivileged={canPrivileged} isSuper={isSuper} onInvite={actions.invite} />
        </SheetContent>
      </Sheet>
    </div>
  );
}

/* ---------- Account panel ---------- */

function RoleOptions({ canPrivileged, isSuper }: { canPrivileged: boolean; isSuper: boolean }) {
  const { lang } = useLang();
  return (
    <>
      {ROLES.map((r) => {
        const blocked = (r.key === "super_admin" && !isSuper) || (r.privileged && !canPrivileged);
        return (
          <option key={r.key} value={r.key} disabled={blocked}>
            {lang === "ar" ? r.ar : r.en}{r.privileged ? (lang === "ar" ? " — ذو امتيازات" : " — privileged") : ""}{blocked ? (lang === "ar" ? " (غير مسموح لك)" : " (not permitted for you)") : ""}
          </option>
        );
      })}
    </>
  );
}

function DeptSelect({ value, onChange, label, allowNone = true }: { value: string | null; onChange: (v: string | null) => void; label: string; allowNone?: boolean }) {
  const { lang } = useLang();
  return (
    <label className="block text-[13px]">
      <span className="mb-1 block font-semibold text-brand-ink">{label}</span>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} className="h-9 w-full rounded-md border border-input bg-white px-2 text-[13.5px]">
        {allowNone && <option value="">{lang === "ar" ? "— بدون —" : "— None —"}</option>}
        {DEPARTMENTS.map((d) => {
          const id = isLive ? d.id : demoDept(d.id)!;
          return <option key={d.id} value={id}>{lang === "ar" ? d.name_ar : d.name_en}</option>;
        })}
      </select>
    </label>
  );
}

type Actions = {
  setActive: (a: Account, v: boolean) => Promise<unknown>;
  assign: (a: Account, r: RoleKey, d: string | null, e: string | null) => Promise<unknown>;
  revoke: (a: Account, r: DirectoryRole) => Promise<unknown>;
  primary: (a: Account, r: DirectoryRole) => Promise<unknown>;
  department: (a: Account, d: string | null) => Promise<unknown>;
  recovery: (a: Account) => Promise<unknown>;
};

function AccountPanel({ account: a, isSelf, canEdit, canPrivileged, isSuper, actions }: {
  account: Account; isSelf: boolean; canEdit: boolean; canPrivileged: boolean; isSuper: boolean; actions: Actions;
}) {
  const { t, lang } = useLang();
  const [busy, setBusy] = useState(false);
  const [newRole, setNewRole] = useState<RoleKey>("staff");
  const [newDept, setNewDept] = useState<string | null>(null);
  const [expires, setExpires] = useState("");
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const editable = canEdit && !isSelf;
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };

  return (
    <div className="space-y-6 p-1" data-testid="account-panel">
      <div>
        <SheetTitle className="font-display text-[1.35rem] font-semibold text-brand-ink">{lang === "ar" ? a.full_name_ar || a.full_name_en : a.full_name_en}</SheetTitle>
        <p className="text-[13px] text-muted-foreground" dir="ltr">{a.email}</p>
        <p className="mt-1 text-[12.5px] text-muted-foreground">
          {t(L("Last sign-in", "آخر دخول"))}: {a.last_sign_in_at ? fmtDateTime(a.last_sign_in_at, lang) : t(L("never", "لم يسجل الدخول"))}
        </p>
        {isSelf && (
          <p className="mt-3 rounded-md border border-border bg-brand-soft px-3 py-2 text-[12.5px] text-ink-soft">
            {t(L("This is your own account. Your roles and status can only be changed by another administrator.", "هذا حسابك. لا يغيّر أدوارك أو حالتك إلا مسؤول آخر."))}
          </p>
        )}
      </div>

      <section>
        <h3 className="text-[13.5px] font-semibold text-brand-ink">{t(L("Account status", "حالة الحساب"))}</h3>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <span className={cn("text-[13px] font-semibold", a.is_active ? "text-success" : "text-danger")}>{a.is_active ? t(L("Active", "نشط")) : t(L("Deactivated", "موقوف"))}</span>
          {editable && (a.is_active ? (
            confirmDeactivate ? (
              <span className="flex flex-wrap items-center gap-2">
                <button type="button" disabled={busy} onClick={() => run(() => actions.setActive(a, false)).then(() => setConfirmDeactivate(false))} data-testid="confirm-deactivate"
                  className="rounded-md bg-danger px-3 py-1.5 text-[12.5px] font-semibold text-white">{t(L("Confirm deactivation", "تأكيد الإيقاف"))}</button>
                <button type="button" onClick={() => setConfirmDeactivate(false)} className="text-[12.5px] text-ink-soft underline">{t(L("Cancel", "إلغاء"))}</button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirmDeactivate(true)} data-testid="deactivate"
                className="rounded-md border border-danger/40 px-3 py-1.5 text-[12.5px] font-semibold text-danger hover:bg-danger/5">{t(L("Deactivate", "إيقاف الحساب"))}</button>
            )
          ) : (
            <button type="button" disabled={busy} onClick={() => run(() => actions.setActive(a, true))}
              className="rounded-md border border-success/40 px-3 py-1.5 text-[12.5px] font-semibold text-success hover:bg-success/5">{t(L("Activate", "تفعيل"))}</button>
          ))}
        </div>
        {confirmDeactivate && (
          <p className="mt-2 text-[12.5px] text-ink-soft">{t(L("The user loses all access immediately, including open sessions.", "يفقد المستخدم كل صلاحيات الوصول فوراً، بما في ذلك الجلسات المفتوحة."))}</p>
        )}
      </section>

      <section>
        <DeptSelect label={t(L("Home department", "القسم الأساسي"))} value={a.department_id} onChange={(d) => editable && run(() => actions.department(a, d))} />
      </section>

      <section>
        <h3 className="text-[13.5px] font-semibold text-brand-ink">{t(L("Role assignments", "الأدوار المسندة"))}</h3>
        <p className="text-[12px] text-muted-foreground">{t(L("A user may hold several roles; each becomes a workspace. Department-scoped roles only cover their department.", "يمكن للمستخدم حمل عدة أدوار، ولكل دور مساحة عمل. الأدوار المقيدة بقسم تقتصر على قسمها."))}</p>
        <ul className="mt-3 space-y-2" data-testid="role-list">
          {a.roles.length === 0 && <li className="rounded-md border border-dashed border-cta/40 px-3 py-2 text-[12.5px] text-cta">{t(L("No role assigned: the user sees an access-denied page after signing in.", "لا يوجد دور: سيرى المستخدم صفحة رفض الوصول بعد الدخول."))}</li>}
          {a.roles.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2">
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink">
                  {r.is_primary && <Star className="size-3.5 fill-current text-brand" aria-hidden />}
                  {roleLabel(r.role, lang)}
                </span>
                <span className="block text-[12px] text-muted-foreground">
                  {[r.department_id ? departmentName(r.department_id, lang) : t(L("Faculty-wide", "على مستوى الكلية")),
                    r.expires_at ? t(L(`expires ${fmtDateTime(r.expires_at, "en")}`, `ينتهي ${fmtDateTime(r.expires_at, "ar")}`)) : "",
                    r.is_primary ? t(L("primary", "أساسي")) : ""].filter(Boolean).join(" · ")}
                </span>
              </span>
              {editable && (
                <span className="flex shrink-0 items-center gap-1">
                  {!r.is_primary && (
                    <button type="button" disabled={busy} onClick={() => run(() => actions.primary(a, r))} className="rounded p-1.5 text-ink-soft hover:bg-brand-soft hover:text-brand" aria-label={t(L("Make primary", "اجعله أساسياً"))} title={t(L("Make primary", "اجعله أساسياً"))}>
                      <Star className="size-4" aria-hidden />
                    </button>
                  )}
                  <button type="button" disabled={busy} onClick={() => run(() => actions.revoke(a, r))} className="rounded p-1.5 text-ink-soft hover:bg-danger/5 hover:text-danger" aria-label={t(L(`Revoke ${roleLabel(r.role, "en")}`, `سحب ${roleLabel(r.role, "ar")}`))} data-testid={`revoke-${r.role}`}>
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>

        {editable && (
          <form className="mt-4 space-y-3 rounded-md border border-border bg-brand-soft/50 p-3" data-testid="assign-role"
            onSubmit={(e) => { e.preventDefault(); void run(() => actions.assign(a, newRole, DEPT_SCOPED.has(newRole) ? newDept : null, expires ? new Date(`${expires}T23:59:59Z`).toISOString() : null)); }}>
            <label className="block text-[13px]">
              <span className="mb-1 block font-semibold text-brand-ink">{t(L("Add a role", "إضافة دور"))}</span>
              <select value={newRole} onChange={(e) => setNewRole(e.target.value as RoleKey)} className="h-9 w-full rounded-md border border-input bg-white px-2 text-[13.5px]" name="role">
                <RoleOptions canPrivileged={canPrivileged} isSuper={isSuper} />
              </select>
            </label>
            {DEPT_SCOPED.has(newRole) && <DeptSelect label={t(L("Department scope", "نطاق القسم"))} value={newDept} onChange={setNewDept} />}
            <label className="block text-[13px]">
              <span className="mb-1 block font-semibold text-brand-ink">{t(L("Expires on (optional)", "تاريخ الانتهاء (اختياري)"))}</span>
              <input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className="h-9 w-full rounded-md border border-input bg-white px-2 text-[13.5px]" />
            </label>
            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-md bg-brand px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-brand-hover disabled:opacity-70">
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}{t(L("Assign role", "إسناد الدور"))}
            </button>
            {!canPrivileged && <p className="text-[12px] text-muted-foreground">{t(L("Privileged roles (Dean, Vice Dean, Faculty Administrator, Quality Manager, System Administrator) can only be granted by security administrators.", "الأدوار ذات الامتيازات (العميد، الوكيل، مدير شؤون الكلية، مدير الجودة، مدير النظام) لا يمنحها إلا مسؤولو الأمان."))}</p>}
          </form>
        )}
      </section>

      {editable && (
        <section>
          <h3 className="text-[13.5px] font-semibold text-brand-ink">{t(L("Password", "كلمة المرور"))}</h3>
          <p className="text-[12px] text-muted-foreground">{t(L("Administrators never see or set passwords. The user receives a secure recovery link by e-mail.", "لا يرى المسؤولون كلمات المرور ولا يضبطونها. يتلقى المستخدم رابط استعادة آمناً بالبريد."))}</p>
          <button type="button" disabled={busy} onClick={() => run(() => actions.recovery(a))}
            className="mt-2 inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-[12.5px] font-semibold text-brand hover:bg-brand-soft">
            <KeyRound className="size-4" aria-hidden /> {t(L("Send password-recovery e-mail", "إرسال رابط استعادة كلمة المرور"))}
          </button>
        </section>
      )}
    </div>
  );
}

/* ---------- Invite panel ---------- */

function InvitePanel({ canPrivileged, isSuper, onInvite }: {
  canPrivileged: boolean; isSuper: boolean;
  onInvite: (v: { email: string; nameEn: string; nameAr: string; dept: string | null; role: RoleKey | null; roleDept: string | null }) => Promise<unknown>;
}) {
  const { t } = useLang();
  const [email, setEmail] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [dept, setDept] = useState<string | null>(null);
  const [role, setRole] = useState<RoleKey | "">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form className="space-y-4 p-1" data-testid="invite-panel" onSubmit={async (e) => {
      e.preventDefault();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError(t(L("Enter a valid e-mail address.", "أدخل بريداً إلكترونياً صحيحاً.")));
      if (nameEn.trim().length < 2) return setError(t(L("Enter the full name in English.", "أدخل الاسم الكامل بالإنجليزية.")));
      setError(null); setBusy(true);
      try { await onInvite({ email: email.trim().toLowerCase(), nameEn: nameEn.trim(), nameAr: nameAr.trim(), dept, role: role || null, roleDept: role && DEPT_SCOPED.has(role) ? dept : null }); }
      finally { setBusy(false); }
    }}>
      <SheetTitle className="font-display text-[1.35rem] font-semibold text-brand-ink">{t(L("Invite a user", "دعوة مستخدم"))}</SheetTitle>
      <p className="text-[12.5px] text-muted-foreground">
        {isLive
          ? t(L("Supabase Auth e-mails an invitation; the user sets their own password. No password is created or seen by administrators.", "ترسل خدمة المصادقة دعوة بالبريد ويضبط المستخدم كلمة مروره بنفسه. لا ينشئ المسؤول أي كلمة مرور ولا يراها."))
          : t(L("Demonstration mode: the account is added to the sample data only; no e-mail is sent.", "الوضع التجريبي: يُضاف الحساب إلى البيانات النموذجية فقط ولا يُرسل بريد."))}
      </p>
      {error && <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-[13px] text-danger">{error}</p>}
      <label className="block text-[13px]"><span className="mb-1 block font-semibold text-brand-ink">{t(L("University e-mail", "البريد الجامعي"))}</span>
        <input type="email" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} name="email" className="h-9 w-full rounded-md border border-input bg-white px-2 text-[13.5px]" /></label>
      <label className="block text-[13px]"><span className="mb-1 block font-semibold text-brand-ink">{t(L("Full name (English)", "الاسم الكامل (بالإنجليزية)"))}</span>
        <input required value={nameEn} onChange={(e) => setNameEn(e.target.value)} name="nameEn" className="h-9 w-full rounded-md border border-input bg-white px-2 text-[13.5px]" /></label>
      <label className="block text-[13px]"><span className="mb-1 block font-semibold text-brand-ink">{t(L("Full name (Arabic)", "الاسم الكامل (بالعربية)"))}</span>
        <input dir="rtl" value={nameAr} onChange={(e) => setNameAr(e.target.value)} name="nameAr" className="h-9 w-full rounded-md border border-input bg-white px-2 text-[13.5px]" /></label>
      <DeptSelect label={t(L("Department", "القسم"))} value={dept} onChange={setDept} />
      <label className="block text-[13px]"><span className="mb-1 block font-semibold text-brand-ink">{t(L("First role", "الدور الأول"))}</span>
        <select value={role} onChange={(e) => setRole(e.target.value as RoleKey | "")} name="role" className="h-9 w-full rounded-md border border-input bg-white px-2 text-[13.5px]">
          <option value="">{t(L("— Assign later —", "— يُسند لاحقاً —"))}</option>
          <RoleOptions canPrivileged={canPrivileged} isSuper={isSuper} />
        </select></label>
      <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-md bg-brand px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-brand-hover disabled:opacity-70">
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <MailPlus className="size-4" aria-hidden />}{t(L("Send invitation", "إرسال الدعوة"))}
      </button>
    </form>
  );
}
