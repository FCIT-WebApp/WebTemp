import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRight, FlaskConical } from "lucide-react";
import { getAccount } from "@/server/auth";
import { getTranslator } from "@/server/lang";
import { destinationFor, safeNextPath } from "@/lib/portal-access";
import { DEMO_PERSONAS } from "@/lib/demo-personas";
import { ROLES } from "@/lib/permissions/matrix";
import { departmentName } from "@/lib/workspace-label";
import { startDemoSessionAction } from "@/server/actions/auth";
import { AuthLayout } from "@/components/auth/auth-layout";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

type SP = Record<string, string | undefined>;

export default async function LoginPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const next = safeNextPath(sp.next);

  const state = await getAccount();
  if (state.status === "ok") {
    redirect(destinationFor(state.account.index, state.account.workspaces, next).path);
  }
  if (state.status === "inactive" || state.status === "no_role") redirect(`/access-denied?reason=${state.status}`);

  const { lang } = await getTranslator();
  const ar = lang === "ar";
  const notice = sp.error === "persona" ? "persona" : sp.signed_out ? "signed_out" : null;

  return (
    <AuthLayout
      lang={lang}
      title={ar ? "الدخول إلى البوابة" : "Portal sign-in"}
      intro={ar
        ? "اختر حساباً تجريبياً لاستعراض البوابة بصلاحيات كل دور. البيانات نموذجية ومخزّنة في data/db.json على هذا الخادم."
        : "Choose a demonstration persona to open the portal with that role's permissions. Data is sample content stored in data/db.json on this server."}
    >
      {notice === "signed_out" && (
        <p className="mb-4 rounded-md border border-line bg-brand-soft px-3 py-2.5 text-[13px] text-ink-soft" role="status">
          {ar ? "تم تسجيل الخروج." : "You have been signed out."}
        </p>
      )}
      {notice === "persona" && (
        <p className="mb-4 rounded-md border border-danger/30 bg-danger/5 px-3 py-2.5 text-[13px] text-danger" role="alert">
          {ar ? "لم يُعثر على الحساب التجريبي المطلوب." : "That demonstration persona was not found."}
        </p>
      )}
      <RolePreview lang={lang} next={next} />
    </AuthLayout>
  );
}

function RolePreview({ lang, next }: { lang: "en" | "ar"; next: string | null }) {
  const ar = lang === "ar";
  return (
    <section aria-labelledby="role-preview-title" data-testid="role-preview">
      <div className="flex items-center gap-2">
        <FlaskConical className="size-4 text-cta" aria-hidden />
        <h2 id="role-preview-title" className="text-[14px] font-semibold text-brand-ink">
          {ar ? "استعراض الأدوار" : "Role preview"}
        </h2>
      </div>
      <ul className="mt-3 space-y-1.5">
        {DEMO_PERSONAS.map((p) => {
          const primary = p.assignments[0].role;
          const role = ROLES.find((r) => r.key === primary)!;
          const multi = p.assignments.length > 1;
          const dept = departmentName(p.departmentId, lang);
          return (
            <li key={p.id}>
              <form action={startDemoSessionAction}>
                <input type="hidden" name="persona" value={p.id} />
                {next && <input type="hidden" name="next" value={next} />}
                <button type="submit" data-persona={p.id}
                  className="group flex w-full items-center justify-between gap-3 rounded-md border border-line bg-white px-3 py-2 text-start transition-colors hover:border-brand hover:bg-brand-soft">
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-semibold text-brand-ink">
                      {multi ? (ar ? p.name.ar : p.name.en) : ar ? role.ar : role.en}
                    </span>
                    <span className="block truncate text-[12px] text-ink-soft">
                      {multi
                        ? p.assignments.map((a) => (ar ? ROLES.find((r) => r.key === a.role)!.ar : ROLES.find((r) => r.key === a.role)!.en)).join(" + ")
                        : ar ? role.descAr : role.descEn}
                      {dept ? ` · ${dept}` : ""}
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-ink-soft transition-transform group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
                </button>
              </form>
            </li>
          );
        })}
      </ul>
    </section>
  );
}