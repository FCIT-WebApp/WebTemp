import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { getPublic, sameDept } from "@/server/content/site";
import { PageHeader, Section, tr, IllustrativeBadge, InfoNote, DraftBadge, Portrait } from "@/components/site/blocks";
import { PublicationItem, PublicationLinks, doiUrl } from "@/components/site/publications";
import { SourceNote } from "@/components/site/ui";
import { RANK_LABELS } from "@/content/illustrative";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublic("publications", (await params).slug);
  return { title: p ? String(p.title?.en ?? "Publication") : "Publication" };
}

const KIND: Record<string, [string, string]> = { journal: ["Journal article", "بحث في دورية"], conference: ["Conference paper", "بحث في مؤتمر"], book: ["Book", "كتاب"], chapter: ["Book chapter", "فصل في كتاب"], thesis: ["Thesis", "رسالة علمية"], other: ["Publication", "منشور"] };

export default async function PublicationPage({ params, searchParams }: Props) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const { slug } = await params;
  const [pubs, staff, projects, deps] = await Promise.all([items("publications", ctx), items("staff_members", ctx), items("research_projects", ctx), items("departments", ctx)]);
  const p = pubs.find((x) => x.slug === slug);
  if (!p) notFound();
  const authors = staff.filter((s) => (p.staffIds ?? []).includes(s.id));
  const project = projects.find((r) => r.id === p.projectId);
  const dep = deps.find((d) => sameDept(d.id, p.departmentId));
  const related = pubs.filter((x) => x.id !== p.id && (x.staffIds ?? []).some((id: string) => (p.staffIds ?? []).includes(id))).slice(0, 4);
  const kind = KIND[String(p.kind ?? "other")] ?? KIND.other;
  const rows: [string, React.ReactNode][] = [
    [t("Authors", "المؤلفون"), tr(p.authors, lang)],
    [t("Published in", "النشر"), tr(p.venue, lang)],
    [t("Year", "السنة"), p.year],
    [t("Type", "النوع"), t(...kind)],
    ...(p.doi ? [["DOI", <a key="doi" href={doiUrl(p.doi)} target="_blank" rel="noreferrer" className="text-brand hover:underline" dir="ltr">{p.doi}</a>] as [string, React.ReactNode]] : []),
    ...(dep ? [[t("Department", "القسم"), <Link key="d" href={`/academic/departments/${dep.slug}`} className="text-brand hover:underline">{tr(dep.name, lang)}</Link>] as [string, React.ReactNode]] : []),
    ...(project ? [[t("Research project", "المشروع البحثي"), <Link key="p" href={`/research/projects/${project.slug}`} className="text-brand hover:underline">{tr(project.title, lang)}</Link>] as [string, React.ReactNode]] : []),
  ];
  return (
    <>
      <PageHeader lang={lang} title={tr(p.title, lang)} eyebrow={t(...kind)}
        crumbs={[{ label: t("Research", "البحث العلمي"), href: "/research" }, { label: t("Publications", "المنشورات"), href: "/research#publications" }, { label: tr(p.title, lang) }]}
        badge={<>{p.illustrative && <IllustrativeBadge lang={lang} tone="dark" />}<DraftBadge status={p.status} lang={lang} /></>}
        actions={allowedActions(viewer, [{ collection: "publications", mode: "edit", id: String(p.id), ids: [String(p.id)], label: { en: "Edit publication", ar: "تعديل المنشور" }, record: { departmentId: p.departmentId ?? null, ownerId: p.ownerId ?? null } }])} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <article>
            <Link href="/research#publications" className="mb-6 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-brand hover:underline"><ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />{t("Back to Research", "العودة إلى البحث العلمي")}</Link>
            {p.illustrative && <div className="mb-6"><InfoNote>{t("Illustrative demonstration publication: it does not describe a real study and has no DOI or external record.", "منشور توضيحي لأغراض العرض: لا يصف دراسة حقيقية، وليس له معرّف DOI أو سجل خارجي.")}</InfoNote></div>}
            <dl className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white" data-bibliography>
              {rows.map(([k, v]) => (
                <div key={k} className="grid gap-1 px-5 py-3 sm:grid-cols-[160px_minmax(0,1fr)]"><dt className="text-[13px] font-semibold text-ink-soft">{k}</dt><dd className="text-[14.5px] text-ink">{v}</dd></div>
              ))}
            </dl>
            <div className="mt-6"><PublicationLinks p={p} lang={lang} details={false} /></div>
            {p.abstract ? (
              <section className="mt-9" data-abstract><h2 className="font-display text-[1.4rem] font-semibold text-brand-ink">{t("Abstract", "الملخص")}</h2><p className="mt-3 text-[15.5px] leading-relaxed text-ink">{tr(p.abstract, lang)}</p></section>
            ) : p.summary ? (
              <section className="mt-9" data-abstract>
                <h2 className="font-display text-[1.4rem] font-semibold text-brand-ink">{t("Summary", "نبذة")}</h2>
                <p className="mt-3 text-[15.5px] leading-relaxed text-ink">{tr(p.summary, lang)}</p>
                <p className="mt-2 text-[12.5px] text-ink-soft">{t("A short description by the faculty; the full abstract is on the publisher's page.", "وصف موجز من الكلية؛ الملخص الكامل في صفحة الناشر.")}</p>
              </section>
            ) : null}
            <SourceNote url={p.sourceUrl ?? null} lang={lang} />
          </article>
          <aside className="space-y-5">
            {authors.length > 0 && (
              <div className="rounded-xl border border-line bg-white p-5">
                <h2 className="text-[15px] font-semibold text-brand-ink">{t("Faculty authors", "المؤلفون من الكلية")}</h2>
                <ul className="mt-3 space-y-3">{authors.map((a) => (
                  <li key={a.id}><Link href={`/academic/faculty/${a.slug}`} className="flex items-center gap-3 hover:underline"><Portrait name={tr(a.name, lang)} photo={a.photo} />
                    <span><span className="block font-semibold text-ink">{tr(a.name, lang)}</span><span className="text-[12.5px] text-ink-soft">{tr(RANK_LABELS[a.rank as keyof typeof RANK_LABELS], lang)}</span></span></Link></li>
                ))}</ul>
              </div>
            )}
          </aside>
        </div>
      </Section>
      {related.length > 0 && (
        <Section tone="soft" title={t("More by the same authors", "منشورات أخرى للمؤلفين")}>
          <ul className="grid gap-4 md:grid-cols-2">{related.map((r) => <PublicationItem key={r.id} p={r} lang={lang} />)}</ul>
        </Section>
      )}
    </>
  );
}
