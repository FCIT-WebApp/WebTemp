import type { Metadata } from "next";
import { pageCtx, items, one, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { sortByDateDesc } from "@/server/content/site";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader, Section, tr, FilterChips, IllustrativeBadge, fmtDate, DraftBadge, ACTIVITY_CATEGORIES as CATS } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Student activities", description: "Clubs, competitions, workshops and volunteering." };


export default async function ActivitiesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const ctx = await pageCtx(sp);
  const { lang, t, viewer } = ctx;
  const acts = sortByDateDesc(await items("student_activities", ctx));
  const cat = one(sp, "category");
  const list = acts.filter((a) => !cat || a.category === cat);
  const present = [...new Set(acts.map((a) => String(a.category)))].filter((c) => CATS[c]);
  return (
    <>
      <PageHeader lang={lang} title={t("Student activities", "الأنشطة الطلابية")} eyebrow={t("Student life", "الحياة الطلابية")} image="/campus/faculty-students.jpg" crumbs={[{ label: t("Student activities", "الأنشطة الطلابية") }]}
        summary={t("Learning beyond the classroom: clubs, hackathons, workshops, volunteering and career events.", "تعلّم خارج القاعة: أندية وهاكاثونات وورش عمل وتطوع وفعاليات مهنية.")}
        actions={allowedActions(viewer, [
          { collection: "student_activities", mode: "add", label: { en: "Add activity", ar: "إضافة نشاط" }, defaults: { status: "draft" }, record: { departmentId: viewer?.departmentId ?? null } },
          { collection: "student_activities", mode: "manage", label: { en: "Manage activities", ar: "إدارة الأنشطة" }, record: { departmentId: viewer?.departmentId ?? null } },
        ])} />
      <Section>
        <FilterChips lang={lang} label={t("Activity type", "نوع النشاط")} param="category" active={cat} base="/student-activities" options={present.map((c) => ({ value: c, label: t(...CATS[c]) }))} />
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3" data-activities>
          {list.map((a) => (
            <article key={a.id} className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white" data-activity={a.slug}>
              {a.image && <div className="relative aspect-[16/10] overflow-hidden"><Image src={a.image} alt="" fill sizes="(min-width:1024px) 400px, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" /></div>}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-soft">
                  <span className="rounded bg-brand-soft px-2 py-0.5 font-semibold text-brand-ink">{CATS[a.category] ? t(...CATS[a.category]) : a.category}</span>
                  {a.date && <time dateTime={a.date}>{fmtDate(a.date, lang)}</time>}
                  {a.illustrative && <IllustrativeBadge lang={lang} />}<DraftBadge status={a.status} lang={lang} />
                </div>
                <h2 className="mt-2 text-[17px] font-semibold leading-snug text-brand-ink">{tr(a.title, lang)}</h2>
                <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-ink-soft">{tr(a.summary, lang)}</p>
                <Link href={`/student-activities/${a.slug}`} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[13.5px] font-semibold text-brand after:absolute after:inset-0 hover:underline" data-view-details>
                  {t("View Details", "عرض التفاصيل")}<ArrowRight className="size-4 rtl:rotate-180" aria-hidden /><span className="sr-only">: {tr(a.title, lang)}</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </Section>
    </>
  );
}
