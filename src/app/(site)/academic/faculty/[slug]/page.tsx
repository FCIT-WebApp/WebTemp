import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, ExternalLink, GraduationCap, Mail, MapPin } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { sameDept, getPublic } from "@/server/content/site";
import { PageHeader, Section, tr, ForYou, IllustrativeBadge, Portrait, InfoNote, DraftBadge } from "@/components/site/blocks";
import { Prose, SourceNote } from "@/components/site/ui";
import { RANK_LABELS } from "@/content/illustrative";
import { PublicationItem } from "@/components/site/publications";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublic("staff_members", (await params).slug);
  return { title: p ? String(p.name?.en ?? "Faculty profile") : "Faculty profile" };
}

export default async function FacultyProfile({ params, searchParams }: Props) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const { slug } = await params;
  const [staff, deps, pubs, research] = await Promise.all([items("staff_members", ctx), items("departments", ctx), items("publications", ctx), items("research_projects", ctx)]);
  const p = staff.find((s) => s.slug === slug);
  if (!p) notFound();
  const d = deps.find((x) => sameDept(x.id, p.dep));
  const isMe = !!viewer && p.profileId === viewer.id;
  const myPubs = pubs.filter((x) => Array.isArray(x.staffIds) && x.staffIds.includes(p.id));
  const myResearch = research.filter((x) => Array.isArray(x.researcherIds) && x.researcherIds.includes(p.id));
  const rec = { departmentId: p.dep ?? null, ownerId: p.profileId ?? null };
  const actions = allowedActions(viewer, [{ collection: "staff_members", mode: "edit", id: String(p.id), ids: [String(p.id)], label: isMe ? { en: "Edit my profile", ar: "تعديل ملفي" } : { en: "Edit profile", ar: "تعديل الملف" }, record: rec }]);
  const name = tr(p.name, lang);

  return (
    <>
      <PageHeader lang={lang} title={name} summary={tr(p.position, lang)} eyebrow={tr(RANK_LABELS[p.rank as keyof typeof RANK_LABELS], lang)}
        crumbs={[{ label: t("Academic", "الشؤون الأكاديمية"), href: "/academic" }, { label: t("Faculty members", "أعضاء هيئة التدريس"), href: "/academic/faculty" }, { label: name }]}
        badge={<>{p.illustrative && <IllustrativeBadge lang={lang} tone="dark" />}<DraftBadge status={p.status} lang={lang} /></>} actions={actions} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="space-y-5">
            <div className="flex flex-col items-center rounded-2xl border border-line bg-white p-6 text-center">
              <Portrait name={name} photo={p.photo} size="lg" />
              {!p.photo && <p className="mt-3 text-[11.5px] text-ink-soft">{t("Portrait placeholder — official photos are added only with consent.", "صورة رمزية — تُضاف الصور الرسمية بموافقة أصحابها فقط.")}</p>}
              <ul className="mt-5 w-full space-y-2.5 text-start text-[13.5px] text-ink-soft">
                {d && <li className="flex gap-2"><GraduationCap className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /><Link href={`/academic/departments/${d.slug}`} className="hover:underline">{tr(d.name, lang)}</Link></li>}
                {p.email && <li className="flex gap-2"><Mail className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /><span dir="ltr" className="break-all">{p.email}</span></li>}
                {p.office && <li className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{tr(p.office, lang)}</li>}
                {Array.isArray(p.links) && p.links.map((l: { label?: unknown; url: string }, i: number) => (
                  <li key={i} className="flex gap-2"><ExternalLink className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /><a href={l.url} target="_blank" rel="noreferrer" className="hover:underline">{tr(l.label, lang) || l.url}</a></li>
                ))}
              </ul>
            </div>
            {isMe && viewer && (
              <ForYou lang={lang} role={tr(viewer.roleLabel, lang)} title={t("This is your public profile", "هذا ملفك العام")}>
                <p className="text-[13.5px] text-ink-soft">{t("You can update your biography, research interests, qualifications, courses, contact details and links directly. Changes to your name, rank or position are reviewed by the department.", "يمكنك تحديث سيرتك واهتماماتك البحثية ومؤهلاتك ومقرراتك وبيانات التواصل والروابط مباشرة، وتُراجع تغييرات الاسم والدرجة والمنصب من القسم.")}</p>
              </ForYou>
            )}
          </aside>
          <div>
            {p.illustrative && <div className="mb-6"><InfoNote>{t("This profile is an illustrative example for the demonstration platform; the person is fictional.", "هذا الملف مثال توضيحي لمنصة العرض، والشخص غير حقيقي.")}</InfoNote></div>}
            <h2 className="font-display text-[1.45rem] font-semibold text-brand-ink">{t("Biography", "نبذة")}</h2>
            <Prose text={tr(p.bio, lang)} className="mt-3" />
            {p.specialization && (<><h2 className="mt-9 font-display text-[1.3rem] font-semibold text-brand-ink">{t("Research interests", "الاهتمامات البحثية")}</h2><p className="mt-3 text-[15px] text-ink">{tr(p.specialization, lang)}</p></>)}
            {Array.isArray(p.qualifications) && p.qualifications.length > 0 && (
              <>
                <h2 className="mt-9 font-display text-[1.3rem] font-semibold text-brand-ink">{t("Qualifications", "المؤهلات")}</h2>
                <ul className="mt-3 space-y-2">{p.qualifications.map((q: Record<string, unknown>, i: number) => (
                  <li key={i} className="rounded-lg border border-line bg-white px-4 py-3 text-[14px]"><span className="font-semibold text-ink">{tr(q.degree ?? q, lang)}</span>{q.institution ? <span className="text-ink-soft"> — {tr(q.institution, lang)}{q.year ? `, ${q.year}` : ""}</span> : null}</li>
                ))}</ul>
              </>
            )}
            {Array.isArray(p.courses) && p.courses.length > 0 && (
              <>
                <h2 className="mt-9 font-display text-[1.3rem] font-semibold text-brand-ink">{t("Courses", "المقررات")}</h2>
                <ul className="mt-3 flex flex-wrap gap-2">{p.courses.map((c: unknown, i: number) => <li key={i} className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-[13px] text-brand-ink"><BookOpen className="size-3.5" aria-hidden />{tr(c, lang)}</li>)}</ul>
              </>
            )}
            {myResearch.length > 0 && (
              <>
                <h2 className="mt-9 font-display text-[1.3rem] font-semibold text-brand-ink">{t("Research projects", "المشروعات البحثية")}</h2>
                <ul className="mt-3 space-y-2">{myResearch.map((r) => <li key={r.id} className="rounded-lg border border-line bg-white px-4 py-3 text-[14px]"><Link href={`/research/projects/${r.slug}`} className="font-semibold hover:underline">{tr(r.title, lang)}</Link> {r.illustrative && <IllustrativeBadge lang={lang} />}</li>)}</ul>
              </>
            )}
            {myPubs.length > 0 && (
              <section className="mt-9" data-selected-publications>
                <h2 className="font-display text-[1.3rem] font-semibold text-brand-ink">{t("Selected publications", "منشورات مختارة")}</h2>
                <ul className="mt-3 space-y-3">
                  {[...myPubs].sort((x, y) => Number(y.year ?? 0) - Number(x.year ?? 0)).map((x) => <PublicationItem key={x.id} p={x} lang={lang} />)}
                </ul>
              </section>
            )}
            <SourceNote url={p.sourceUrl ?? null} lang={lang} />
          </div>
        </div>
      </Section>
    </>
  );
}
