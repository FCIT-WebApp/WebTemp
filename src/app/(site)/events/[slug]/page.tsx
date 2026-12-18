import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, ExternalLink, UserRound } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { getPublic } from "@/server/content/site";
import { PageHeader, Section, tr, MediaGallery, IllustrativeBadge, EventMeta, fmtDate, InfoNote, DraftBadge, ContentCard } from "@/components/site/blocks";
import { Prose } from "@/components/site/ui";
import { ShareButtons } from "@/components/site/share";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getPublic("events", (await params).slug);
  return { title: e ? String(e.title?.en) : "Event" };
}

export default async function EventPage({ params, searchParams }: Props) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const { slug } = await params;
  const [events, news] = await Promise.all([items("events", ctx), items("news", ctx)]);
  const e = events.find((x) => x.slug === slug);
  if (!e) notFound();
  const reports = news.filter((n) => n.eventId === e.id);
  const past = String(e.endsAt ?? e.startsAt) < new Date().toISOString();
  return (
    <>
      <PageHeader lang={lang} title={tr(e.title, lang)} eyebrow={past ? t("Past event", "فعالية سابقة") : t("Upcoming event", "فعالية قادمة")}
        crumbs={[{ label: t("Events", "الفعاليات"), href: "/events" }, { label: tr(e.title, lang) }]}
        badge={<>{e.illustrative && <IllustrativeBadge lang={lang} tone="dark" />}<DraftBadge status={e.status} lang={lang} /></>}
        actions={allowedActions(viewer, [{ collection: "events", mode: "edit", id: String(e.id), ids: [String(e.id)], label: { en: "Edit event", ar: "تعديل الفعالية" }, record: { departmentId: e.departmentId ?? null } }])} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <article>
            {e.image && <div className="relative aspect-[16/9] overflow-hidden rounded-2xl"><Image src={e.image} alt="" fill priority sizes="800px" className="object-cover" /></div>}
            {e.illustrative && <div className="mt-6"><InfoNote>{t("Illustrative event created to demonstrate the page design.", "فعالية توضيحية أُعدت لعرض تصميم الصفحة.")}</InfoNote></div>}
            <Prose text={tr(e.description, lang)} className="mt-6" />
            {Array.isArray(e.agenda) && e.agenda.length > 0 && (
              <>
                <h2 className="mt-10 font-display text-[1.4rem] font-semibold text-brand-ink">{t("Agenda", "البرنامج")}</h2>
                <ol className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
                  {e.agenda.map((a: Record<string, unknown>, i: number) => <li key={i} className="flex gap-4 p-4 text-[14.5px]"><span className="inline-flex w-16 shrink-0 items-center gap-1 font-semibold text-brand" dir="ltr"><Clock className="size-3.5" aria-hidden />{String(a.time ?? "")}</span><span>{tr(a.title, lang)}</span></li>)}
                </ol>
              </>
            )}
            {Array.isArray(e.speakers) && e.speakers.length > 0 && (
              <>
                <h2 className="mt-10 font-display text-[1.4rem] font-semibold text-brand-ink">{t("Speakers", "المتحدثون")}</h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">{e.speakers.map((s: Record<string, unknown>, i: number) => (
                  <li key={i} className="flex items-center gap-3 rounded-xl border border-line bg-white p-4"><span className="flex size-11 items-center justify-center rounded-full bg-brand-soft text-brand" aria-hidden><UserRound className="size-5" /></span>
                    <span><span className="block font-semibold text-ink">{tr(s.name, lang)}</span><span className="text-[13px] text-ink-soft">{tr(s.role, lang)}</span></span></li>
                ))}</ul>
              </>
            )}
            <MediaGallery media={e.media} lang={lang} />
          </article>
          <aside className="space-y-5">
            <div className="rounded-xl border border-line bg-white p-5 text-[14px]">
              <p className="font-semibold text-brand-ink">{fmtDate(e.startsAt, lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
              <p className="mt-1 text-ink-soft" dir="ltr">{fmtDate(e.startsAt, lang, { hour: "2-digit", minute: "2-digit" })}{e.endsAt ? ` – ${fmtDate(e.endsAt, lang, { hour: "2-digit", minute: "2-digit" })}` : ""}</p>
              <div className="mt-3 text-[13px] text-ink-soft"><EventMeta e={e} lang={lang} /></div>
              {e.registrationUrl && !past && <a href={e.registrationUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-cta px-4 py-2 font-semibold text-white hover:bg-cta-hover">{t("Register", "التسجيل")} <ExternalLink className="size-3.5" aria-hidden /></a>}
              <div className="mt-4 border-t border-line pt-4"><ShareButtons title={tr(e.title, lang)} lang={lang} /></div>
            </div>
          </aside>
        </div>
      </Section>
      {reports.length > 0 && (
        <Section tone="soft" title={t("Coverage", "التغطية")}>
          <div className="grid gap-6 md:grid-cols-3">{reports.map((n) => <ContentCard key={n.id} href={`/news/${n.slug}`} image={n.image} title={tr(n.title, lang)} lang={lang} illustrative={n.illustrative} meta={<time>{fmtDate(n.date, lang)}</time>} />)}</div>
        </Section>
      )}
    </>
  );
}
