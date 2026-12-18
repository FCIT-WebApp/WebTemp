import "server-only";

import { getTranslator } from "@/server/lang";
import { getViewer, type Viewer } from "@/server/viewer";
import { listPublic, canPreview } from "@/server/content/site";
import type { Lang } from "@/lib/i18n-core";

export type SP = Record<string, string | string[] | undefined>;
export type PageCtx = { lang: Lang; ar: boolean; viewer: Viewer | null; preview: boolean; t: (en: string, ar: string) => string };

/** Language, viewer and preview flag for a public page request. */
export async function pageCtx(sp?: SP): Promise<PageCtx> {
  const [{ lang }, viewer] = await Promise.all([getTranslator(), getViewer()]);
  const preview = sp?.preview === "1" && !!viewer;
  return { lang, ar: lang === "ar", viewer, preview, t: (en, ar) => (lang === "ar" ? ar : en) };
}

/** Published items, or — for an authorised editor in preview — drafts too. */
export async function items(key: string, ctx: PageCtx) {
  return listPublic(key, ctx.preview && (await canPreview(key)));
}

export const one = (sp: SP | undefined, k: string): string | null => {
  const v = sp?.[k];
  return typeof v === "string" && v.length <= 80 ? v : null;
};
