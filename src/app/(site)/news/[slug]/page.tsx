import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { getPublic, sameDept, sortByDateDesc } from "@/server/content/site";
import { PageHeader, Section, tr, ContentCard, MediaGallery, IllustrativeBadge, fmtDate, InfoNote, DraftBadge } from "@/components/site/blocks";
import { Prose } from "@/components/site/ui";
import { ShareButtons } from "@/components/site/share";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = await getPublic("news", (await params).slug);
  return n ? { title: String(n.title?.en), description: String(n.excerpt?.en ?? ""), openGraph: { title: String(n.title?.en), images: n.image ? [String(n.image)] : [] } } : { title: "News" };
}

export default async function NewsArticle({ params, searchParams }: Props) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const { slug } = await params;
  const [news, cats, deps, events] = await Promise.all([items("news", ctx), items("blog_categories", ctx), items("departments", ctx), items("events", ctx)]);
  const n = news.find((x) => x.slug === slug);
  if (!n) notFound();
  const dep = deps.find((d) => sameDept(d.id, n.departmentId));
  const ev = events.find((e) => e.id === n.eventId);
  const related = sortByDateDesc(news.filter((x) => x.id !== n.id && (x.categoryId === n.categoryId || (x.tags ?? []).some((g: string) => (n.tags ?? []).includes(g))))).slice(0, 3);
  return (
    <>
      <PageHeader lang={lang} title={tr(n.title, lang)} summary={tr(n.excerpt, lang)} eyebrow={tr(cats.find((c) => c.id === n.categoryId)?.name, lang)}
        crumbs={[{ label: t("News", "الأخبار"), href: "/news" }, { label: tr(n.title, lang) }]}
        badge={<>{n.illustrative && <IllustrativeBadge lang={lang} tone="dark" />}<DraftBadge status={n.status} lang={lang} /></>}
        actions={allowedActions(viewer, [{ collection: "news", mode: "edit", id: String(n.id), ids: [String(n.id)], label: { en: "Edit this news item", ar: "تعديل هذا الخبر" }, record: { departmentId: n.departmentId ?? null } }])} />
      <Section>
        <article className="mx-auto max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4 text-[13.5px] text-ink-soft">
            <span><time dateTime={n.date}>{fmtDate(n.date, lang)}</time>{n.author ? ` · ${n.author}` : ""}{dep ? <> · <Link href={`/academic/departments/${dep.slug}`} className="hover:underline">{tr(dep.name, lang)}</Link></> : null}</span>
            <ShareButtons title={tr(n.title, lang)} lang={lang} />
          </div>
          {n.image && <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-2xl"><Image src={n.image} alt={tr(n.imageAlt ?? n.title, lang)} fill priority sizes="768px" className="object-cover" /></div>}
          {n.illustrative && <div className="mt-6"><InfoNote>{t("Illustrative news item created to demonstrate the page design; it does not describe a real event.", "خبر توضيحي أُعد لعرض تصميم الصفحة، ولا يصف حدثاً حقيقياً.")}</InfoNote></div>}
          <Prose text={tr(n.body, lang)} className="mt-6" />
          {ev && <p className="mt-6 rounded-lg border border-line bg-brand-soft px-4 py-3 text-[14px]">{t("Related event: ", "فعالية مرتبطة: ")}<Link href={`/events/${ev.slug}`} className="font-semibold text-brand hover:underline">{tr(ev.title, lang)}</Link></p>}
          {(n.tags ?? []).length > 0 && <ul className="mt-6 flex flex-wrap gap-2" aria-label={t("Tags", "الوسوم")}>{n.tags.map((g: string) => <li key={g}><Link href={`/news?tag=${encodeURIComponent(g)}`} className="rounded-full border border-line px-3 py-1 text-[12.5px] text-ink-soft hover:border-brand hover:text-brand-ink">#{g}</Link></li>)}</ul>}
          {Array.isArray(n.links) && n.links.length > 0 && <ul className="mt-6 space-y-1 text-[14px]">{n.links.map((l: { url: string; label?: unknown }, i: number) => <li key={i}><a href={l.url} target="_blank" rel="noreferrer" className="text-brand hover:underline">{tr(l.label, lang) || l.url}</a></li>)}</ul>}
          <MediaGallery media={n.media} lang={lang} />
        </article>
      </Section>
      {related.length > 0 && (
        <Section tone="soft" title={t("Related news", "أخبار ذات صلة")}>
          <div className="grid gap-6 md:grid-cols-3">{related.map((r) => <ContentCard key={r.id} href={`/news/${r.slug}`} image={r.image} title={tr(r.title, lang)} lang={lang} illustrative={r.illustrative} meta={<time dateTime={r.date}>{fmtDate(r.date, lang)}</time>} />)}</div>
        </Section>
      )}
    </>
  );
}
