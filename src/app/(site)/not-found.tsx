import Link from "next/link";
import { getTranslator } from "@/server/lang";

export default async function NotFound() {
  const { lang } = await getTranslator();
  const ar = lang === "ar";
  return (
    <div className="container-site flex min-h-[50vh] flex-col items-start justify-center py-20">
      <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-brand">404</p>
      <h1 className="mt-3 font-display text-3xl font-semibold text-brand-ink">{ar ? "الصفحة غير موجودة" : "Page not found"}</h1>
      <p className="mt-3 max-w-lg text-ink-soft">{ar ? "ربما نُقلت الصفحة أو لم تُنشر بعد." : "The page may have moved or has not been published yet."}</p>
      <Link href="/" className="mt-6 rounded-md bg-brand px-5 py-2.5 text-[14px] font-semibold text-white">{ar ? "العودة للرئيسية" : "Back to home"}</Link>
    </div>
  );
}
