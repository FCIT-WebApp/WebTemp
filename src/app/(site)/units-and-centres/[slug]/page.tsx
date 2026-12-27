import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Check, ChevronDown, ExternalLink, FileText } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { getPublic, sortByDateDesc, type Item } from "@/server/content/site";
import { UNIT_ACCREDITATION, UNIT_GROUPS, UNIT_KINDS, UNITS_PATH, parseOutline, unitPath } from "@/lib/units";
import { workspaceGroups } from "@/components/site/workspace-menu";
import {
  PageHeader, Section, tr, ContentCard, DocumentList, DraftBadge, EventMeta, ForYou, IllustrativeBadge, InfoNote, MediaGallery, Portrait, fmtDate,
} from "@/components/site/blocks";
import { Prose } from "@/components/site/ui";
import { OrgChart } from "@/components/site/org-chart";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const u = await getPublic("units", (await params).slug);
  return u ? { title: String(u.name?.en), description: String(u.summary?.en ?? "") } : { title: "Unit" };
}

/** Whoever runs the unit, worded for its type. */
const HEAD: Record<string, [string, string]> = { unit: ["Head of the unit", "إدارة الوحدة"], centre: ["Director of the centre", "إدارة المركز"], office: ["Head of the office", "إدارة المكتب"] };

export default async function UnitPage({ params, searchParams }: Props) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const { slug } = await params;
  const [units, staff, news, events, docs] = await Promise.all([items("units", ctx), items("staff_members", ctx), items("news", ctx), items("events", ctx), items("academic_documents", ctx)]);
  const u = units.find((x) => x.slug === slug);
  if (!u) notFound();

  const group = UNIT_GROUPS.find((g) => g.id === u.group);
  const person = (id: unknown) => staff.find((s) => s.id === id);
  const head = person(u.headId);
  const team = ((u.memberIds ?? []) as string[]).filter((id) => id !== u.headId).map(person).filter(Boolean) as Item[];
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v.filter((x) => tr(x, lang).trim()) : []);
  const goals = list(u.goals), services = list(u.services), audience = list(u.audience);
  const committees = ((Array.isArray(u.committees) ? u.committees : []) as Record<string, string>[])
    .map((c) => ({ key: c.key, name: tr({ en: c.title_en ?? "", ar: c.title_ar ?? "" }, lang), tasks: tr({ en: c.body_en ?? "", ar: c.body_ar ?? "" }, lang).split(/\n+/).map((x) => x.trim()).filter(Boolean) }))
    .filter((c) => c.name);
  const chart = parseOutline(u.structure), board = list(u.board);
  const accreditation = UNIT_ACCREDITATION[u.accreditationStatus];
  const mine = (rows: Item[]) => rows.filter((x) => x.unitId === u.id);
  const unitDocs = mine(docs), unitNews = sortByDateDesc(mine(news)).slice(0, 3), unitEvents = sortByDateDesc(mine(events), "startsAt").slice(0, 3);
  const siblings = units.filter((x) => x.group === u.group && x.id !== u.id);
  // Online services: only the tools the viewer's active role may open (same rule as the server guard).
  const wanted = new Set((u.tools ?? []) as string[]);
  const tools = viewer ? workspaceGroups(viewer).flatMap((g) => g.items).filter((i) => wanted.has(i.href)) : [];
  const rec = { departmentId: null };
  const h2 = "font-display text-[1.45rem] font-semibold text-brand-ink";
  const contact: [string, React.ReactNode][] = ([
    [t("Place", "المكان"), tr(u.location, lang)],
    [t("Working hours", "مواعيد العمل"), tr(u.hours, lang)],
    [t("Phone", "الهاتف"), u.phone && <a href={`tel:${String(u.phone).replace(/[^\d+]/g, "")}`} dir="ltr" className="text-brand hover:underline">{u.phone}</a>],
    [t("E-mail", "البريد الإلكتروني"), u.email && <a href={`mailto:${u.email}`} dir="ltr" className="break-all text-brand hover:underline">{u.email}</a>],
    [t("Website", "الموقع الإلكتروني"), u.website && <a href={u.website} target="_blank" rel="noreferrer" dir="ltr" className="inline-flex items-center gap-1 break-all text-brand hover:underline">{String(u.website).replace(/^https:\/\/|\/$/g, "")} <ExternalLink className="size-3 shrink-0" aria-hidden /></a>],
  ] as [string, React.ReactNode][]).filter(([, v]) => v);

  return (
    <>
      <PageHeader lang={lang} title={tr(u.name, lang)} summary={tr(u.summary, lang)} image={u.image} eyebrow={group ? tr(group.label, lang) : tr(UNIT_KINDS[u.kind] ?? UNIT_KINDS.unit, lang)}
        crumbs={[{ label: t("Units & Centres", "الوحدات والمراكز"), href: UNITS_PATH }, { label: tr(u.name, lang) }]}
        badge={<>{u.illustrative && <IllustrativeBadge lang={lang} tone="dark" />}<DraftBadge status={u.status} lang={lang} /></>}
        actions={allowedActions(viewer, [
          { collection: "units", mode: "edit", id: String(u.id), ids: [String(u.id)], label: { en: "Edit this page", ar: "تعديل الصفحة" }, record: rec },
          { collection: "news", mode: "add", label: { en: "Add unit news", ar: "إضافة خبر للوحدة" }, defaults: { status: "draft", unitId: u.id }, record: rec },
          { collection: "academic_documents", mode: "add", label: { en: "Add unit document", ar: "إضافة وثيقة للوحدة" }, defaults: { status: "draft", category: "unit", unitId: u.id }, record: rec },
        ])} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-10">
            {u.illustrative && <InfoNote>{t("Example profile. The unit's official description, staff and contact details will replace it once the faculty approves them.", "ملف توضيحي، يحل محله الوصف الرسمي للوحدة وأسماء العاملين بها وبيانات التواصل بعد اعتمادها من الكلية.")}</InfoNote>}
            {tr(u.overview, lang) && <section data-section="about"><h2 className={h2}>{t("About", "نبذة")}</h2><Prose text={tr(u.overview, lang)} className="mt-3" /></section>}
            {(tr(u.vision, lang) || tr(u.mission, lang)) && (
              <div className="grid gap-5 sm:grid-cols-2" data-section="vision">
                {([["Vision", "الرؤية", u.vision], ["Mission", "الرسالة", u.mission]] as const).filter(([, , v]) => tr(v, lang)).map(([en, ar, v]) => (
                  <section key={en} className="rounded-xl bg-brand-soft p-5"><h2 className="font-semibold text-brand-ink">{t(en, ar)}</h2><p className="mt-2 text-[14.5px] leading-relaxed text-ink">{tr(v, lang)}</p></section>
                ))}
              </div>
            )}
            {services.length > 0 && (
              <section data-section="services"><h2 className={h2}>{t("Services and tasks", "الخدمات والمهام")}</h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">{services.map((x, i) => <li key={i} className="flex gap-2.5 rounded-xl border border-line bg-white p-4 text-[14.5px]"><Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{tr(x, lang)}</li>)}</ul>
              </section>
            )}
            {goals.length > 0 && (
              <section data-section="goals"><h2 className={h2}>{t("Goals", "الأهداف")}</h2>
                <ul className="mt-4 list-disc space-y-2 ps-5 text-[15px] leading-relaxed marker:text-brand">{goals.map((x, i) => <li key={i}>{tr(x, lang)}</li>)}</ul>
              </section>
            )}
            {committees.length > 0 && (
              <section data-section="committees"><h2 className={h2}>{t("Committees and units", "اللجان والوحدات")}</h2>
                <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">{committees.map((c, i) => {
                  const title = <><span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-[13px] font-semibold text-brand" aria-hidden>{i + 1}</span><span className="min-w-0 flex-1 font-semibold text-brand-ink">{c.name}</span></>;
                  return (
                    <li key={c.key ?? i}>
                      {c.tasks.length === 0 ? <p className="flex items-center gap-3 p-4">{title}</p> : (
                        <details className="group">
                          <summary className="flex cursor-pointer list-none items-center gap-3 p-4 hover:bg-brand-soft/50 [&::-webkit-details-marker]:hidden">{title}
                            <span className="shrink-0 text-[12.5px] text-ink-soft">{t(`Tasks: ${c.tasks.length}`, `المهام: ${c.tasks.length}`)}</span>
                            <ChevronDown className="size-4 shrink-0 text-brand transition-transform group-open:rotate-180" aria-hidden />
                          </summary>
                          <ul className="list-disc space-y-1.5 pb-5 pe-5 ps-[4.25rem] text-[14px] leading-relaxed marker:text-brand">{c.tasks.map((x, j) => <li key={j}>{x}</li>)}</ul>
                        </details>
                      )}
                    </li>
                  );
                })}</ul>
              </section>
            )}
            {(chart.length > 0 || board.length > 0) && (
              <section data-section="structure"><h2 className={h2}>{t("Organisational structure", "الهيكل التنظيمي")}</h2>
                {chart.length > 0 && <OrgChart nodes={chart} lang={lang} className="mt-4" />}
                {board.length > 0 && (
                  <div className="mt-5 rounded-xl border border-line bg-white p-5" data-unit-board><h3 className="font-semibold text-brand-ink">{t("Members of the board", "تشكيل مجلس الإدارة")}</h3>
                    <ul className="mt-3 grid list-disc gap-x-8 gap-y-1.5 ps-5 text-[14px] leading-relaxed marker:text-brand sm:grid-cols-2">{board.map((x, i) => <li key={i}>{tr(x, lang)}</li>)}</ul>
                  </div>
                )}
              </section>
            )}
            {team.length > 0 && (
              <section data-section="team"><h2 className={h2}>{t("Team", "فريق العمل")}</h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">{team.map((s) => (
                  <li key={s.id} className="relative flex items-center gap-3 rounded-xl border border-line bg-white p-4 hover:border-brand">
                    <Portrait name={tr(s.name, lang)} photo={s.photo} />
                    <span className="min-w-0"><Link href={`/academic/faculty/${s.slug}`} className="font-semibold text-brand-ink after:absolute after:inset-0 hover:underline">{tr(s.name, lang)}</Link><span className="block text-[13px] text-ink-soft">{tr(s.position, lang)}</span></span>
                  </li>
                ))}</ul>
              </section>
            )}
            {(accreditation || tr(u.accreditationNote, lang)) && (
              <section data-section="accreditation"><h2 className={h2}>{t("Accreditation status", "حالة الاعتماد")}</h2>
                <div className="mt-4 rounded-xl border border-line bg-white p-5">
                  {accreditation && <p className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-1.5 text-[14px] font-semibold text-brand-ink" data-accreditation={u.accreditationStatus}>{u.accreditationStatus === "accredited" && <BadgeCheck className="size-4 text-brand" aria-hidden />}{tr(accreditation, lang)}</p>}
                  {tr(u.accreditationNote, lang) && <Prose text={tr(u.accreditationNote, lang)} className="mt-3 first:mt-0" />}
                </div>
              </section>
            )}
            {u.guideUrl && (
              <section data-section="guide"><h2 className={h2}>{t("Unit guide", "دليل الوحدة")}</h2>
                <div className="mt-4 flex flex-col gap-4 rounded-xl border border-line bg-white p-5 sm:flex-row sm:items-center">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand" aria-hidden><FileText className="size-6" /></span>
                  <div className="min-w-0 flex-1"><p className="text-[15.5px] font-semibold text-brand-ink">{tr(u.guideLabel, lang) || t("Guide", "الدليل")}</p>{tr(u.guideNote, lang) && <p className="mt-1 text-[13px] text-ink-soft">{tr(u.guideNote, lang)}</p>}</div>
                  <a href={u.guideUrl} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-brand px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-brand-hover" data-unit-guide>{t("Open the guide", "افتح الدليل")} <ExternalLink className="size-4" aria-hidden /><span className="sr-only">{t("(opens in a new tab)", "(يفتح في نافذة جديدة)")}</span></a>
                </div>
              </section>
            )}
            {unitDocs.length > 0 && <section data-section="documents"><h2 className={`${h2} mb-4`}>{t("Documents", "الوثائق")}</h2><DocumentList docs={unitDocs} lang={lang} /></section>}
            <MediaGallery media={u.media} lang={lang} />
          </div>
          <aside className="space-y-5">
            {head && (
              <div className="relative rounded-xl border border-line bg-white p-5 hover:border-brand" data-unit-head>
                <p className="text-[12px] text-ink-soft">{t(...(HEAD[u.kind] ?? HEAD.unit))}</p>
                <div className="mt-3 flex items-center gap-3">
                  <Portrait name={tr(head.name, lang)} photo={head.photo} />
                  <span className="min-w-0"><Link href={`/academic/faculty/${head.slug}`} className="font-semibold text-brand-ink after:absolute after:inset-0 hover:underline">{tr(head.name, lang)}</Link><span className="block text-[13px] text-ink-soft">{tr(head.position, lang)}</span></span>
                </div>
              </div>
            )}
            <div className="rounded-xl border border-line bg-white p-5 text-[14px]" data-unit-contact>
              <h2 className="font-semibold text-brand-ink">{t("Contact", "التواصل")}</h2>
              {contact.length > 0
                ? <dl className="mt-3 space-y-3">{contact.map(([label, v]) => <div key={label}><dt className="text-[12px] text-ink-soft">{label}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
                : <p className="mt-2 leading-relaxed text-ink-soft">{t("Direct contact details have not been published yet. The faculty can forward your question to the unit.", "لم تُنشر بيانات التواصل المباشر بعد، ويمكن للكلية تحويل استفسارك إلى الوحدة.")}</p>}
              <Link href="/contact" className="mt-4 inline-block font-semibold text-brand hover:underline">{t("Send a message to the faculty", "أرسل رسالة إلى الكلية")}</Link>
            </div>
            {audience.length > 0 && (
              <div className="rounded-xl border border-line bg-white p-5"><h2 className="font-semibold text-brand-ink">{t("Who it serves", "الفئات المستفيدة")}</h2>
                <ul className="mt-3 flex flex-wrap gap-2">{audience.map((x, i) => <li key={i} className="rounded-full bg-brand-soft px-3 py-1 text-[13px] text-brand-ink">{tr(x, lang)}</li>)}</ul></div>
            )}
            {viewer && tools.length > 0 && (
              <ForYou lang={lang} role={tr(viewer.roleLabel, lang)} title={t("Online services", "الخدمات الإلكترونية")}>
                <ul className="space-y-1.5">{tools.map((i) => <li key={i.href}><Link href={i.href} className="text-brand hover:underline">{tr(i.label, lang)}</Link></li>)}</ul>
              </ForYou>
            )}
            {!viewer && wanted.size > 0 && (
              <p className="rounded-xl border border-dashed border-line p-5 text-[13.5px] leading-relaxed text-ink-soft" data-unit-signin>
                {t("Students and staff can use this unit's online services after signing in.", "يمكن للطلاب والعاملين استخدام الخدمات الإلكترونية لهذه الوحدة بعد تسجيل الدخول.")}{" "}
                <Link href={`/login?next=${encodeURIComponent(unitPath(u.slug))}`} className="font-semibold text-brand hover:underline">{t("Sign in", "تسجيل الدخول")}</Link>
              </p>
            )}
            {(u.link || siblings.length > 0) && (
              <nav aria-label={t("Related pages", "صفحات مرتبطة")} className="rounded-xl border border-line bg-white p-5 text-[14px]">
                <h2 className="font-semibold text-brand-ink">{t("Related pages", "صفحات مرتبطة")}</h2>
                <ul className="mt-3 space-y-2">
                  {u.link && <li><Link href={u.link} className="text-brand hover:underline">{tr(u.linkLabel, lang) || u.link}</Link></li>}
                  {siblings.map((x) => <li key={x.id}><Link href={unitPath(x.slug)} className="text-brand hover:underline">{tr(x.name, lang)}</Link></li>)}
                </ul>
              </nav>
            )}
          </aside>
        </div>
      </Section>
      {unitNews.length + unitEvents.length > 0 && (
        <Section tone="soft" id="activity" title={t("News and events", "الأخبار والفعاليات")}>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {unitEvents.map((e) => <ContentCard key={e.id} href={`/events/${e.slug}`} image={e.image} title={tr(e.title, lang)} lang={lang} illustrative={e.illustrative} status={e.status} meta={<EventMeta e={e} lang={lang} />} />)}
            {unitNews.map((n) => <ContentCard key={n.id} href={`/news/${n.slug}`} image={n.image} title={tr(n.title, lang)} text={tr(n.excerpt, lang)} lang={lang} illustrative={n.illustrative} status={n.status} meta={<time dateTime={n.date}>{fmtDate(n.date, lang)}</time>} />)}
          </div>
        </Section>
      )}
    </>
  );
}
