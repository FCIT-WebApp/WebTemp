import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { getPublic, sameDept, sortByDateDesc } from "@/server/content/site";
import { PageHeader, Section, tr, IllustrativeBadge, InfoNote, DraftBadge, MediaGallery, ContentCard, fmtDate, ACTIVITY_CATEGORIES } from "@/components/site/blocks";
import { Prose } from "@/components/site/ui";
import { ShareButtons } from "@/components/site/share";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await getPublic("student_activities", (await params).slug);
  return { title: a ? String(a.title?.en ?? "Student activity") : "Student activity" };
}

export default async function ActivityPage({ params, searchParams }: Props) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const { slug } = await params;
  const [acts, deps] = await Promise.all([items("student_activities", ctx), items("departments", ctx)]);
  const a = acts.find((x) => x.slug === slug);
  if (!a) notFound();
  const dep = deps.find((d) => sameDept(d.id, a.departmentId));
  const cat = ACTIVITY_CATEGORIES[String(a.category)];
  const related = sortByDateDesc(acts.filter((x) => x.id !== a.id && (x.category === a.category || sameDept(x.departmentId, a.departmentId)))).slice(0, 3);
  return (
    <>
      <PageHeader lang={lang} title={tr(a.title, lang)} summary={tr(a.summary, lang)} image={a.image} eyebrow={cat ? t(...cat) : t("Student activity", "نشاط طلابي")}
        crumbs={[{ label: t("Student activities", "الأنشطة الطلابية"), href: "/student-activities" }, { label: tr(a.title, lang) }]}
        badge={<>{a.illustrative && <IllustrativeBadge lang={lang} tone="dark" />}<DraftBadge status={a.status} lang={lang} /></>}
        actions={allowedActions(viewer, [{ collection: "student_activities", mode: "edit", id: String(a.id), ids: [String(a.id)], label: { en: "Edit activity", ar: "تعديل النشاط" }, record: { departmentId: a.departmentId ?? null } }])} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
          <article>
            <Link href="/student-activities" className="mb-6 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-brand hover:underline" data-back><ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />{t("Back to Student Activities", "العودة إلى الأنشطة الطلابية")}</Link>
            {a.illustrative && <div className="mb-6"><InfoNote>{t("Illustrative activity for the demonstration platform; it does not report a real event or achievement.", "نشاط توضيحي لمنصة العرض؛ لا يصف حدثاً أو إنجازاً حقيقياً.")}</InfoNote></div>}
            <Prose text={tr(a.body ?? a.summary, lang)} />
            <MediaGallery media={a.media} lang={lang} />
          </article>
          <aside className="space-y-5">
            <dl className="rounded-xl border border-line bg-white p-5 text-[14px]" data-activity-facts>
              {a.date && (<><dt className="text-[12px] text-ink-soft">{t("Date", "التاريخ")}</dt><dd className="inline-flex items-center gap-1.5 font-semibold"><CalendarDays className="size-4 text-brand" aria-hidden /><time dateTime={a.date}>{fmtDate(a.date, lang)}</time></dd></>)}
              {cat && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Category", "الفئة")}</dt><dd className="font-semibold"><Link href={`/student-activities?category=${a.category}`} className="text-brand hover:underline">{t(...cat)}</Link></dd></>)}
              {dep && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Department", "القسم")}</dt><dd><Link href={`/academic/departments/${dep.slug}`} className="font-semibold text-brand hover:underline">{tr(dep.name, lang)}</Link></dd></>)}
              {a.location && (<><dt className="mt-3 text-[12px] text-ink-soft">{t("Place", "المكان")}</dt><dd className="inline-flex items-center gap-1.5"><MapPin className="size-4 text-brand" aria-hidden />{tr(a.location, lang)}</dd></>)}
            </dl>
            <div className="rounded-xl border border-line bg-white p-5"><ShareButtons title={tr(a.title, lang)} lang={lang} /></div>
          </aside>
        </div>
      </Section>
      {related.length > 0 && (
        <Section tone="soft" title={t("Related activities", "أنشطة ذات صلة")}>
          <div className="grid gap-6 md:grid-cols-3">{related.map((x) => <ContentCard key={x.id} href={`/student-activities/${x.slug}`} image={x.image} title={tr(x.title, lang)} text={tr(x.summary, lang)} lang={lang} illustrative={x.illustrative} status={x.status} meta={<time dateTime={x.date}>{fmtDate(x.date, lang)}</time>} />)}</div>
        </Section>
      )}
    </>
  );
}
