import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, Clock, Languages } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { PageHeader, Section, tr, IllustrativeBadge, ForYou, InfoNote, DraftBadge } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Academic programmes", description: "Bachelor's programme in Computers & Information Technology and its specialisations." };

export default async function ProgrammesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const programs = await items("programs", ctx);
  const students = viewer?.role === "student" ? await import("@/server/actions/records").then((m) => m.listRecords("students")).then((r) => (r.ok ? r.items ?? [] : [])).catch(() => []) : [];
  const me = (students as Record<string, unknown>[])[0];
  return (
    <>
      <PageHeader lang={lang} title={t("Academic programmes", "البرامج الأكاديمية")} eyebrow={t("Academic", "الشؤون الأكاديمية")}
        summary={t("Undergraduate study at the Faculty of Computers & Information Technology.", "الدراسة الجامعية بكلية الحاسبات وتكنولوجيا المعلومات.")}
        crumbs={[{ label: t("Academic", "الشؤون الأكاديمية"), href: "/academic" }, { label: t("Programmes", "البرامج") }]}
        actions={allowedActions(viewer, [{ collection: "programs", mode: "manage", label: { en: "Manage programmes", ar: "إدارة البرامج" }, record: { departmentId: viewer?.departmentId ?? null } }])} />
      <Section>
        {me && viewer && (
          <div className="mb-8"><ForYou lang={lang} role={tr(viewer.roleLabel, lang)} title={t("Your programme", "برنامجك")}>
            <p>{t("Specialisation", "التخصص")}: <strong>{String(me.track ?? "—")}</strong> · {t("Level", "المستوى")} {String(me.level ?? "—")}</p>
            <p className="mt-1"><Link href="/academic/study-plans" className="text-brand hover:underline">{t("View your study plan", "عرض خطتك الدراسية")}</Link></p>
          </ForYou></div>
        )}
        <div className="space-y-6">
          {programs.map((p) => (
            <article key={p.id} className="group relative grid overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-[380px_minmax(0,1fr)]">
              {p.image && <div className="relative min-h-56"><Image src={p.image} alt="" fill sizes="380px" className="object-cover" /></div>}
              <div className="p-7">
                <div className="flex flex-wrap gap-2">{p.illustrative && <IllustrativeBadge lang={lang} />}<DraftBadge status={p.status} lang={lang} /></div>
                <h2 className="mt-3 font-display text-[1.6rem] font-semibold leading-snug text-brand-ink">
                  <Link href={`/academic/programmes/${p.slug}`} className="after:absolute after:inset-0">{tr(p.name, lang)}</Link>
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{tr(p.summary, lang)}</p>
                <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-ink">
                  {p.credits && <li className="inline-flex items-center gap-1.5"><BookOpen className="size-4 text-brand" aria-hidden />{p.credits} {t("credit hours", "ساعة معتمدة")}</li>}
                  {p.language && <li className="inline-flex items-center gap-1.5"><Languages className="size-4 text-brand" aria-hidden />{t(`Taught in ${p.language}`, "يُدرَّس باللغة الإنجليزية")}</li>}
                  <li className="inline-flex items-center gap-1.5"><Clock className="size-4 text-brand" aria-hidden />{t("Bachelor's degree", "درجة البكالوريوس")}</li>
                </ul>
                {Array.isArray(p.tracks) && <ul className="mt-5 flex flex-wrap gap-2">{p.tracks.map((x: unknown, i: number) => <li key={i} className="rounded-full bg-brand-soft px-3 py-1.5 text-[13px] font-semibold text-brand-ink">{tr(x, lang)}</li>)}</ul>}
              </div>
            </article>
          ))}
        </div>
        <div className="mt-8"><InfoNote>{t("The faculty's website lists undergraduate study only. Programme facts (name, credit hours, language, specialisations) are verified on iu.edu.eg.", "يعرض موقع الكلية الدراسة الجامعية فقط، وبيانات البرنامج (الاسم والساعات واللغة والتخصصات) موثقة من موقع الجامعة.")}</InfoNote></div>
      </Section>
    </>
  );
}
