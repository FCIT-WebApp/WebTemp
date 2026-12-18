/* Presentational building blocks for the public website.
 * Pure components (no hooks): usable from Server Components and from the
 * CMS preview in the portal. */

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronRight, ExternalLink, FileClock, FlaskConical, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Lang } from "@/lib/i18n-core";

type T = (v: { en: string; ar: string } | string | null | undefined) => string;

export function Eyebrow({ children, className, tone = "light" }: { children: React.ReactNode; className?: string; tone?: "light" | "dark" }) {
  return (
    <p className={cn("flex items-center gap-2.5 text-[12.5px] font-semibold uppercase tracking-[0.14em]", tone === "dark" ? "text-white/75" : "text-brand", className)}>
      <span className="rule-brand" aria-hidden />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow, title, intro, action, tone = "light", className,
}: {
  eyebrow?: React.ReactNode; title: React.ReactNode; intro?: React.ReactNode; action?: React.ReactNode;
  tone?: "light" | "dark"; className?: string;
}) {
  return (
    <div className={cn("mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-2xl">
        {eyebrow && <Eyebrow tone={tone}>{eyebrow}</Eyebrow>}
        <h2 className={cn("mt-3 font-display text-[1.75rem] font-semibold leading-tight md:text-[2.1rem]", tone === "dark" ? "text-white" : "text-brand-ink")}>
          {title}
        </h2>
        {intro && <p className={cn("mt-3 text-[15.5px] leading-relaxed", tone === "dark" ? "text-white/75" : "text-ink-soft")}>{intro}</p>}
      </div>
      {action}
    </div>
  );
}

export function TextLink({ href, children, className, tone = "light" }: { href: string; children: React.ReactNode; className?: string; tone?: "light" | "dark" }) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-1.5 text-[14px] font-semibold underline-offset-4 hover:underline",
        tone === "dark" ? "text-white" : "text-brand-ink",
        className,
      )}
    >
      {children}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
    </Link>
  );
}

export function Button({
  href, children, variant = "primary", className, external,
}: { href: string; children: React.ReactNode; variant?: "primary" | "cta" | "light" | "outline" | "ghost-dark"; className?: string; external?: boolean }) {
  const cls = {
    primary: "bg-brand text-white hover:bg-brand-hover",
    cta: "bg-cta text-white hover:bg-cta-hover",
    light: "bg-white text-brand-ink hover:bg-brand-soft",
    outline: "border border-brand/30 text-brand-ink hover:border-brand hover:bg-brand-soft",
    "ghost-dark": "border border-white/40 text-white hover:bg-white/10",
  }[variant];
  return (
    <Link
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      className={cn("inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-[14px] font-semibold transition-colors", cls, className)}
    >
      {children}
    </Link>
  );
}

/** Notice for content that awaits official confirmation (never invented). */
export function SampleBadge({ lang, className }: { lang: Lang; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-sm bg-warning/15 px-1.5 py-0.5 text-[11px] font-semibold text-warning", className)}>
      <FlaskConical className="size-3" aria-hidden />
      {lang === "ar" ? "محتوى تجريبي" : "Sample content"}
    </span>
  );
}

export function SourceNote({ url, lang }: { url: string | null; lang: Lang }) {
  if (!url) return null;
  let host = url;
  try { host = new URL(url).hostname; } catch { /* keep raw */ }
  return (
    <p className="mt-6 text-[12.5px] text-muted-foreground">
      <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium text-brand-ink underline-offset-2 hover:underline" data-reference>
        <Info className="size-3.5" aria-hidden />
        {lang === "ar" ? "عرض المرجع" : "View reference"} <span className="text-muted-foreground">({host})</span> <ExternalLink className="size-3" aria-hidden />
      </a>
    </p>
  );
}

export type Crumb = { label: string; href?: string };

export function Breadcrumbs({ items, lang }: { items: Crumb[]; lang: Lang }) {
  return (
    <nav aria-label={lang === "ar" ? "مسار التنقل" : "Breadcrumb"}>
      <ol className="flex flex-wrap items-center gap-1 text-[13px] text-white/70">
        {items.map((c, i) => (
          <li key={`${c.label}-${i}`} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5 opacity-60 rtl:rotate-180" aria-hidden />}
            {c.href ? (
              <Link href={c.href} className="hover:text-white hover:underline">{c.label}</Link>
            ) : (
              <span aria-current="page" className="font-medium text-white">{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Inner-page header band: breadcrumb, title and summary on navy, optional photo. */
export function PageHero({
  title, summary, crumbs, lang, image, eyebrow,
}: { title: string; summary?: string | null; crumbs: Crumb[]; lang: Lang; image?: string | null; eyebrow?: string }) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-deep text-white">
      {image && (
        <>
          <Image src={image} alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-40" />
          <div className="hero-overlay absolute inset-0 -z-10" aria-hidden />
        </>
      )}
      <div className="container-site py-12 md:py-16">
        <Breadcrumbs items={crumbs} lang={lang} />
        {eyebrow && <Eyebrow tone="dark" className="mt-6">{eyebrow}</Eyebrow>}
        <h1 className="mt-4 max-w-3xl text-balance font-display text-[2rem] font-semibold leading-[1.15] md:text-[2.6rem]">{title}</h1>
        {summary && <p className="mt-4 max-w-2xl text-pretty text-[16.5px] leading-relaxed text-white/80">{summary}</p>}
      </div>
    </section>
  );
}

/** Renders CMS body text: blank lines separate paragraphs. */
export function Prose({ text, className }: { text: string | null | undefined; className?: string }) {
  if (!text) return null;
  return (
    <div className={cn("prose-site", className)}>
      {text.split(/\n\s*\n/).map((p, i) => <p key={i}>{p.trim()}</p>)}
    </div>
  );
}

export function EmptyState({ title, hint, icon: Icon = Info }: { title: string; hint?: string; icon?: React.ElementType }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-line bg-white px-6 py-12 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-brand-soft text-brand-ink"><Icon className="size-5" aria-hidden /></span>
      <p className="mt-4 text-[15px] font-semibold text-brand-ink">{title}</p>
      {hint && <p className="mt-1 max-w-md text-[13.5px] text-ink-soft">{hint}</p>}
    </div>
  );
}

export function DateBlock({ iso, lang }: { iso: string; lang: Lang }) {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { day: "2-digit", timeZone: "Africa/Cairo" }).format(d);
  const month = new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", { month: "short", timeZone: "Africa/Cairo" }).format(d);
  return (
    <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-md border border-line bg-white py-2 text-brand-ink">
      <span className="font-display text-2xl font-semibold leading-none">{day}</span>
      <span className="mt-1 text-[11.5px] font-semibold uppercase tracking-wide text-ink-soft">{month}</span>
    </div>
  );
}

export type { T };
