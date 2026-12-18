"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";
import type { Lang } from "@/lib/i18n-core";

/** Login button of the shared header: returns the visitor to this page after sign-in. */
export function LoginLink({ lang }: { lang: Lang }) {
  const pathname = usePathname();
  const sp = useSearchParams();
  const q = sp.toString();
  const here = pathname + (q ? `?${q}` : "");
  const href = pathname === "/" || pathname.startsWith("/login") ? "/login" : `/login?next=${encodeURIComponent(here)}`;
  return (
    <Link href={href} data-testid="login-button" className="ms-1 inline-flex items-center gap-1.5 rounded-md bg-cta px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-cta-hover">
      <LogIn className="size-3.5" aria-hidden /> {lang === "ar" ? "تسجيل الدخول" : "Login"}
    </Link>
  );
}
