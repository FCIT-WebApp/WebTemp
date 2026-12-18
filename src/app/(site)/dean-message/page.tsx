import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Quote, UserRound } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { PageHeader, Section, tr } from "@/components/site/blocks";
import { PageSection } from "@/components/site/page-sections";
import { Prose, SourceNote } from "@/components/site/ui";

export const metadata: Metadata = { title: "Dean's message", description: "Message from the Dean of the Faculty of Computers & Information Technology." };

/**
 * The Dean's name, title and biography are verified (iu.edu.eg). The message
 * itself is shown only once the Dean's office provides and approves it: no
 * text is written on the Dean's behalf, and no photograph is reproduced.
 */
export default async function DeanMessagePage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const [pages, staff] = await Promise.all([items("pages", ctx), items("staff_members", ctx)]);
  const page = pages.find((p) => p.slug === "dean-message");
  const dean = staff.find((s) => s.id === "fp-dean" || s.slug === "lamiaa-elrefaei");
  if (!page || !dean) notFound();
  const sections = (page.sections ?? []) as Record<string, any>[];
  const message = sections.find((s) => s.key === "message");
  const rest = sections.filter((s) => s.key !== "message");
  const name = tr(dean.name, lang);
  return (
    <>
      <PageHeader lang={lang} title={t("Dean's message", "كلمة العميد")} eyebrow={t("About the faculty", "عن الكلية")} crumbs={[{ label: t("Dean's message", "كلمة العميد") }]}
        actions={allowedActions(viewer, [{ collection: "pages", mode: "edit", id: String(page.id), ids: [String(page.id)], label: { en: "Edit message page", ar: "تعديل صفحة الكلمة" }, record: { departmentId: null } }])} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[380px_minmax(0,1fr)]">
          <figure className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="relative flex aspect-[4/5] items-center justify-center bg-[linear-gradient(160deg,var(--brand-deep),var(--brand))]" role="img" aria-label={t(`Portrait placeholder for ${name}`, `صورة رمزية لـ ${name}`)}>
              <UserRound className="size-28 text-white/35" aria-hidden />
              <span className="absolute inset-x-0 bottom-0 bg-black/25 px-4 py-2 text-center text-[11.5px] text-white/85">{t("Official portrait to be added by the Dean's office", "تُضاف الصورة الرسمية من مكتب العميد")}</span>
            </div>
            <figcaption className="p-6">
              <p className="font-display text-[1.4rem] font-semibold text-brand-ink">{name}</p>
              <p className="mt-1 text-[14px] text-ink-soft">{tr(dean.position, lang)}</p>
            </figcaption>
          </figure>
          <div>
            {/* The message is published only when the Dean's office provides it;
                nothing is written on the Dean's behalf. */}
            {message && !message.pending && (
              <div className="mb-8 rounded-2xl border border-line bg-white p-7" data-section="message">
                <Quote className="size-9 text-iu-orange" aria-hidden />
                <h2 className="mt-3 font-display text-[1.7rem] font-semibold text-brand-ink">{t("Message from the Dean", "كلمة العميد")}</h2>
                <Prose text={String(message[`body_${lang}`] ?? message.body_en)} className="mt-4" />
              </div>
            )}
            <div className="rounded-2xl border border-line bg-white p-7" data-section="biography">
              <h2 className="font-display text-[1.45rem] font-semibold text-brand-ink">{t("Biography", "السيرة الذاتية")}</h2>
              <Prose text={tr(dean.bio, lang)} className="mt-3" />
              {dean.specialization && <p className="mt-4 text-[14px] text-ink-soft"><strong className="text-ink">{t("Research interests: ", "الاهتمامات البحثية: ")}</strong>{tr(dean.specialization, lang)}</p>}
              <SourceNote url={dean.sourceUrl ?? page.sourceUrl ?? null} lang={lang} />
              <Link href={`/academic/faculty/${dean.slug}`} className="mt-4 inline-block text-[14px] font-semibold text-brand hover:underline">{t("Faculty profile", "الملف الأكاديمي")}</Link>
            </div>
            {rest.map((s) => <PageSection key={s.key} s={s} lang={lang} className="mt-8" />)}
          </div>
        </div>
      </Section>
    </>
  );
}
