import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { getPublic } from "@/server/content/site";
import { PageHeader, Section, tr, IllustrativeBadge, MediaGallery, InfoNote, fmtDate, DraftBadge, PARTNER_STATUS as STATUS } from "@/components/site/blocks";
import { Prose } from "@/components/site/ui";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublic("partnerships", (await params).slug);
  return { title: p ? String(p.name?.en) : "Partnership" };
}

export default async function PartnerPage({ params, searchParams }: Props) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const { slug } = await params;
  const [partners, cats] = await Promise.all([items("partnerships", ctx), items("partnership_categories", ctx)]);
  const p = partners.find((x) => x.slug === slug);
  if (!p) notFound();
  const lists: [string, string, unknown[]][] = [["Areas of cooperation", "مجالات التعاون", p.areas ?? []], ["Joint activities", "الأنشطة المشتركة", p.activities ?? []], ["Benefits", "المزايا", p.benefits ?? []]];
  return (
    <>
      <PageHeader lang={lang} title={tr(p.name, lang)} eyebrow={tr(cats.find((c) => c.id === p.categoryId)?.name, lang)}
        crumbs={[{ label: t("Partnerships", "الشراكات"), href: "/partnerships" }, { label: tr(p.name, lang) }]}
        badge={<>{p.illustrative && <IllustrativeBadge lang={lang} tone="dark" />}<DraftBadge status={p.status} lang={lang} /></>}
        actions={allowedActions(viewer, [{ collection: "partnerships", mode: "edit", id: String(p.id), ids: [String(p.id)], label: { en: "Edit partnership", ar: "تعديل الشراكة" }, record: { departmentId: null } }])} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div>
            {p.illustrative && <div className="mb-6"><InfoNote>{t("Fictional organisation used as an illustrative example. No agreement exists.", "جهة وهمية مستخدمة كمثال توضيحي، ولا توجد اتفاقية فعلية.")}</InfoNote></div>}
            <Prose text={tr(p.description, lang)} />
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {lists.filter(([, , v]) => v.length).map(([en, ar, v]) => (
                <div key={en} className="rounded-xl border border-line bg-white p-5"><h2 className="font-semibold text-brand-ink">{t(en, ar)}</h2>
                  <ul className="mt-3 space-y-1.5 text-[14px]">{v.map((x, i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 size-4 text-brand" aria-hidden />{tr(x, lang)}</li>)}</ul></div>
              ))}
            </div>
            <MediaGallery media={p.media} lang={lang} />
          </div>
          <aside className="space-y-4">
            <div className="relative flex h-36 items-center justify-center rounded-2xl border border-line bg-brand-soft">{p.logo && <Image src={p.logo} alt={tr(p.name, lang)} fill sizes="300px" className="object-contain p-6" />}</div>
            <dl className="rounded-xl border border-line bg-white p-5 text-[14px]">
              <dt className="text-[12px] text-ink-soft">{t("Agreement status", "حالة الاتفاقية")}</dt><dd className="font-semibold">{t(...(STATUS[p.partnerStatus] ?? ["—", "—"]))}</dd>
              {p.startDate && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Period", "المدة")}</dt><dd className="font-semibold">{fmtDate(p.startDate, lang)}{p.endDate ? ` — ${fmtDate(p.endDate, lang)}` : ""}</dd></>)}
              {p.website && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Website", "الموقع")}</dt><dd><a href={p.website} target="_blank" rel="noreferrer" className="text-brand hover:underline">{p.website}</a></dd></>)}
            </dl>
          </aside>
        </div>
      </Section>
    </>
  );
}
