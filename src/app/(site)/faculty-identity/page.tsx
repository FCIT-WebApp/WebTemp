import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { PageHeader, Section, tr } from "@/components/site/blocks";
import { PageSection } from "@/components/site/page-sections";
import { SourceNote } from "@/components/site/ui";

export const metadata: Metadata = { title: "Faculty identity", description: "Vision, mission, objectives, values, philosophy and strategic direction of the faculty." };

/** About, vision, mission, objectives, values, philosophy and strategic direction — one page. */
export default async function FacultyIdentityPage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const page = (await items("pages", ctx)).find((p) => p.slug === "faculty-identity");
  if (!page) notFound();
  const sections = (page.sections ?? []) as Record<string, any>[];
  const nav = sections.map((s) => ({ key: s.key, label: String(s[`title_${lang}`] ?? s.title_en) }));
  return (
    <>
      <PageHeader lang={lang} title={t("Faculty identity", "هوية الكلية")} eyebrow={t("About the faculty", "عن الكلية")} image="/campus/faculty-hero.jpg"
        summary={t("Who we are, what we aim for and the values that guide us.", "من نحن، وما نسعى إليه، والقيم التي توجهنا.")} crumbs={[{ label: t("Faculty identity", "هوية الكلية") }]}
        actions={allowedActions(viewer, [{ collection: "pages", mode: "edit", id: String(page.id), ids: [String(page.id)], label: { en: "Edit page", ar: "تعديل الصفحة" }, record: { departmentId: null } }])} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav aria-label={t("On this page", "في هذه الصفحة")} className="hidden lg:block">
            <ul className="sticky top-20 space-y-1 border-s-2 border-line ps-4 text-[14px]">
              {nav.map((n) => <li key={n.key}><a href={`#${n.key}`} className="block py-1 text-ink-soft hover:text-brand-ink">{n.label}</a></li>)}
            </ul>
          </nav>
          <div className="space-y-12">
            {page.summary && <p className="text-[17px] leading-relaxed text-ink">{tr(page.summary, lang)}</p>}
            {sections.map((s) => <div id={s.key} key={s.key} className="scroll-mt-20"><PageSection s={s} lang={lang} /></div>)}
            <SourceNote url={page.sourceUrl ?? null} lang={lang} />
          </div>
        </div>
      </Section>
    </>
  );
}
