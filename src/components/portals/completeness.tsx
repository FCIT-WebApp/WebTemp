"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, FileWarning, ImageOff, Languages, Link2Off, RefreshCw, Sparkles } from "lucide-react";
import { contentCompleteness, type CompletenessReport } from "@/server/actions/completeness";
import { useLang, L, type LText } from "@/lib/i18n";
import { ENTITIES } from "@/components/site/contextual-editor";
import { cn } from "@/lib/utils";

const PROBLEM: Record<string, LText> = {
  image: L("Missing image", "صورة ناقصة"), translation: L("Missing translation", "ترجمة ناقصة"), document: L("Missing file", "ملف ناقص"),
  link: L("Broken link", "رابط معطّل"), pending_changes: L("Proposed changes", "تعديلات مقترحة"), awaiting_approval: L("Awaiting approval", "بانتظار الاعتماد"),
};

/** Content Completeness dashboard of the CMS (V3.2). */
export function CompletenessDashboard() {
  const { t } = useLang();
  const [report, setReport] = useState<CompletenessReport | null>(null);
  const [pending, start] = useTransition();
  const load = () => start(async () => { const r = await contentCompleteness(); if (!("error" in r)) setReport(r); });
  useEffect(load, []);
  const sum = (k: keyof CompletenessReport["rows"][number]) => (report?.rows ?? []).reduce((n, r) => n + (typeof r[k] === "number" ? (r[k] as number) : 0), 0);
  const tiles = [
    { k: "published", icon: CheckCircle2, label: L("Published", "منشور"), tone: "text-success" },
    { k: "drafts", icon: FileWarning, label: L("Drafts", "مسودات"), tone: "text-ink-soft" },
    { k: "underReview", icon: AlertTriangle, label: L("Pending approvals", "بانتظار الاعتماد"), tone: "text-warning" },
    { k: "missingImage", icon: ImageOff, label: L("Missing images", "صور ناقصة"), tone: "text-danger" },
    { k: "missingTranslation", icon: Languages, label: L("Missing translations", "ترجمات ناقصة"), tone: "text-danger" },
    { k: "missingDocument", icon: FileWarning, label: L("Missing documents", "وثائق ناقصة"), tone: "text-danger" },
    { k: "brokenLinks", icon: Link2Off, label: L("Broken links", "روابط معطلة"), tone: "text-danger" },
    { k: "illustrative", icon: Sparkles, label: L("Illustrative items to replace", "عناصر توضيحية للاستبدال"), tone: "text-[#8a5a00]" },
  ] as const;
  return (
    <div className="space-y-6" data-testid="completeness">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[1.5rem] font-semibold text-brand-ink">{t(L("Content completeness", "اكتمال المحتوى"))}</h2>
          <p className="text-[13.5px] text-ink-soft">{t(L("What is missing before the website is complete — for the content you are allowed to manage.", "ما ينقص قبل اكتمال الموقع — للمحتوى المسموح لك بإدارته."))}</p>
        </div>
        <button type="button" onClick={load} disabled={pending} className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-[13px] font-semibold text-brand-ink hover:bg-brand-soft disabled:opacity-60">
          <RefreshCw className={cn("size-3.5", pending && "animate-spin")} aria-hidden />{t(L("Refresh", "تحديث"))}
        </button>
      </div>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((x) => (
          <li key={x.k} className="rounded-xl border border-line bg-white p-4" data-metric={x.k}>
            <x.icon className={cn("size-5", x.tone)} aria-hidden />
            <p className="mt-2 font-display text-[1.8rem] font-semibold leading-none text-brand-ink">{report ? sum(x.k) : "…"}</p>
            <p className="mt-1 text-[12.5px] text-ink-soft">{t(x.label)}</p>
          </li>
        ))}
      </ul>
      {report && (
        <div className="overflow-x-auto rounded-xl border border-line bg-white">
          <table className="w-full min-w-[820px] text-[13px]">
            <caption className="sr-only">{t(L("Completeness by content type", "الاكتمال حسب نوع المحتوى"))}</caption>
            <thead className="bg-brand-soft text-start text-[12px] uppercase tracking-wide text-brand-ink">
              <tr>{[L("Content type", "نوع المحتوى"), L("Total", "الإجمالي"), L("Published", "منشور"), L("Drafts", "مسودات"), L("Review", "مراجعة"), L("Images", "صور"), L("Translations", "ترجمات"), L("Files", "ملفات"), L("Links", "روابط"), L("Illustrative", "توضيحي")].map((h, i) => <th key={i} scope="col" className="px-3 py-2 text-start font-semibold">{t(h)}</th>)}</tr>
            </thead>
            <tbody>
              {report.rows.map((r) => (
                <tr key={r.key} className="border-t border-line">
                  <th scope="row" className="px-3 py-2 text-start font-semibold text-ink">{ENTITIES[r.key] ? t(ENTITIES[r.key].title) : r.key}</th>
                  <td className="px-3 py-2">{r.total}</td><td className="px-3 py-2">{r.published}</td><td className="px-3 py-2">{r.drafts}</td>
                  <td className={cn("px-3 py-2", r.underReview && "font-bold text-warning")}>{r.underReview}</td>
                  {[r.missingImage, r.missingTranslation, r.missingDocument, r.brokenLinks].map((n, i) => <td key={i} className={cn("px-3 py-2", n ? "font-bold text-danger" : "text-success")}>{n || "✓"}</td>)}
                  <td className="px-3 py-2">{r.illustrative}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {report && (
        <section aria-labelledby="issues-h">
          <h3 id="issues-h" className="text-[15px] font-semibold text-brand-ink">{t(L("Items needing attention", "عناصر تحتاج إلى متابعة"))}</h3>
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
            {report.rows.flatMap((r) => r.issues.slice(0, 6).map((i) => (
              <li key={`${r.key}-${i.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[13px]">
                <span><span className="text-ink-soft">{ENTITIES[r.key] ? t(ENTITIES[r.key].singular) : r.key}:</span> <span className="font-semibold text-ink">{i.title}</span></span>
                <span className="flex flex-wrap gap-1.5">{i.problems.map((p) => <span key={p} className="rounded bg-warning/12 px-1.5 py-0.5 text-[11px] font-semibold text-[#8a5a00]">{t(PROBLEM[p] ?? L(p, p))}</span>)}
                  <Link href={`/portal/college/cms?section=${r.key}&id=${encodeURIComponent(i.id)}`} className="text-[12px] font-semibold text-brand hover:underline">{t(L("Open", "فتح"))}</Link></span>
              </li>
            )))}
          </ul>
          <p className="mt-2 text-[12px] text-ink-soft">{t(L(`${report.checkedLinks} internal links checked against the site's pages; external links are not fetched.`, `تم فحص ${report.checkedLinks} رابطاً داخلياً؛ لا يتم جلب الروابط الخارجية.`))}</p>
        </section>
      )}
    </div>
  );
}
