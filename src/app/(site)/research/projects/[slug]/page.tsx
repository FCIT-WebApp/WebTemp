import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, FlaskConical } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { getPublic, sameDept } from "@/server/content/site";
import { PageHeader, Section, tr, IllustrativeBadge, InfoNote, DraftBadge, MediaGallery, Portrait, ContentCard, fmtDate } from "@/components/site/blocks";
import { PublicationItem } from "@/components/site/publications";
import { Prose } from "@/components/site/ui";
import { RANK_LABELS } from "@/content/illustrative";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublic("research_projects", (await params).slug);
  return { title: p ? String(p.title?.en ?? "Research project") : "Research project" };
}

export default async function ResearchProjectPage({ params, searchParams }: Props) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const { slug } = await params;
  const [projects, staff, labs, deps, pubs] = await Promise.all([items("research_projects", ctx), items("staff_members", ctx), items("labs", ctx), items("departments", ctx), items("publications", ctx)]);
  const p = projects.find((x) => x.slug === slug);
  if (!p) notFound();
  const dep = deps.find((d) => sameDept(d.id, p.departmentId));
  const lab = labs.find((l) => l.id === p.labId);
  const researchers = staff.filter((s) => (p.researcherIds ?? []).includes(s.id));
  const related = pubs.filter((x) => x.projectId === p.id || (p.publicationIds ?? []).includes(x.id));
  const others = projects.filter((x) => x.id !== p.id && (x.area === p.area || sameDept(x.departmentId, p.departmentId))).slice(0, 3);
  const mine = !!viewer && researchers.some((r) => r.profileId === viewer.id);
  return (
    <>
      <PageHeader lang={lang} title={tr(p.title, lang)} summary={tr(p.summary, lang)} image={p.image} eyebrow={t("Research project", "مشروع بحثي")}
        crumbs={[{ label: t("Research", "البحث العلمي"), href: "/research" }, { label: t("Projects", "المشروعات"), href: "/research#projects" }, { label: tr(p.title, lang) }]}
        badge={<>{p.illustrative && <IllustrativeBadge lang={lang} tone="dark" />}<DraftBadge status={p.status} lang={lang} /></>}
        actions={allowedActions(viewer, [{ collection: "research_projects", mode: "edit", id: String(p.id), ids: [String(p.id)], label: { en: "Edit project", ar: "تعديل المشروع" }, record: { departmentId: p.departmentId ?? null, ownerId: p.ownerId ?? null } }])} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <article>
            <Link href="/research#projects" className="mb-6 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-brand hover:underline"><ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />{t("Back to Research", "العودة إلى البحث العلمي")}</Link>
            {p.illustrative && <div className="mb-6"><InfoNote>{t("Illustrative research project for the demonstration platform; names, dates and outcomes are examples.", "مشروع بحثي توضيحي لمنصة العرض؛ الأسماء والتواريخ والنتائج أمثلة.")}</InfoNote></div>}
            <h2 className="font-display text-[1.45rem] font-semibold text-brand-ink">{t("About the project", "عن المشروع")}</h2>
            <Prose text={tr(p.description ?? p.summary, lang)} className="mt-3" />
            <MediaGallery media={p.media} lang={lang} title={t("Images", "الصور")} />
            {related.length > 0 && (
              <section className="mt-10" data-related-publications>
                <h2 className="font-display text-[1.4rem] font-semibold text-brand-ink">{t("Related publications", "منشورات ذات صلة")}</h2>
                <ul className="mt-4 space-y-3">{related.map((x) => <PublicationItem key={x.id} p={x} lang={lang} />)}</ul>
              </section>
            )}
          </article>
          <aside className="space-y-5">
            <dl className="rounded-xl border border-line bg-white p-5 text-[14px]" data-project-facts>
              <dt className="text-[12px] text-ink-soft">{t("Status", "الحالة")}</dt><dd className="font-semibold">{p.stage === "completed" ? t("Completed", "مكتمل") : p.stage === "proposed" ? t("Proposed", "مقترح") : t("Ongoing", "جارٍ")}</dd>
              {p.area && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Research area", "المجال البحثي")}</dt><dd className="font-semibold">{tr(p.area, lang)}</dd></>)}
              {dep && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Department", "القسم")}</dt><dd><Link href={`/academic/departments/${dep.slug}`} className="font-semibold text-brand hover:underline">{tr(dep.name, lang)}</Link></dd></>)}
              {lab && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Laboratory", "المعمل")}</dt><dd><Link href={`/academic/laboratories/${lab.slug}`} className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline"><FlaskConical className="size-4" aria-hidden />{tr(lab.name, lang)}</Link></dd></>)}
              {(p.start || p.end) && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Dates", "التواريخ")}</dt><dd className="inline-flex items-center gap-1.5 font-semibold"><CalendarDays className="size-4 text-brand" aria-hidden />{fmtDate(p.start, lang, { month: "short", year: "numeric" })}{p.end ? ` — ${fmtDate(p.end, lang, { month: "short", year: "numeric" })}` : ""}</dd></>)}
              {p.funder && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Funding", "التمويل")}</dt><dd>{tr(p.funder, lang)}</dd></>)}
            </dl>
            {researchers.length > 0 && (
              <div className="rounded-xl border border-line bg-white p-5" data-researchers>
                <h2 className="text-[15px] font-semibold text-brand-ink">{t("Researchers", "الباحثون")}</h2>
                <ul className="mt-3 space-y-3">{researchers.map((a) => (
                  <li key={a.id}><Link href={`/academic/faculty/${a.slug}`} className="flex items-center gap-3 hover:underline"><Portrait name={tr(a.name, lang)} photo={a.photo} />
                    <span><span className="block font-semibold text-ink">{tr(a.name, lang)}</span><span className="text-[12.5px] text-ink-soft">{tr(RANK_LABELS[a.rank as keyof typeof RANK_LABELS], lang)}</span></span></Link></li>
                ))}</ul>
                {mine && <p className="mt-3 text-[12.5px] font-semibold text-brand">{t("You are part of this project.", "أنت ضمن فريق هذا المشروع.")}</p>}
              </div>
            )}
          </aside>
        </div>
      </Section>
      {others.length > 0 && (
        <Section tone="soft" title={t("Related projects", "مشروعات ذات صلة")}>
          <div className="grid gap-6 md:grid-cols-3">{others.map((x) => <ContentCard key={x.id} href={`/research/projects/${x.slug}`} image={x.image} title={tr(x.title, lang)} text={tr(x.summary, lang)} lang={lang} illustrative={x.illustrative} status={x.status} meta={<span>{tr(x.area, lang)}</span>} />)}</div>
        </Section>
      )}
    </>
  );
}
