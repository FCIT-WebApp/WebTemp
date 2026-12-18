/* Building blocks of the unified public website (V3.2). Server components. */

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CalendarDays, Download, FileText, FlaskConical, Info, MapPin, PlayCircle, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { loc, type Lang, type LText } from "@/lib/i18n-core";
import type { Item } from "@/server/content/site";
import { Breadcrumbs, Eyebrow, type Crumb } from "./ui";
import { ManageBar, type ContextAction } from "./contextual";

export const tr = (v: unknown, lang: Lang): string => (v == null ? "" : typeof v === "string" ? v : loc(v as LText, lang));

export function fmtDate(iso: string | null | undefined, lang: Lang, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) {
  if (!iso) return "";
  try { return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { timeZone: "Africa/Cairo", ...opts }).format(new Date(iso)); } catch { return ""; }
}

export function bytes(n: number | undefined): string {
  if (!n) return "";
  return n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** Label for demonstration content that is not official. */
export function IllustrativeBadge({ lang, className, tone = "light" }: { lang: Lang; className?: string; tone?: "light" | "dark" }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] font-semibold",
      tone === "dark" ? "bg-white/15 text-white" : "bg-warning/12 text-[#8a5a00]", className)} data-illustrative>
      <Sparkles className="size-3" aria-hidden />{lang === "ar" ? "مثال توضيحي" : "Illustrative example"}
    </span>
  );
}


export function DraftBadge({ status, lang }: { status?: string; lang: Lang }) {
  if (!status || status === "published") return null;
  const label = { draft: ["Draft", "مسودة"], under_review: ["Under review", "قيد المراجعة"], approved: ["Approved — not yet published", "معتمد — لم يُنشر بعد"] }[status] ?? [status, status];
  return <span className="inline-flex rounded-sm bg-iu-navy px-1.5 py-0.5 text-[11px] font-semibold text-white">{lang === "ar" ? `معاينة: ${label[1]}` : `Preview: ${label[0]}`}</span>;
}

/** Inner page header: breadcrumb, title, summary, optional image and contextual actions. */
export function PageHeader({ title, summary, crumbs, lang, image, eyebrow, actions, badge }: {
  title: string; summary?: string | null; crumbs: Crumb[]; lang: Lang; image?: string | null; eyebrow?: string;
  actions?: ContextAction[]; badge?: React.ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-deep text-white">
      {image && (
        <>
          <Image src={image} alt="" fill priority sizes="100vw" className="-z-20 object-cover opacity-35" />
          <div className="hero-overlay absolute inset-0 -z-10" aria-hidden />
        </>
      )}
      <div className="absolute inset-y-0 end-0 -z-10 hidden w-1/3 bg-[radial-gradient(circle_at_70%_30%,rgba(241,77,32,0.18),transparent_60%)] md:block" aria-hidden />
      <div className="container-site py-10 md:py-14">
        <Breadcrumbs items={[{ label: lang === "ar" ? "الرئيسية" : "Home", href: "/" }, ...crumbs]} lang={lang} />
        {eyebrow && <Eyebrow tone="dark" className="mt-6">{eyebrow}</Eyebrow>}
        <h1 className="mt-4 max-w-3xl text-balance font-display text-[2rem] font-semibold leading-[1.15] md:text-[2.6rem]">{title}</h1>
        {badge && <div className="mt-3 flex flex-wrap gap-2">{badge}</div>}
        {summary && <p className="mt-4 max-w-2xl text-pretty text-[16.5px] leading-relaxed text-white/80">{summary}</p>}
        {actions && actions.length > 0 && <ManageBar actions={actions} lang={lang} tone="dark" className="mt-6" />}
      </div>
    </section>
  );
}

export function Section({ id, title, eyebrow, intro, children, className, tone = "white", action, manage, lang, titleSize = "md" }: {
  id?: string; title?: string; eyebrow?: string; intro?: string | null; children: React.ReactNode; className?: string;
  tone?: "white" | "soft" | "navy"; action?: React.ReactNode; manage?: ContextAction[]; lang?: Lang;
  /** "lg": display heading for feature sections (larger, balanced, tighter leading). */
  titleSize?: "md" | "lg";
}) {
  const dark = tone === "navy";
  return (
    <section id={id} aria-labelledby={id && title ? `${id}-title` : undefined}
      className={cn("py-14 md:py-16", tone === "soft" && "bg-brand-soft", tone === "white" && "bg-white", dark && "bg-iu-navy text-white", className)}>
      <div className="container-site">
        {(title || action) && (
          <div className={cn("flex flex-col gap-3 md:flex-row md:items-end md:justify-between", titleSize === "lg" ? "mb-10" : "mb-8")}>
            <div className={titleSize === "lg" ? "max-w-3xl" : "max-w-2xl"}>
              {eyebrow && <Eyebrow tone={dark ? "dark" : "light"}>{eyebrow}</Eyebrow>}
              {title && <h2 id={id ? `${id}-title` : undefined} className={cn("mt-3 font-display font-semibold",
                titleSize === "lg"
                  ? "max-w-[20ch] text-balance text-[2rem] leading-[1.12] tracking-[-0.01em] sm:text-[2.4rem] lg:text-[2.85rem]"
                  : "text-[1.75rem] leading-tight md:text-[2.1rem]",
                dark ? "text-white" : "text-brand-ink")}>{title}</h2>}
              {intro && <p className={cn("mt-3 text-[15.5px] leading-relaxed", dark ? "text-white/75" : "text-ink-soft")}>{intro}</p>}
            </div>
            {action}
          </div>
        )}
        {manage && lang && manage.length > 0 && <ManageBar actions={manage} lang={lang} tone={dark ? "dark" : "light"} className="mb-6" />}
        {children}
      </div>
    </section>
  );
}

export function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand hover:text-brand-ink">
      {children}<ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
    </Link>
  );
}

/** Generic content card with image, meta line, title, text and badges. */
export function ContentCard({ href, image, imageAlt, meta, title, text, lang, illustrative, status, footer, className }: {
  href: string; image?: string | null; imageAlt?: string; meta?: React.ReactNode; title: string; text?: string | null; lang: Lang;
  illustrative?: boolean; status?: string; footer?: React.ReactNode; className?: string;
}) {
  return (
    <article className={cn("group relative flex flex-col overflow-hidden rounded-xl border border-line bg-white transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(36,26,58,0.45)]", className)}>
      {image && (
        <div className="relative aspect-[16/10] overflow-hidden bg-brand-soft">
          <Image src={image} alt={imageAlt ?? ""} fill sizes="(min-width:1024px) 400px, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-soft">
          {meta}
          {illustrative && <IllustrativeBadge lang={lang} />}
          <DraftBadge status={status} lang={lang} />
        </div>
        <h3 className="mt-2 text-[17px] font-semibold leading-snug text-brand-ink">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none group-hover:underline group-hover:decoration-brand/40 group-hover:underline-offset-4">{title}</Link>
        </h3>
        {text && <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-ink-soft">{text}</p>}
        {footer && <div className="mt-auto pt-4">{footer}</div>}
      </div>
    </article>
  );
}

/** Images and videos with captions and alternative text (ordered). */
export function MediaGallery({ media, lang, title }: { media: Item[] | undefined; lang: Lang; title?: string }) {
  const list = [...(media ?? [])].sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
  if (!list.length) return null;
  return (
    <section aria-label={title ?? (lang === "ar" ? "معرض الصور والفيديو" : "Photo and video gallery")} className="mt-10" data-gallery>
      <h2 className="font-display text-[1.4rem] font-semibold text-brand-ink">{title ?? (lang === "ar" ? "معرض الصور والفيديو" : "Photos & videos")}</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((m) => (
          <figure key={String(m.id)} className="overflow-hidden rounded-xl border border-line bg-white">
            {m.type === "video" ? (
              <video controls preload="none" poster={m.thumbnail ?? undefined} className="aspect-video w-full bg-black" aria-label={tr(m.alt ?? m.caption, lang)}>
                <source src={m.url} />
              </video>
            ) : m.type === "embed" ? (
              <a href={m.url} target="_blank" rel="noreferrer" className="relative flex aspect-video items-center justify-center bg-iu-navy text-white">
                {m.thumbnail && <Image src={m.thumbnail} alt="" fill sizes="400px" className="object-cover opacity-60" />}
                <PlayCircle className="relative size-12" aria-hidden /><span className="sr-only">{lang === "ar" ? "مشاهدة الفيديو" : "Watch the video"}</span>
              </a>
            ) : (
              <div className="relative aspect-[4/3]"><Image src={m.url} alt={tr(m.alt, lang)} fill sizes="(min-width:1024px) 400px, 100vw" className="object-cover" /></div>
            )}
            {m.caption && tr(m.caption, lang) && <figcaption className="px-4 py-3 text-[13px] leading-snug text-ink-soft">{tr(m.caption, lang)}</figcaption>}
          </figure>
        ))}
      </div>
    </section>
  );
}

/** Downloadable PDF documents with year, version, size and description. */
export function DocumentList({ docs, lang, empty }: { docs: Item[]; lang: Lang; empty?: string }) {
  if (!docs.length) return <p className="rounded-xl border border-dashed border-line bg-white p-8 text-center text-[14px] text-ink-soft">{empty ?? (lang === "ar" ? "لا توجد وثائق منشورة." : "No published documents.")}</p>;
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white" data-documents>
      {docs.map((d) => (
        <li key={String(d.id)} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-[#fdecea] text-[#b3261e]" aria-hidden><FileText className="size-6" /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15.5px] font-semibold text-brand-ink">{tr(d.title, lang)}</h3>
              {d.illustrative && <IllustrativeBadge lang={lang} />}
              <DraftBadge status={d.status} lang={lang} />
            </div>
            {d.description && <p className="mt-1 text-[13.5px] text-ink-soft">{tr(d.description, lang)}</p>}
            <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-ink-soft">
              {d.academicYear && <span>{lang === "ar" ? "العام الأكاديمي" : "Academic year"} {d.academicYear}</span>}
              {d.version && <span>{lang === "ar" ? "الإصدار" : "Version"} {d.version}</span>}
              {d.file?.size ? <span>PDF · {bytes(d.file.size)}</span> : null}
              {d.updatedAt && <span>{lang === "ar" ? "آخر تحديث" : "Updated"} {fmtDate(d.updatedAt, lang, { day: "numeric", month: "short", year: "numeric" })}</span>}
            </p>
          </div>
          {d.file?.url ? (
            <a href={d.file.url} download={d.file.name} className="inline-flex shrink-0 items-center gap-2 rounded-md bg-brand px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-brand-hover" data-download>
              <Download className="size-4" aria-hidden />{lang === "ar" ? "تحميل" : "Download"}
              <span className="sr-only">{tr(d.title, lang)} (PDF)</span>
            </a>
          ) : <span className="text-[12.5px] text-ink-soft">{lang === "ar" ? "الملف غير متاح بعد" : "File not yet available"}</span>}
        </li>
      ))}
    </ul>
  );
}

/** Filter chips implemented as links (works without JavaScript). */
export function FilterChips({ options, active, param, base, lang, label }: {
  options: { value: string; label: string }[]; active: string | null; param: string; base: string; lang: Lang; label: string;
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      <Link href={base} aria-current={!active ? "true" : undefined}
        className={cn("rounded-full border px-3.5 py-1.5 text-[13px] font-semibold", !active ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand")}>
        {lang === "ar" ? "الكل" : "All"}
      </Link>
      {options.map((o) => (
        <Link key={o.value} href={`${base}${base.includes("?") ? "&" : "?"}${param}=${encodeURIComponent(o.value)}`} aria-current={active === o.value ? "true" : undefined}
          className={cn("rounded-full border px-3.5 py-1.5 text-[13px] font-semibold", active === o.value ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand")}>
          {o.label}
        </Link>
      ))}
    </nav>
  );
}

/** Highlighted panel shown only to signed-in viewers (role-specific content). */
export function ForYou({ title, lang, children, role }: { title: string; lang: Lang; children: React.ReactNode; role: string }) {
  return (
    <aside className="rounded-xl border border-brand/25 bg-[linear-gradient(135deg,#f6f2fc,#fff)] p-5" aria-label={title} data-for-you>
      <p className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-brand">
        <span className="size-1.5 rounded-full bg-iu-orange" aria-hidden />{lang === "ar" ? `لك — ${role}` : `For you — ${role}`}
      </p>
      <h2 className="mt-1.5 text-[16px] font-semibold text-brand-ink">{title}</h2>
      <div className="mt-3 text-[14px] text-ink">{children}</div>
    </aside>
  );
}

export function InfoNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-md border border-line bg-white px-4 py-3 text-[13px] leading-relaxed text-ink-soft">
      <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{children}
    </p>
  );
}

export function EventMeta({ e, lang }: { e: Item; lang: Lang }) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" aria-hidden />{fmtDate(e.startsAt ?? e.date, lang, { day: "numeric", month: "short", year: "numeric" })}</span>
      {e.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{tr(e.location, lang)}</span>}
    </span>
  );
}

export function LabIcon() { return <FlaskConical className="size-4" aria-hidden />; }

export function Portrait({ name, photo, size = "md" }: { name: string; photo?: string | null; size?: "md" | "lg" }) {
  const initials = name.replace(/^(Prof\.|Dr\.|Eng\.|Mr\.|Ms\.|أ\.د\.|د\.|م\.|أ\.)\s*/, "").split(/\s+/).slice(0, 2).map((p) => p[0]).join("");
  const cls = size === "lg" ? "size-40 text-4xl" : "size-16 text-lg";
  return photo ? (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-full border border-line", cls)}><Image src={photo} alt={name} fill sizes="160px" className="object-cover" /></span>
  ) : (
    <span className={cn("flex shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,var(--brand),var(--brand-ink))] font-display font-semibold text-white", cls)} role="img" aria-label={name}>{initials}</span>
  );
}

export const PARTNER_STATUS: Record<string, [string, string]> = { active: ["Active", "سارية"], under_renewal: ["Under renewal", "قيد التجديد"], completed: ["Completed", "منتهية"], proposed: ["Proposed", "مقترحة"] };

export const ACTIVITY_CATEGORIES: Record<string, [string, string]> = {
  club: ["Clubs", "الأندية"], competition: ["Competitions & hackathons", "المسابقات والهاكاثونات"], workshop: ["Workshops", "ورش العمل"],
  volunteering: ["Volunteering & community", "التطوع وخدمة المجتمع"], sports: ["Sports & culture", "الرياضة والثقافة"], career: ["Career & projects", "التطوير المهني والمشروعات"],
};
