import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { pageCtx, items, one, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { sameDept } from "@/server/content/site";
import { canOpen } from "@/lib/portal-access";
import { PageHeader, Section, tr, IllustrativeBadge, FilterChips, ForYou, InfoNote, DraftBadge } from "@/components/site/blocks";
import { PublicationItem } from "@/components/site/publications";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = { title: "Research", description: "Research areas, projects and publications of the faculty." };

export default async function ResearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const ctx = await pageCtx(sp);
  const { lang, t, viewer } = ctx;
  const [projects, pubs, deps, staff] = await Promise.all([items("research_projects", ctx), items("publications", ctx), items("departments", ctx), items("staff_members", ctx)]);
  const stage = one(sp, "stage");
  const list = projects.filter((p) => !stage || p.stage === stage);
  const areas = [...new Set(projects.map((p) => String(p.area ?? "")).filter(Boolean))];
  const mine = viewer ? staff.find((s) => s.profileId === viewer.id) : null;
  const myProjects = mine ? projects.filter((p) => (p.researcherIds ?? []).includes(mine.id)) : [];
  return (
    <>
      <PageHeader lang={lang} title={t("Research & innovation", "البحث والابتكار")} eyebrow={t("Research", "البحث العلمي")} image="/campus/faculty-lab.jpg"
        summary={t("Research areas, projects and publications from the faculty's departments and laboratories.", "مجالات البحث والمشروعات والمنشورات في أقسام الكلية ومعاملها.")} crumbs={[{ label: t("Research", "البحث العلمي") }]}
        actions={allowedActions(viewer, [
          { collection: "research_projects", mode: "add", label: { en: "Add research project", ar: "إضافة مشروع بحثي" }, defaults: { status: "draft", departmentId: viewer?.departmentId ?? null, stage: "ongoing" }, record: { departmentId: viewer?.departmentId ?? null } },
          { collection: "publications", mode: "add", label: { en: "Add publication", ar: "إضافة منشور" }, defaults: { status: "draft", departmentId: viewer?.departmentId ?? null }, record: { departmentId: viewer?.departmentId ?? null } },
        ])} />
      <Section id="areas" title={t("Research areas", "مجالات البحث")}>
        <ul className="flex flex-wrap gap-2">{areas.map((a) => <li key={a} className="rounded-full bg-brand-soft px-4 py-2 text-[14px] font-semibold text-brand-ink">{a}</li>)}</ul>
        {deps.length > 0 && (
          <div className="mt-8 grid gap-4 md:grid-cols-4">{deps.map((d) => (
            <Link key={d.id} href={`/academic/departments/${d.slug}#research`} className="rounded-xl border border-line bg-white p-4 hover:border-brand">
              <span className="block font-semibold text-brand-ink">{tr(d.name, lang)}</span>
              <span className="mt-1 block text-[13px] text-ink-soft">{(d.researchAreas ?? []).slice(0, 3).map((x: unknown) => tr(x, lang)).join(" · ")}</span>
            </Link>
          ))}</div>
        )}
      </Section>
      <Section tone="soft" id="projects" title={t("Research projects", "المشروعات البحثية")}>
        {viewer && (myProjects.length > 0 || canOpen(viewer.permissions, viewer.role, "research", "projects")) && (
          <div className="mb-8"><ForYou lang={lang} role={tr(viewer.roleLabel, lang)} title={t("Your research", "أبحاثك")}>
            {myProjects.length > 0 ? <p>{t(`You take part in ${myProjects.length} project(s) shown below.`, `تشارك في ${myProjects.length} مشروع معروض أدناه.`)}</p> : null}
            {canOpen(viewer.permissions, viewer.role, "research", "projects") && <Link className="text-brand hover:underline" href="/portal/research/projects">{t("Research portfolio (progress, funding, teams)", "محفظة البحث (التقدم والتمويل والفرق)")}</Link>}
          </ForYou></div>
        )}
        <FilterChips lang={lang} label={t("Project stage", "مرحلة المشروع")} param="stage" active={stage} base="/research" options={[{ value: "ongoing", label: t("Ongoing", "جارية") }, { value: "completed", label: t("Completed", "مكتملة") }]} />
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {list.map((p) => {
            const d = deps.find((x) => sameDept(x.id, p.departmentId));
            const people = staff.filter((s) => (p.researcherIds ?? []).includes(s.id));
            return (
              <article key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white sm:flex-row" data-project={p.slug}>
                {p.image && <div className="relative aspect-[16/10] sm:aspect-auto sm:w-48 sm:shrink-0"><Image src={p.image} alt="" fill sizes="200px" className="object-cover" /></div>}
                <div className="p-5">
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="rounded bg-brand-soft px-2 py-0.5 font-semibold text-brand-ink">{p.stage === "completed" ? t("Completed", "مكتمل") : t("Ongoing", "جارٍ")}</span>
                    {p.area && <span className="text-ink-soft">{p.area}</span>}
                    {p.illustrative && <IllustrativeBadge lang={lang} />}<DraftBadge status={p.status} lang={lang} />
                  </div>
                  <h3 className="mt-2 font-semibold leading-snug text-brand-ink"><Link href={`/research/projects/${p.slug}`} className="hover:underline">{tr(p.title, lang)}</Link></h3>
                  <p className="mt-1.5 text-[13.5px] text-ink-soft">{tr(p.summary, lang)}</p>
                  <p className="mt-3 text-[12.5px] text-ink-soft">{d ? tr(d.name, lang) : ""}{people.length ? ` · ${people.map((s) => tr(s.name, lang)).join(lang === "ar" ? "، " : ", ")}` : ""}</p>
                  <Link href={`/research/projects/${p.slug}`} className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-brand hover:underline" data-view-details>
                    {t("View Details", "عرض التفاصيل")}<ArrowRight className="size-4 rtl:rotate-180" aria-hidden /><span className="sr-only">: {tr(p.title, lang)}</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </Section>
      <Section id="publications" title={t("Publications", "المنشورات")}>
        <ul className="grid gap-4 md:grid-cols-2" data-publications>
          {[...pubs].sort((x, y) => Number(y.year ?? 0) - Number(x.year ?? 0)).map((p) => <PublicationItem key={p.id} p={p} lang={lang} />)}
        </ul>
        <div className="mt-6"><InfoNote>{t("Projects and publications marked as illustrative demonstrate the page design; they have no DOI or external link, and none is invented. Publications without that label are real, with their published DOIs.", "المشروعات والمنشورات المعلّمة بأنها توضيحية تعرض تصميم الصفحة، وليس لها معرّف DOI أو رابط خارجي ولا يُختلق أي منها. المنشورات غير المعلّمة حقيقية بمعرّفات DOI المنشورة.")}</InfoNote></div>
      </Section>
    </>
  );
}
