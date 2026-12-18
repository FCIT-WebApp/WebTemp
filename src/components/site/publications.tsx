/* Publication presentation shared by faculty profiles, research pages and
 * publication details. Uploaded PDF files and external links are visibly
 * distinguished; no link is shown unless the record has one. */

import Link from "next/link";
import { BookOpen, Download, ExternalLink, FileText, GraduationCap } from "lucide-react";
import type { Lang } from "@/lib/i18n-core";
import type { Item } from "@/server/content/site";
import { IllustrativeBadge, bytes, tr, DraftBadge } from "./blocks";

export const doiUrl = (doi: string) => `https://doi.org/${doi}`;
const isHttps = (u: unknown): u is string => typeof u === "string" && /^https:\/\/[^\s]+$/.test(u);
const isLocal = (u: unknown): u is string => typeof u === "string" && /^\/[A-Za-z0-9/_.~%-]+$/.test(u);

/** Links of one publication: details, DOI, publisher, Google Scholar, PDF. */
export function PublicationLinks({ p, lang, details = true }: { p: Item; lang: Lang; details?: boolean }) {
  const ar = lang === "ar";
  const link = "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12.5px] font-semibold";
  const pdf = p.pdf as { url?: string; size?: number } | null | undefined;
  return (
    <div className="flex flex-wrap gap-2" data-publication-links>
      {details && p.slug && (
        <Link href={`/research/publications/${p.slug}`} className={`${link} border-brand bg-brand text-white hover:bg-brand-hover`} data-link="details">
          <BookOpen className="size-3.5" aria-hidden />{ar ? "عرض المنشور" : "View Publication"}
        </Link>
      )}
      {pdf?.url && (isLocal(pdf.url) || isHttps(pdf.url)) && (
        <a href={pdf.url} download className={`${link} border-line bg-white text-brand-ink hover:bg-brand-soft`} data-link="pdf-file">
          <Download className="size-3.5" aria-hidden />{ar ? "تحميل PDF" : "Download PDF"}
          <span className="font-normal text-ink-soft">({ar ? "ملف مرفوع" : "uploaded file"}{pdf.size ? ` · ${bytes(pdf.size)}` : ""})</span>
        </a>
      )}
      {!pdf?.url && isHttps(p.pdfUrl) && (
        <a href={p.pdfUrl} target="_blank" rel="noreferrer" className={`${link} border-line bg-white text-brand-ink hover:bg-brand-soft`} data-link="pdf-external">
          <FileText className="size-3.5" aria-hidden />{ar ? "فتح PDF" : "Open PDF"}<ExternalLink className="size-3" aria-hidden />
          <span className="font-normal text-ink-soft">({ar ? "رابط خارجي" : "external link"})</span>
        </a>
      )}
      {typeof p.doi === "string" && /^10\.\d{4,9}\/\S+$/.test(p.doi) && (
        <a href={doiUrl(p.doi)} target="_blank" rel="noreferrer" className={`${link} border-line bg-white text-brand-ink hover:bg-brand-soft`} data-link="doi">
          DOI<ExternalLink className="size-3" aria-hidden />
        </a>
      )}
      {isHttps(p.url) && (!p.doi || !String(p.url).includes(String(p.doi))) && (
        <a href={p.url} target="_blank" rel="noreferrer" className={`${link} border-line bg-white text-brand-ink hover:bg-brand-soft`} data-link="publisher">
          {ar ? "صفحة الناشر" : "Publisher page"}<ExternalLink className="size-3" aria-hidden />
        </a>
      )}
      {isHttps(p.scholarUrl) && (
        <a href={p.scholarUrl} target="_blank" rel="noreferrer" className={`${link} border-line bg-white text-brand-ink hover:bg-brand-soft`} data-link="scholar">
          <GraduationCap className="size-3.5" aria-hidden />Google Scholar<ExternalLink className="size-3" aria-hidden />
        </a>
      )}
    </div>
  );
}

/** One publication entry (title, authors, venue, year, DOI, links). */
export function PublicationItem({ p, lang }: { p: Item; lang: Lang }) {
  return (
    <li className="rounded-xl border border-line bg-white p-5" data-publication={p.slug}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded bg-brand-soft px-2 py-0.5 text-[11.5px] font-semibold text-brand-ink">{p.year}</span>
        {p.illustrative && <IllustrativeBadge lang={lang} />}
        <DraftBadge status={p.status} lang={lang} />
      </div>
      <h3 className="mt-2 text-[16px] font-semibold leading-snug text-ink">
        {p.slug ? <Link href={`/research/publications/${p.slug}`} className="hover:underline">{tr(p.title, lang)}</Link> : tr(p.title, lang)}
      </h3>
      <p className="mt-1 text-[13.5px] text-ink-soft">{tr(p.authors, lang)}</p>
      <p className="text-[13.5px] italic text-ink-soft">{tr(p.venue, lang)}{p.year ? `, ${p.year}` : ""}{p.doi ? <span className="not-italic"> · DOI {p.doi}</span> : null}</p>
      <div className="mt-3"><PublicationLinks p={p} lang={lang} /></div>
    </li>
  );
}
