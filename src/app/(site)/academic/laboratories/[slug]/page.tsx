import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Monitor, Users } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { getPublic, sameDept } from "@/server/content/site";
import { canOpen } from "@/lib/portal-access";
import { PageHeader, Section, tr, IllustrativeBadge, MediaGallery, ForYou, InfoNote, DraftBadge } from "@/components/site/blocks";
import { Prose } from "@/components/site/ui";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await getPublic("labs", (await params).slug);
  return { title: l ? String(l.name?.en) : "Laboratory" };
}

export default async function LabPage({ params, searchParams }: Props) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const { slug } = await params;
  const [labs, deps, research, staff] = await Promise.all([items("labs", ctx), items("departments", ctx), items("research_projects", ctx), items("staff_members", ctx)]);
  const l = labs.find((x) => x.slug === slug);
  if (!l) notFound();
  const d = deps.find((x) => sameDept(x.id, l.dep));
  const resp = staff.find((s) => s.id === l.responsibleId);
  const rel = research.filter((r) => r.labId === l.id || (l.researchIds ?? []).includes(r.id));
  const rec = { departmentId: l.dep ?? null };
  const lists: [string, string, unknown[] | undefined][] = [
    ["Facilities", "المرافق", l.facilities], ["Equipment", "التجهيزات", l.equipment], ["Applications", "التطبيقات", l.applications], ["Courses", "المقررات", l.courses],
  ];
  return (
    <>
      <PageHeader lang={lang} title={tr(l.name, lang)} summary={d ? tr(d.name, lang) : null} image={l.image} eyebrow={t("Laboratory", "معمل")}
        crumbs={[{ label: t("Academic", "الشؤون الأكاديمية"), href: "/academic" }, { label: t("Laboratories", "المعامل"), href: "/academic/laboratories" }, { label: tr(l.name, lang) }]}
        badge={<>{l.illustrative && <IllustrativeBadge lang={lang} tone="dark" />}<DraftBadge status={l.status} lang={lang} /></>}
        actions={allowedActions(viewer, [{ collection: "labs", mode: "edit", id: String(l.id), ids: [String(l.id)], label: { en: "Edit laboratory", ar: "تعديل المعمل" }, record: rec }])} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            {l.illustrative && <div className="mb-6"><InfoNote>{t("Illustrative laboratory profile; equipment lists are verified before publication of official content.", "ملف معمل توضيحي؛ يتم التحقق من قوائم التجهيزات قبل نشر المحتوى الرسمي.")}</InfoNote></div>}
            <h2 className="font-display text-[1.45rem] font-semibold text-brand-ink">{t("Overview", "نظرة عامة")}</h2>
            <Prose text={tr(l.overview, lang)} className="mt-3" />
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {lists.filter(([, , v]) => Array.isArray(v) && v.length).map(([en, ar, v]) => (
                <div key={en} className="rounded-xl border border-line bg-white p-5">
                  <h3 className="font-semibold text-brand-ink">{t(en, ar)}</h3>
                  <ul className="mt-3 space-y-1.5 text-[14px]">{(v as unknown[]).map((x, i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{tr(x, lang)}</li>)}</ul>
                </div>
              ))}
            </div>
            <MediaGallery media={l.media} lang={lang} />
            {rel.length > 0 && (
              <>
                <h2 className="mt-10 font-display text-[1.35rem] font-semibold text-brand-ink">{t("Related research", "أبحاث مرتبطة")}</h2>
                <ul className="mt-4 space-y-2">{rel.map((r) => <li key={r.id} className="rounded-lg border border-line bg-white px-4 py-3 text-[14px]"><Link href={`/research/projects/${r.slug}`} className="font-semibold hover:underline">{tr(r.title, lang)}</Link> {r.illustrative && <IllustrativeBadge lang={lang} />}</li>)}</ul>
              </>
            )}
          </div>
          <aside className="space-y-5">
            <dl className="rounded-xl border border-line bg-white p-5 text-[14px]">
              <dt className="text-[12px] text-ink-soft">{t("Status", "الحالة")}</dt><dd className="font-semibold">{l.operational === "maintenance" ? t("Under maintenance", "تحت الصيانة") : t("Operational", "يعمل")}</dd>
              {l.room && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Room", "القاعة")}</dt><dd className="font-semibold">{l.room}</dd></>)}
              {l.capacity && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Capacity", "السعة")}</dt><dd className="inline-flex items-center gap-1.5 font-semibold"><Users className="size-4 text-brand" aria-hidden />{l.capacity}</dd></>)}
              {l.pcs && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Workstations", "محطات العمل")}</dt><dd className="inline-flex items-center gap-1.5 font-semibold"><Monitor className="size-4 text-brand" aria-hidden />{l.pcs}</dd></>)}
              {resp && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Responsible", "المسؤول")}</dt><dd><Link href={`/academic/faculty/${resp.slug}`} className="font-semibold text-brand hover:underline">{tr(resp.name, lang)}</Link></dd></>)}
            </dl>
            {viewer && canOpen(viewer.permissions, viewer.role, "labs", "directory") && (
              <ForYou lang={lang} role={tr(viewer.roleLabel, lang)} title={t("Lab operations", "تشغيل المعامل")}>
                <ul className="space-y-1.5">
                  <li><Link className="text-brand hover:underline" href="/portal/labs/directory">{t("Bookings & utilisation", "الحجوزات ونسب الاستخدام")}</Link></li>
                  {canOpen(viewer.permissions, viewer.role, "labs", "maintenance") && <li><Link className="text-brand hover:underline" href="/portal/labs/maintenance">{t("Maintenance requests", "طلبات الصيانة")}</Link></li>}
                </ul>
              </ForYou>
            )}
          </aside>
        </div>
      </Section>
    </>
  );
}
