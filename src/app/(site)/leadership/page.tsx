import type { Metadata } from "next";
import Link from "next/link";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { sameDept } from "@/server/content/site";
import { PageHeader, Section, tr, IllustrativeBadge, Portrait, InfoNote } from "@/components/site/blocks";
import { PageSection } from "@/components/site/page-sections";

export const metadata: Metadata = { title: "Faculty council & leadership", description: "Dean, vice deans, faculty council, organisational structure and committees." };

export default async function LeadershipPage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const [pages, staff, deps, committees] = await Promise.all([items("pages", ctx), items("staff_members", ctx), items("departments", ctx), items("committees", ctx)]);
  const page = pages.find((p) => p.slug === "leadership");
  const dean = staff.find((s) => s.id === "fp-dean");
  const council = staff.filter((s) => s.council);
  const heads = deps.map((d) => ({ d, head: staff.find((s) => s.id === d.headId) }));
  const sections = (page?.sections ?? []) as Record<string, any>[];
  const person = (id: string) => staff.find((s) => s.id === id);
  return (
    <>
      <PageHeader lang={lang} title={t("Faculty council & leadership", "مجلس الكلية والقيادة")} eyebrow={t("About the faculty", "عن الكلية")} crumbs={[{ label: t("Faculty council & leadership", "مجلس الكلية والقيادة") }]}
        summary={t("The people who lead the faculty, and how decisions are made.", "قيادات الكلية وكيفية اتخاذ القرار.")}
        actions={allowedActions(viewer, [
          ...(page ? [{ collection: "pages", mode: "edit" as const, id: String(page.id), ids: [String(page.id)], label: { en: "Edit page", ar: "تعديل الصفحة" }, record: { departmentId: null } }] : []),
          { collection: "staff_members", mode: "manage", label: { en: "Manage council members", ar: "إدارة أعضاء المجلس" }, record: { departmentId: null } },
        ])} />
      <Section title={t("Dean", "العميد")}>
        {dean && (
          <Link href="/dean-message" className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-6 hover:border-brand sm:flex-row sm:items-center">
            <Portrait name={tr(dean.name, lang)} photo={null} size="lg" />
            <span>
              <span className="block font-display text-[1.5rem] font-semibold text-brand-ink">{tr(dean.name, lang)}</span>
              <span className="mt-1 block text-[15px] text-ink-soft">{tr(dean.position, lang)}</span>
              <span className="mt-3 block text-[14px] font-semibold text-brand">{t("Read the Dean's page", "صفحة العميد")}</span>
            </span>
          </Link>
        )}
      </Section>
      {sections.filter((s) => s.kind === "positions").map((s) => <Section key={s.key} tone="soft"><PageSection s={s} lang={lang} /></Section>)}
      <Section id="council" title={t("Faculty Council", "مجلس الكلية")} intro={t("The Faculty Council is chaired by the Dean and includes the vice deans and the heads of departments.", "يرأس العميد مجلس الكلية ويضم الوكلاء ورؤساء الأقسام.")}>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-council>
          {council.map((m) => (
            <li key={m.id}>
              <Link href={`/academic/faculty/${m.slug}`} className="flex h-full items-center gap-4 rounded-xl border border-line bg-white p-4 hover:border-brand">
                <Portrait name={tr(m.name, lang)} photo={m.photo} />
                <span><span className="block font-semibold text-ink">{tr(m.name, lang)}</span><span className="block text-[13px] text-ink-soft">{tr(m.councilRole ?? m.position, lang)}</span>{m.illustrative && <IllustrativeBadge lang={lang} className="mt-1" />}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <Section tone="soft" id="structure" title={t("Organisational structure", "الهيكل التنظيمي")}>
        <div className="overflow-x-auto" role="figure" aria-label={t("Organisational chart", "الهيكل التنظيمي")}>
          <div className="mx-auto min-w-[720px] max-w-5xl text-center text-[13.5px]">
            <div className="mx-auto w-72 rounded-xl bg-brand px-4 py-3 font-semibold text-white">{t("Dean", "العميد")}<span className="block text-[12px] font-normal text-white/80">{dean ? tr(dean.name, lang) : ""}</span></div>
            <div className="mx-auto h-6 w-px bg-brand/40" aria-hidden />
            <div className="mx-auto w-72 rounded-xl border-2 border-brand bg-white px-4 py-2.5 font-semibold text-brand-ink">{t("Faculty Council", "مجلس الكلية")}</div>
            <div className="mx-auto h-6 w-px bg-brand/40" aria-hidden />
            <div className="grid grid-cols-4 gap-3 border-t-2 border-brand/30 pt-6">
              {heads.map(({ d, head }) => (
                <Link key={d.id} href={`/academic/departments/${d.slug}`} className="rounded-xl border border-line bg-white p-3 hover:border-brand">
                  <span className="block font-semibold text-brand-ink">{tr(d.name, lang)}</span>
                  <span className="mt-1 block text-[12px] text-ink-soft">{head ? tr(head.name, lang) : t("Head to be announced", "رئيس القسم يُعلن لاحقاً")}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-6"><InfoNote>{t("Heads of departments shown here are illustrative examples until the official assignments are published.", "رؤساء الأقسام المعروضون أمثلة توضيحية حتى نشر التكليفات الرسمية.")}</InfoNote></div>
      </Section>
      <Section id="committees" title={t("Committees", "اللجان")}>
        <div className="grid gap-5 md:grid-cols-3">
          {committees.map((c) => (
            <article key={c.id} className="rounded-xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-brand-ink">{tr(c.name, lang)}</h3>{c.illustrative && <IllustrativeBadge lang={lang} />}</div>
              <ul className="mt-3 space-y-1.5 text-[13.5px]">{(c.memberRefs ?? []).map((r: { staffId: string; position: string }) => {
                const p = person(r.staffId);
                return p ? <li key={r.staffId} className="flex justify-between gap-2"><Link href={`/academic/faculty/${p.slug}`} className="hover:underline">{tr(p.name, lang)}</Link><span className="text-ink-soft">{r.position === "chair" ? t("Chair", "الرئيس") : t("Member", "عضو")}</span></li> : null;
              })}</ul>
            </article>
          ))}
        </div>
        {sections.filter((s) => s.kind === "list").map((s) => <PageSection key={s.key} s={s} lang={lang} className="mt-8" />)}
      </Section>
    </>
  );
}
