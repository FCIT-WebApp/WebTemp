"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Languages } from "lucide-react";
import { persistLang } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Lang } from "@/lib/i18n-core";

/** Switches language: persists the cookie, then re-renders server content. */
export function LangSwitch({ lang, className, tone = "light" }: { lang: Lang; className?: string; tone?: "light" | "dark" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const next: Lang = lang === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      onClick={() => {
        persistLang(next);
        start(() => router.refresh());
      }}
      disabled={pending}
      lang={next}
      aria-label={next === "ar" ? "التبديل إلى العربية" : "Switch to English"}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-semibold transition-colors disabled:opacity-60",
        tone === "dark" ? "text-white/85 hover:bg-white/10 hover:text-white" : "text-brand-ink hover:bg-brand-soft",
        className,
      )}
    >
      <Languages className="size-4" aria-hidden />
      {next === "ar" ? "العربية" : "English"}
    </button>
  );
}
