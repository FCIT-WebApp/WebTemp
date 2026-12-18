import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Lang } from "@/lib/i18n-core";

/** Page frame of the /account area (inside the unified site shell). */
export function AccountFrame({ lang, active, title, children }: { lang: Lang; active: "profile" | "notifications" | "settings"; title: string; children: React.ReactNode }) {
  const ar = lang === "ar";
  const tabs = [
    { id: "profile", href: "/account", label: ar ? "الملف الشخصي والأدوار" : "Profile & roles" },
    { id: "notifications", href: "/account/notifications", label: ar ? "الإشعارات" : "Notifications" },
    { id: "settings", href: "/account/settings", label: ar ? "إعدادات الحساب" : "Account settings" },
  ] as const;
  return (
    <div className="bg-background">
      <div className="border-b border-line bg-white">
        <div className="container-site pt-8">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-brand">{ar ? "حسابي" : "My account"}</p>
          <h1 className="mt-1 font-display text-[2rem] font-semibold text-brand-ink">{title}</h1>
          <nav className="mt-5 flex gap-1 overflow-x-auto" aria-label={ar ? "أقسام الحساب" : "Account sections"}>
            {tabs.map((t) => (
              <Link key={t.id} href={t.href} aria-current={t.id === active ? "page" : undefined}
                className={cn("whitespace-nowrap border-b-[3px] px-3 pb-2.5 text-[14px] font-semibold", t.id === active ? "border-iu-orange text-brand-ink" : "border-transparent text-ink-soft hover:text-brand-ink")}>
                {t.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div className="container-site py-8">{children}</div>
    </div>
  );
}
