import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Briefcase, CheckCircle2, Target } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { getPublic, sameDept } from "@/server/content/site";
import { PageHeader, Section, tr, IllustrativeBadge, InfoNote, DocumentList, ContentCard, MoreLink, DraftBadge } from "@/components/site/blocks";
import { Prose, SourceNote } from "@/components/site/ui";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublic("programs", (await params).slug);
  return { title: p ? String(p.name?.en) : "Programme" };
}

export default async function ProgrammePage({ params, searchParams }: Props) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const { slug } = await params;
  const [programs, labs, docs, deps] = await Promise.all([items("programs", ctx), items("labs", ctx), items("academic_documents", ctx), items("departments", ctx)]);
  const p = programs.find((x) => x.slug === slug);
  if (!p) notFound();
  const pLabs = labs.filter((l) => (p.labIds ?? []).includes(l.id));
  const plans = docs.filter((d) => d.category === "study_plan" || d.programId === p.id);
  const actions = allowedActions(viewer, [
    { collection: "programs", mode: "edit", id: String(p.id), label: { en: "Edit programme", ar: "تعديل البرنامج" }, record: { departmentId: p.dep ?? viewer?.departmentId ?? null } },
    { collection: "academic_documents", mode: "add", label: { en: "Upload study plan", ar: "رفع خطة دراسية" }, defaults: { category: "study_plan", programId: p.id, status: "draft" }, record: { departmentId: viewer?.departmentId ?? null } },
  ]);
  const List = ({ list, icon: Icon }: { list: unknown[]; icon: React.ElementType }) => (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2">{list.map((x, i) => <li key={i} className="flex gap-3 rounded-lg border border-line bg-white p-4 text-[14px]"><Icon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{tr(x, lang)}</li>)}</ul>
  );
  return (
    <>
      <PageHeader lang={lang} title={tr(p.name, lang)} summary={tr(p.summary, lang)} image={p.image} eyebrow={t("Bachelor's programme", "برنامج البكالوريوس")}
        crumbs={[{ label: t("Academic", "الشؤون الأكاديمية"), href: "/academic" }, { label: t("Programmes", "البرامج"), href: "/academic/programmes" }, { label: tr(p.name, lang) }]}
        badge={<>{p.illustrative && <IllustrativeBadge lang={lang} tone="dark" />}<DraftBadge status={p.status} lang={lang} /></>} actions={actions} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            {p.illustrativeNote && <div className="mb-6"><InfoNote>{tr(p.illustrativeNote, lang)}</InfoNote></div>}
            <h2 className="font-display text-[1.45rem] font-semibold text-brand-ink">{t("Programme overview", "نظرة عامة")}</h2>
            <Prose text={tr(p.description, lang)} className="mt-3" />
            {Array.isArray(p.objectives) && (<><h2 className="mt-10 font-display text-[1.35rem] font-semibold text-brand-ink">{t("Programme objectives", "أهداف البرنامج")}</h2><List list={p.objectives} icon={Target} /></>)}
            {Array.isArray(p.outcomes) && (<><h2 className="mt-10 font-display text-[1.35rem] font-semibold text-brand-ink">{t("Learning outcomes", "مخرجات التعلم")}</h2><List list={p.outcomes} icon={CheckCircle2} /></>)}
            {Array.isArray(p.curriculum) && (
              <>
                <h2 className="mt-10 font-display text-[1.35rem] font-semibold text-brand-ink">{t("Curriculum structure", "هيكل المنهج")}</h2>
                <ol className="mt-4 space-y-3">{p.curriculum.map((c: Record<string, unknown>, i: number) => (
                  <li key={i} className="flex gap-4 rounded-lg border border-line bg-white p-4"><span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-[13px] font-bold text-white">{i + 1}</span><span><span className="block font-semibold text-ink">{tr(c.title, lang)}</span><span className="text-[13.5px] text-ink-soft">{tr(c.body, lang)}</span></span></li>
                ))}</ol>
              </>
            )}
            {Array.isArray(p.careerPaths) && (<><h2 className="mt-10 font-display text-[1.35rem] font-semibold text-brand-ink">{t("Career opportunities", "الفرص المهنية")}</h2><List list={p.careerPaths} icon={Briefcase} /></>)}
            <SourceNote url={p.sourceUrl ?? null} lang={lang} />
          </div>
          <aside className="space-y-5">
            <dl className="rounded-xl border border-line bg-white p-5 text-[14px]">
              <dt className="text-[12px] text-ink-soft">{t("Degree", "الدرجة")}</dt><dd className="font-semibold">{t("Bachelor of Science", "بكالوريوس العلوم")}</dd>
              <dt className="mt-3 text-[12px] text-ink-soft">{t("Credit hours", "الساعات المعتمدة")}</dt><dd className="font-semibold">{p.credits}</dd>
              <dt className="mt-3 text-[12px] text-ink-soft">{t("Language of instruction", "لغة التدريس")}</dt><dd className="font-semibold">{t("English", "الإنجليزية")}</dd>
              <dt className="mt-3 text-[12px] text-ink-soft">{t("Specialisations", "التخصصات")}</dt><dd className="font-semibold">{(p.tracks ?? []).map((x: unknown) => tr(x, lang)).join(" · ")}</dd>
              <dt className="mt-3 text-[12px] text-ink-soft">{t("Departments", "الأقسام")}</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">{deps.filter((d) => (p.departments ?? []).some((x: string) => sameDept(x, d.id))).map((d) => <Link key={d.id} href={`/academic/departments/${d.slug}`} className="rounded bg-brand-soft px-2 py-0.5 text-[12.5px] text-brand-ink hover:underline">{tr(d.name, lang)}</Link>)}</dd>
            </dl>
          </aside>
        </div>
      </Section>
      <Section tone="soft" id="study-plans" title={t("Study plans", "الخطط الدراسية")} action={<MoreLink href="/academic/study-plans">{t("All study plans", "كل الخطط الدراسية")}</MoreLink>}>
        <DocumentList docs={plans} lang={lang} />
      </Section>
      {pLabs.length > 0 && (
        <Section id="labs" title={t("Laboratories used by the programme", "معامل البرنامج")}>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{pLabs.map((l) => <ContentCard key={l.id} href={`/academic/laboratories/${l.slug}`} image={l.image} title={tr(l.name, lang)} lang={lang} illustrative={l.illustrative} />)}</div>
        </Section>
      )}
    </>
  );
}
