import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getAccount } from "@/server/auth";
import { getTranslator } from "@/server/lang";
import { signOutAction } from "@/server/actions/auth";
import { StatusShell } from "@/components/auth/status-shell";

export const metadata: Metadata = { title: "Access denied", robots: { index: false } };
export const dynamic = "force-dynamic";

const REASONS = {
  no_role: {
    en: ["No role is assigned to this account", "Your sign-in worked, but no role has been assigned to your account yet, so no portal workspace can be opened. Please contact the faculty administration to have a role assigned."],
    ar: ["لا يوجد دور مُسند لهذا الحساب", "تم التحقق من بيانات الدخول، لكن لم يُسند أي دور لحسابك بعد، لذلك لا يمكن فتح أي مساحة عمل. يرجى التواصل مع إدارة الكلية لإسناد دور."],
  },
  inactive: {
    en: ["This account is deactivated", "Your account has been deactivated by the faculty administration. All portal and data access is suspended."],
    ar: ["هذا الحساب موقوف", "تم إيقاف حسابك من قِبل إدارة الكلية، وتم تعليق الوصول إلى البوابة والبيانات."],
  },
} as const;

/** Shown instead of any dashboard when the account cannot open a workspace. */
export default async function AccessDeniedPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const reason = sp.reason === "inactive" ? "inactive" : "no_role";
  const { lang } = await getTranslator();
  const ar = lang === "ar";
  const [title, body] = REASONS[reason][ar ? "ar" : "en"];
  const state = await getAccount();
  const signedIn = state.status !== "signed_out";
  return (
    <StatusShell lang={lang}>
      <div className="mt-4 flex size-11 items-center justify-center rounded-full bg-cta/10 text-cta" aria-hidden>
        <ShieldAlert className="size-6" />
      </div>
      <h1 className="mt-4 font-display text-[1.6rem] font-semibold leading-tight text-brand-ink" data-testid="access-denied">{title}</h1>
      <p className="mt-3 text-[14.5px] leading-relaxed text-ink-soft">{body}</p>
      <div className="mt-7 flex flex-wrap items-center gap-3">
        {signedIn ? (
          <form action={signOutAction}>
            <button type="submit" className="rounded-md bg-brand px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-brand-hover">
              {ar ? "تسجيل الخروج" : "Sign out"}
            </button>
          </form>
        ) : (
          <Link href="/login" className="rounded-md bg-brand px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-brand-hover">
            {ar ? "العودة لتسجيل الدخول" : "Back to sign in"}
          </Link>
        )}
        <Link href="/contact" className="rounded-md border border-line px-5 py-2.5 text-[14px] font-semibold text-brand-ink hover:bg-brand-soft">
          {ar ? "التواصل مع الكلية" : "Contact the faculty"}
        </Link>
      </div>
    </StatusShell>
  );
}
