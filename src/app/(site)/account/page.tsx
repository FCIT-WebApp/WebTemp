import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Check, ExternalLink, Repeat, UserRound } from "lucide-react";
import { getPortalIdentity } from "@/server/auth";
import { getTranslator } from "@/server/lang";
import { listPublic } from "@/server/content/site";
import { ROLES } from "@/lib/permissions/matrix";
import { workspaceLabel } from "@/lib/workspace-label";
import { selectWorkspaceAction } from "@/server/actions/auth";
import { AccountFrame } from "@/components/site/account-ui";
import { workspaceGroups } from "@/components/site/workspace-menu";

export const metadata: Metadata = { title: "My account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { state, user } = await getPortalIdentity();
  if (state.status === "signed_out") redirect("/login?next=/account");
  if (state.status !== "ok" || !user?.role) redirect(`/access-denied?reason=${state.status === "ok" ? "no_role" : state.status}`);
  const { lang } = await getTranslator();
  const ar = lang === "ar";
  const name = ar ? user.nameAr : user.nameEn;
  const staff = await listPublic("staff_members", true);
  const profile = staff.find((s) => s.profileId === user.id);
  const tools = workspaceGroups({ role: user.role, permissions: user.permissions });

  return (
    <AccountFrame lang={lang} active="profile" title={name}>
      {sp.error === "invalid_workspace" && (
        <p role="alert" className="mb-6 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-[13.5px] text-danger">{ar ? "الدور المطلوب غير مُسند لحسابك." : "That role is not assigned to your account."}</p>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section className="rounded-xl border border-line bg-white p-6" aria-labelledby="profile-h">
          <h2 id="profile-h" className="flex items-center gap-2 text-[16px] font-semibold text-brand-ink"><UserRound className="size-4 text-brand" aria-hidden />{ar ? "بيانات الحساب" : "Account details"}</h2>
          <dl className="mt-4 space-y-3 text-[14px]">
            <div><dt className="text-[12px] text-ink-soft">{ar ? "الاسم" : "Name"}</dt><dd className="font-semibold text-ink">{name}</dd></div>
            <div><dt className="text-[12px] text-ink-soft">{ar ? "البريد الإلكتروني" : "Email"}</dt><dd dir="ltr" className="text-start">{user.email}</dd></div>
            {(ar ? user.titleAr : user.titleEn) && <div><dt className="text-[12px] text-ink-soft">{ar ? "الصفة" : "Title"}</dt><dd>{ar ? user.titleAr : user.titleEn}</dd></div>}
            <div><dt className="text-[12px] text-ink-soft">{ar ? "نوع الحساب" : "Account type"}</dt><dd>{ar ? "حساب تجريبي وهمي — وضع العرض" : "Fictional demo persona — demonstration mode"}</dd></div>
          </dl>
          {profile ? (
            <Link href={`/academic/faculty/${profile.slug}`} className="mt-5 inline-flex items-center gap-1.5 rounded-md border border-line px-4 py-2 text-[13.5px] font-semibold text-brand-ink hover:bg-brand-soft" data-testid="my-public-profile">
              {ar ? "ملفي العام في دليل أعضاء هيئة التدريس" : "My public faculty profile"} <ExternalLink className="size-3.5" aria-hidden />
            </Link>
          ) : null}
          <p className="mt-5 text-[12.5px] leading-relaxed text-ink-soft">
            {ar ? "تُدار الأدوار والأقسام من قِبل إدارة الكلية ومسؤولي النظام، ولا يمكن تعديلها من هذه الصفحة." : "Roles and departments are managed by the faculty administration and system administrators; they cannot be changed from this page."}
          </p>
        </section>

        <section id="roles" className="rounded-xl border border-line bg-white p-6" aria-labelledby="roles-h">
          <h2 id="roles-h" className="text-[16px] font-semibold text-brand-ink">{ar ? "أدواري المُسندة" : "My assigned roles"}</h2>
          <p className="mt-1 text-[13px] text-ink-soft">{ar ? "تقرأ الأدوار من قاعدة البيانات. الدور النشط يحدد الأدوات والإجراءات المعروضة على الموقع، ولا يضيف صلاحيات." : "Roles are read from the database. The active role decides which tools and actions appear across the website; it never adds permissions."}</p>
          <ul className="mt-4 space-y-2" data-testid="role-list">
            {user.workspaces.map((w) => {
              const l = workspaceLabel(w, lang);
              const on = w.key === user.workspace.key;
              const def = ROLES.find((r) => r.key === w.role);
              return (
                <li key={w.key} className={`flex items-center justify-between gap-3 rounded-lg border p-3 ${on ? "border-brand bg-brand-soft" : "border-line"}`}>
                  <span className="min-w-0">
                    <span className="block text-[14.5px] font-semibold text-brand-ink">{l.role}{l.department ? ` · ${l.department}` : ""}</span>
                    <span className="block text-[12.5px] text-ink-soft">{def ? (ar ? def.descAr : def.descEn) : ""}{w.isPrimary ? (ar ? " · الدور الأساسي" : " · Primary role") : ""}</span>
                  </span>
                  {on ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-[12px] font-semibold text-white"><Check className="size-3.5" aria-hidden />{ar ? "نشط" : "Active"}</span>
                  ) : (
                    <form action={selectWorkspaceAction}>
                      <input type="hidden" name="workspace" value={w.key} />
                      <input type="hidden" name="next" value="/account" />
                      <button type="submit" data-workspace={w.key} className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-[13px] font-semibold text-brand-ink hover:bg-brand-soft">
                        <Repeat className="size-3.5" aria-hidden />{ar ? "تفعيل" : "Use this role"}
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
          {tools.length > 0 && (
            <>
              <h3 className="mt-6 text-[14px] font-semibold text-brand-ink">{ar ? "الأدوات المتاحة للدور النشط" : "Tools available to the active role"}</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {tools.flatMap((g) => g.items).map((it) => (
                  <li key={it.href}><Link href={it.href} className="inline-block rounded-full border border-line px-3 py-1 text-[12.5px] text-ink hover:border-brand hover:text-brand-ink">{ar ? it.label.ar : it.label.en}</Link></li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </AccountFrame>
  );
}
