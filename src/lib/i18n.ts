"use client";

/* Client-side i18n: re-exports the core helpers and adds the useLang() hook. */

import { useUI } from "./store";
import { loc, type Lang, type LText } from "./i18n-core";

export * from "./i18n-core";

export function useLang() {
  const lang = useUI((s) => s.lang);
  return {
    lang,
    t: (v: LText | string | null | undefined) => loc(v, lang),
    loc: (v: unknown) => loc(v, lang),
    isRTL: lang === "ar",
    dir: (lang === "ar" ? "rtl" : "ltr") as "rtl" | "ltr",
  };
}

