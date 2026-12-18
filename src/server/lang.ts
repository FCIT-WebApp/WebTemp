import "server-only";

import { cookies, headers } from "next/headers";
import { LANG_COOKIE } from "@/lib/config";
import { loc, type Lang, type LText } from "@/lib/i18n-core";

/** Language for this request: cookie → Accept-Language → English. */
export async function getLang(): Promise<Lang> {
  const preview = (await headers()).get("x-preview-lang");
  if (preview === "ar" || preview === "en") return preview;
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (c === "ar" || c === "en") return c;
  const accept = (await headers()).get("accept-language") ?? "";
  return /^\s*ar\b/i.test(accept) ? "ar" : "en";
}

export async function getTranslator() {
  const lang = await getLang();
  return {
    lang,
    dir: (lang === "ar" ? "rtl" : "ltr") as "rtl" | "ltr",
    t: (v: LText | string | null | undefined) => loc(v, lang),
  };
}
