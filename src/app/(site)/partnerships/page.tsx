import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { pageCtx, items, one, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { PageHeader, Section, tr, FilterChips, IllustrativeBadge, InfoNote, DraftBadge, PARTNER_STATUS as STATUS } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Partnerships", description: "Industry, academic, research and community partnerships." };


export default async function PartnershipsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const ctx = await pageCtx(sp);
  const { lang, t, viewer } = ctx;
  const [partners, cats] = await Promise.all([items("partnerships", ctx), items("partnership_categories", ctx)]);
  const cat = one(sp, "category");
  const list = partners.filter((p) => !cat || p.categoryId === cat);
  return (
    <>
      <PageHeader lang={lang} title={t("Partnerships", "الشراكات")} eyebrow={t("Faculty", "الكلية")}
        summary={t("Cooperation with industry, universities, research centres and the community.", "التعاون مع الصناعة والجامعات ومراكز البحث والمجتمع.")} crumbs={[{ label: t("Partnerships", "الشراكات") }]}
        actions={allowedActions(viewer, [
          { collection: "partnerships", mode: "add", label: { en: "Add partnership", ar: "إضافة شراكة" }, defaults: { status: "draft", partnerStatus: "active" }, record: { departmentId: null } },
          { collection: "partnership_categories", mode: "manage", label: { en: "Categories", ar: "الفئات" }, record: { departmentId: null } },
        ])} />
      <Section>
        <div className="mb-8"><InfoNote>{t("No official partnership agreements have been published yet. The partners below are fictional, clearly labelled examples showing how agreements will be presented.", "لم تُنشر اتفاقيات شراكة رسمية بعد. الشركاء أدناه أمثلة وهمية معلَّمة بوضوح لعرض طريقة تقديم الاتفاقيات.")}</InfoNote></div>
        <FilterChips lang={lang} label={t("Partnership category", "فئة الشراكة")} param="category" active={cat} base="/partnerships" options={cats.map((c) => ({ value: String(c.id), label: tr(c.name, lang) }))} />
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((p) => (
            <li key={p.id}>
              <Link href={`/partnerships/${p.slug}`} className="flex h-full flex-col rounded-2xl border border-line bg-white p-5 hover:border-brand hover:shadow-sm">
                <span className="relative flex h-20 items-center justify-center rounded-lg bg-brand-soft">{p.logo ? <Image src={p.logo} alt="" fill sizes="240px" className="object-contain p-3" /> : null}</span>
                <span className="mt-4 font-semibold text-brand-ink">{tr(p.name, lang)}</span>
                <span className="mt-1 text-[12.5px] text-ink-soft">{tr(cats.find((c) => c.id === p.categoryId)?.name, lang)} · {t(...(STATUS[p.partnerStatus] ?? ["", ""]))}</span>
                <span className="mt-2 line-clamp-3 text-[13.5px] text-ink-soft">{tr(p.description, lang)}</span>
                <span className="mt-auto flex flex-wrap gap-1.5 pt-3">{p.illustrative && <IllustrativeBadge lang={lang} />}<DraftBadge status={p.status} lang={lang} /></span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
