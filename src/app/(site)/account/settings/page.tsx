import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KeyRound, Languages, LogOut, ShieldCheck } from "lucide-react";
import { getPortalIdentity } from "@/server/auth";
import { getTranslator } from "@/server/lang";
import { signOutAction } from "@/server/actions/auth";
import { AccountFrame } from "@/components/site/account-ui";
import { LangSwitch } from "@/components/site/lang-switch";

export const metadata: Metadata = { title: "Account settings", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountSettingsPage() {
  const { state, user } = await getPortalIdentity();
  if (state.status === "signed_out") redirect("/login?next=/account/settings");
  if (state.status !== "ok" || !user) redirect("/access-denied");
  const { lang } = await getTranslator();
  const ar = lang === "ar";
  const card = "rounded-xl border border-line bg-white p-6";
  return (
    <AccountFrame lang={lang} active="settings" title={ar ? "إعدادات الحساب" : "Account settings"}>
      <div className="grid gap-5 md:grid-cols-2">
        <section className={card}>
          <h2 className="flex items-center gap-2 text-[15.5px] font-semibold text-brand-ink"><Languages className="size-4 text-brand" aria-hidden />{ar ? "لغة الموقع" : "Website language"}</h2>
          <p className="mt-1 text-[13.5px] text-ink-soft">{ar ? "تُحفظ في ملف تعريف ارتباط على هذا الجهاز." : "Stored in a cookie on this device."}</p>
          <LangSwitch lang={lang} className="mt-4 border border-line" />
        </section>
        <section className={card}>
          <h2 className="flex items-center gap-2 text-[15.5px] font-semibold text-brand-ink"><KeyRound className="size-4 text-brand" aria-hidden />{ar ? "كلمة المرور" : "Password"}</h2>
          <p className="mt-1 text-[13.5px] text-ink-soft">{ar ? "الحسابات التجريبية ليس لها كلمات مرور." : "Demo personas have no passwords."}</p>
        </section>
        <section className={card}>
          <h2 className="flex items-center gap-2 text-[15.5px] font-semibold text-brand-ink"><ShieldCheck className="size-4 text-brand" aria-hidden />{ar ? "الأمان" : "Security"}</h2>
          <ul className="mt-2 space-y-1.5 text-[13.5px] text-ink-soft">
            <li>{ar ? "الأدوار والصلاحيات تُطبَّق من مصفوفة العرض التجريبي في كل طلب." : "Roles and permissions are enforced from the demonstration matrix on every request."}</li>
            <li>{ar ? "يُسجَّل الدخول والخروج وتبديل الدور في سجل التدقيق." : "Sign-in, sign-out and role switches are written to the audit log."}</li>
          </ul>
        </section>
        <section className={card}>
          <h2 className="flex items-center gap-2 text-[15.5px] font-semibold text-brand-ink"><LogOut className="size-4 text-brand" aria-hidden />{ar ? "الجلسة" : "Session"}</h2>
          <form action={signOutAction} className="mt-4">
            <button type="submit" className="rounded-md bg-brand px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-brand-hover">{ar ? "إنهاء الجلسة التجريبية" : "End demo session"}</button>
          </form>
        </section>
      </div>
    </AccountFrame>
  );
}
