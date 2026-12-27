import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, BrainCircuit, Building2, ClipboardCheck, Cpu, Database, FileStack, FlaskConical, GraduationCap, Languages, Megaphone, Network,
  Quote, ShieldCheck, UserRound,
} from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { sameDept, sortByDateDesc, getSiteSettings } from "@/server/content/site";
import { viewerCan } from "@/server/viewer";
import { canOpen } from "@/lib/portal-access";
import { workspaceGroups } from "@/components/site/workspace-menu";
import { ManageBar } from "@/components/site/contextual";
import { Section, tr, ContentCard, IllustrativeBadge, MoreLink, fmtDate, EventMeta, DraftBadge } from "@/components/site/blocks";
import { Button, DateBlock, Eyebrow } from "@/components/site/ui";

export const dynamic = "force-dynamic";

const DEPT_ICONS = [Cpu, BrainCircuit, Database, Network];

/** Audiences of announcements a viewer may see on the homepage. */
function audiencesFor(role: string | undefined): Set<string> {
  const s = new Set(["public", "all"]);
  if (role === "student") s.add("students");
  else if (role) { s.add("staff"); s.add("students"); }
  return s;
}

export default async function HomePage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, ar, viewer } = ctx;
  const [slides, pages, programs, deps, staff, labs, research, news, events, announcements, activities, partners, settings] = await Promise.all([
    items("hero_slides", ctx), items("pages", ctx), items("programs", ctx), items("departments", ctx), items("staff_members", ctx), items("labs", ctx),
    items("research_projects", ctx), items("news", ctx), items("events", ctx), items("announcements", ctx), items("student_activities", ctx), items("partnerships", ctx), getSiteSettings(),
  ]);
  const hero = slides[0];
  const program = programs[0];
  const identity = pages.find((p) => p.slug === "faculty-identity");
  // Section by key (CMS) or by English title (verified seed without keys).
  const sec = (k: string) => (identity?.sections ?? []).map((s: Record<string, unknown>) => ({ ...s, key: s.key ?? String(s.title_en ?? "").toLowerCase() }))
    .find((s: Record<string, unknown>) => s.key === k) as Record<string, string> | undefined;
  const dean = staff.find((s) => s.id === "fp-dean");
  // The Dean's message appears only once the Dean's office has provided it.
  const deanPage = pages.find((p) => p.slug === "dean-message");
  const deanMsgSec = (deanPage?.sections ?? []).find((s: Record<string, unknown>) => s.key === "message") as Record<string, string | boolean> | undefined;
  const deanMessage = deanMsgSec && !deanMsgSec.pending ? String(deanMsgSec[`body_${lang}`] ?? deanMsgSec.body_en ?? "").split(/\n\s*\n/)[0] : "";
  const now = new Date().toISOString();
  const upcoming = events.filter((e) => String(e.endsAt ?? e.startsAt) >= now).sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt))).slice(0, 3);
  const shownEvents = upcoming.length ? upcoming : sortByDateDesc(events, "startsAt").slice(0, 3);
  const latest = sortByDateDesc(news).slice(0, 3);
  const visibleAnn = announcements.filter((a) => audiencesFor(viewer?.role).has(String(a.audience ?? "public"))).slice(0, 4);
  const facts = [
    program?.credits ? { value: String(program.credits), label: t("credit hours to graduate", "ساعة معتمدة للتخرج") } : null,
    { value: String(deps.length), label: t("academic departments", "أقسام علمية") },
    { value: t("English", "الإنجليزية"), label: t("language of instruction", "لغة الدراسة") },
    program?.tracks ? { value: String(program.tracks.length), label: t("specialisations", "تخصصات") } : null,
  ].filter(Boolean) as { value: string; label: string }[];

  // ---- Role-adaptive "For you" widgets (data scoped by the server) ----
  const tools = viewer ? workspaceGroups(viewer).flatMap((g) => g.items).slice(0, 6) : [];
  const myProfile = viewer ? staff.find((s) => s.profileId === viewer.id) : null;
  const myDept = viewer?.departmentId ? deps.find((d) => sameDept(d.id, viewer.departmentId)) : null;
  const records = async (key: string) => (await import("@/server/actions/records")).listRecords(key).then((r) => (r.ok ? r.items ?? [] : [])).catch(() => []);
  const approvalKeys = ["news", "events", "pages", "academic_documents", "partnerships", "student_activities", "labs", "departments", "staff_members", "units"];
  const pendingApprovals = viewer ? (await Promise.all(approvalKeys.filter((k) => viewerCan(viewer, k === "labs" ? "labs" : k, "approve")).map(async (k) => (await records(k)).filter((r) => r.status === "under_review").length))).reduce((a, b) => a + b, 0) : 0;
  const myEvidence = viewer && viewerCan(viewer, "evidence", "view") ? (await records("evidence")).filter((e) => e.responsibleId === viewer.id || e.reviewerId === viewer.id) : [];
  const myTasks = viewer && canOpen(viewer.permissions, viewer.role, "dashboard", "") ? (await records("tasks")).filter((x) => x.assigneeId === viewer.id && x.status !== "done") : [];
  const student = viewer?.role === "student" ? (await records("students"))[0] : null;

  const heroActions = allowedActions(viewer, [
    ...(hero ? [{ collection: "hero_slides", mode: "edit" as const, id: String(hero.id), label: { en: "Edit hero", ar: "تعديل الواجهة" }, record: { departmentId: null } }] : []),
    { collection: "announcements", mode: "add", label: { en: "Add announcement", ar: "إضافة إعلان" }, defaults: { status: "draft", audience: "public" }, record: { departmentId: null } },
  ]);

  return (
    <>
      {/* 1 — Hero */}
      <section className="relative isolate overflow-hidden bg-brand-deep text-white" data-home="hero">
        {hero?.image && <Image src={hero.image} alt={tr(hero.imageAlt, lang)} fill priority sizes="100vw" className="-z-20 object-cover" />}
        <div className="hero-overlay absolute inset-0 -z-10" aria-hidden />
        <div className="container-site flex min-h-[540px] flex-col justify-center pb-24 pt-14 md:min-h-[580px]">
          <Eyebrow tone="dark">{t("Faculty of Computers & Information Technology", "كلية الحاسبات وتكنولوجيا المعلومات")}</Eyebrow>
          <h1 className="mt-5 max-w-3xl text-balance font-display text-[2.4rem] font-semibold leading-[1.1] md:text-[3.3rem]">{tr(hero?.title, lang)}</h1>
          {hero?.subtitle && <p className="mt-5 max-w-2xl text-pretty text-[17px] leading-relaxed text-white/85">{tr(hero.subtitle, lang)}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href={hero?.ctaHref ?? "/academic/programmes"} variant="cta">{tr(hero?.ctaLabel, lang) || t("Academic programmes", "البرامج الأكاديمية")}<ArrowRight className="size-4 rtl:rotate-180" aria-hidden /></Button>
            <Button href="/faculty-identity" variant="ghost-dark">{t("Discover the faculty", "تعرّف على الكلية")}</Button>
          </div>
          {heroActions.length > 0 && <ManageBar actions={heroActions} lang={lang} tone="dark" className="mt-8" />}
        </div>
      </section>

      {/* 2 — Key facts (verified) */}
      <section className="relative z-10 -mt-14" aria-label={t("Key facts", "حقائق أساسية")}>
        <div className="container-site">
          <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_50px_-30px_rgba(36,26,58,0.5)] md:grid-cols-4">
            {facts.map((f, i) => (
              <div key={f.label} className={`p-6 ${i ? "border-s border-line" : ""}`}><dt className="sr-only">{f.label}</dt>
                <dd><span className="block font-display text-[2rem] font-semibold leading-none text-brand">{f.value}</span><span className="mt-2 block text-[13.5px] text-ink-soft">{f.label}</span></dd></div>
            ))}
          </dl>
        </div>
      </section>

      {/* 3 — For you (signed-in viewers only) */}
      {viewer && (
        <section className="pt-12" aria-labelledby="for-you-title" data-home="for-you">
          <div className="container-site">
            <div className="rounded-2xl border border-brand/25 bg-[linear-gradient(135deg,#f4effb,#ffffff_60%)] p-6 md:p-8">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-brand">{t("For you", "لك")} · {tr(viewer.roleLabel, lang)}</p>
              <h2 id="for-you-title" className="mt-1 font-display text-[1.6rem] font-semibold text-brand-ink">{t(`Welcome, ${tr(viewer.name, "en")}`, `مرحباً ${tr(viewer.name, "ar")}`)}</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {student && (
                  <Link href="/academic/study-plans" className="rounded-xl border border-line bg-white p-4 hover:border-brand" data-widget="student-programme">
                    <GraduationCap className="size-5 text-brand" aria-hidden /><span className="mt-2 block font-semibold text-ink">{t("My programme", "برنامجي")}</span>
                    <span className="text-[13px] text-ink-soft">{String(student.track ?? "")} · {t("Level", "المستوى")} {String(student.level ?? "")}</span>
                  </Link>
                )}
                {myProfile && (
                  <Link href={`/academic/faculty/${myProfile.slug}`} className="rounded-xl border border-line bg-white p-4 hover:border-brand" data-widget="my-profile">
                    <UserRound className="size-5 text-brand" aria-hidden /><span className="mt-2 block font-semibold text-ink">{t("My public profile", "ملفي العام")}</span>
                    <span className="text-[13px] text-ink-soft">{t("View and edit your faculty page", "اعرض صفحتك وعدّلها")}</span>
                  </Link>
                )}
                {myDept && viewer.role !== "student" && (
                  <Link href={`/academic/departments/${myDept.slug}`} className="rounded-xl border border-line bg-white p-4 hover:border-brand" data-widget="my-department">
                    <Building2 className="size-5 text-brand" aria-hidden /><span className="mt-2 block font-semibold text-ink">{t("My department", "قسمي")}</span>
                    <span className="text-[13px] text-ink-soft">{tr(myDept.name, lang)}</span>
                  </Link>
                )}
                {pendingApprovals === 0 && canOpen(viewer.permissions, viewer.role, "college", "completeness") && (
                  <Link href="/portal/college/completeness" className="rounded-xl border border-line bg-white p-4 hover:border-brand" data-widget="content-status">
                    <ClipboardCheck className="size-5 text-success" aria-hidden /><span className="mt-2 block font-semibold text-ink">{t("Nothing awaiting your approval", "لا يوجد ما ينتظر اعتمادك")}</span>
                    <span className="text-[13px] text-ink-soft">{t("Content completeness", "اكتمال المحتوى")}</span>
                  </Link>
                )}
                {canOpen(viewer.permissions, viewer.role, "dashboard", "executive") && (
                  <Link href="/portal/dashboard/executive" className="rounded-xl border border-line bg-white p-4 hover:border-brand" data-widget="executive">
                    <Building2 className="size-5 text-brand" aria-hidden /><span className="mt-2 block font-semibold text-ink">{t("Executive overview", "النظرة التنفيذية")}</span>
                    <span className="text-[13px] text-ink-soft">{t("Indicators, quality and approvals", "المؤشرات والجودة والاعتمادات")}</span>
                  </Link>
                )}
                {pendingApprovals > 0 && (
                  <Link href="/portal/college/cms" className="rounded-xl border border-warning/40 bg-white p-4 hover:border-warning" data-widget="approvals">
                    <ClipboardCheck className="size-5 text-warning" aria-hidden /><span className="mt-2 block font-semibold text-ink">{t(`${pendingApprovals} item(s) awaiting your approval`, `${pendingApprovals} عنصر بانتظار اعتمادك`)}</span>
                    <span className="text-[13px] text-ink-soft">{t("Review & publish", "مراجعة ونشر")}</span>
                  </Link>
                )}
                {myEvidence.length > 0 && (
                  <Link href="/portal/quality/review" className="rounded-xl border border-line bg-white p-4 hover:border-brand" data-widget="evidence">
                    <ShieldCheck className="size-5 text-brand" aria-hidden /><span className="mt-2 block font-semibold text-ink">{t(`${myEvidence.length} evidence item(s) assigned to you`, `${myEvidence.length} دليل مسند إليك`)}</span>
                    <span className="text-[13px] text-ink-soft">{t("Quality & accreditation", "الجودة والاعتماد")}</span>
                  </Link>
                )}
                {myTasks.length > 0 && (
                  <Link href="/portal/dashboard" className="rounded-xl border border-line bg-white p-4 hover:border-brand" data-widget="tasks">
                    <FileStack className="size-5 text-brand" aria-hidden /><span className="mt-2 block font-semibold text-ink">{t(`${myTasks.length} open task(s)`, `${myTasks.length} مهمة مفتوحة`)}</span>
                    <span className="text-[13px] text-ink-soft">{t("My overview", "نظرتي العامة")}</span>
                  </Link>
                )}
              </div>
              {tools.length > 0 && (
                <ul className="mt-5 flex flex-wrap gap-2" aria-label={t("Your tools", "أدواتك")}>
                  {tools.map((it) => <li key={it.href}><Link href={it.href} className="inline-block rounded-full border border-brand/25 bg-white px-3 py-1 text-[13px] text-brand-ink hover:border-brand">{tr(it.label, lang)}</Link></li>)}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 4 — Faculty identity (verified vision & mission) */}
      <Section id="identity" eyebrow={t("Faculty identity", "هوية الكلية")} title={t("Preparing innovators for a digital Egypt", "نُعدّ المبتكرين لمصر الرقمية")} action={<MoreLink href="/faculty-identity">{t("Faculty identity", "هوية الكلية")}</MoreLink>}>
        <div className="grid gap-5 md:grid-cols-2">
          {[sec("vision"), sec("mission")].filter(Boolean).map((s) => (
            <article key={s!.key} className="rounded-2xl border border-line bg-white p-7">
              <div className="flex items-center gap-2"><h3 className="font-display text-[1.3rem] font-semibold text-brand-ink">{s![`title_${lang}`]}</h3></div>
              <p className="mt-3 text-[15px] leading-relaxed text-ink">{s![`body_${lang}`]}</p>
            </article>
          ))}
        </div>
      </Section>

      {/* 5 — Dean: the message itself is shown only when the Dean's office
           provides it; otherwise name, position and the Dean's page. */}
      {dean && (
        <Section tone="soft" id="dean">
          <div className="grid items-center gap-8 md:grid-cols-[220px_minmax(0,1fr)]" data-home="dean">
            <div className="mx-auto flex size-48 items-center justify-center rounded-full bg-[linear-gradient(160deg,var(--brand-deep),var(--brand))]" role="img" aria-label={t(`Portrait of ${tr(dean.name, "en")}`, `صورة ${tr(dean.name, "ar")}`)}><UserRound className="size-20 text-white/40" aria-hidden /></div>
            <div>
              <Eyebrow>{t("Faculty leadership", "قيادة الكلية")}</Eyebrow>
              <h2 className="mt-3 font-display text-[1.9rem] font-semibold leading-tight text-brand-ink md:text-[2.2rem]">{tr(dean.name, lang)}</h2>
              <p className="mt-1.5 text-[16px] text-ink-soft">{tr(dean.position, lang)}</p>
              {deanMessage ? (
                <blockquote className="mt-5 max-w-2xl border-s-4 border-iu-orange ps-4 text-[16px] leading-relaxed text-ink">
                  <Quote className="mb-2 size-6 text-iu-orange" aria-hidden />{deanMessage}
                </blockquote>
              ) : dean.specialization ? (
                <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink"><span className="font-semibold">{t("Research interests: ", "الاهتمامات البحثية: ")}</span>{tr(dean.specialization, lang)}</p>
              ) : null}
              <div className="mt-6 flex flex-wrap gap-3">
                <Button href="/dean-message" variant="primary">{deanMessage ? t("Read the Dean's message", "اقرأ كلمة العميد") : t("Dean's Message page", "صفحة كلمة العميد")}<ArrowRight className="size-4 rtl:rotate-180" aria-hidden /></Button>
                <Button href="/leadership" variant="outline">{t("Faculty leadership", "قيادة الكلية")}</Button>
              </div>
            </div>
          </div>
        </Section>
      )}

      {/* 6 — Programmes */}
      {program && (
        <Section id="programmes" eyebrow={t("Academic programmes", "البرامج الأكاديمية")} title={tr(program.name, lang)} intro={tr(program.summary, lang)} action={<MoreLink href={`/academic/programmes/${program.slug}`}>{t("Programme details", "تفاصيل البرنامج")}</MoreLink>}
          lang={lang} manage={allowedActions(viewer, [{ collection: "programs", mode: "edit", id: String(program.id), label: { en: "Edit programme", ar: "تعديل البرنامج" }, record: { departmentId: viewer?.departmentId ?? null } }])}>
          <ul className="grid gap-4 md:grid-cols-3">
            {(program.tracks ?? []).map((x: unknown, i: number) => (
              <li key={i} className="rounded-2xl border border-line bg-white p-6">
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand text-white" aria-hidden>{[<BrainCircuit key="a" className="size-5" />, <ShieldCheck key="b" className="size-5" />, <Database key="c" className="size-5" />][i % 3]}</span>
                <p className="mt-4 text-[12px] font-semibold uppercase tracking-[0.12em] text-brand">{t("Specialisation", "تخصص")}</p>
                <h3 className="mt-1 font-display text-[1.25rem] font-semibold text-brand-ink">{tr(x, lang)}</h3>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-center gap-2 text-[13.5px] text-ink-soft"><Languages className="size-4 text-brand" aria-hidden />{t("Taught in English · 145 credit hours · facts verified on iu.edu.eg", "يُدرَّس بالإنجليزية · 145 ساعة معتمدة · بيانات موثقة من موقع الجامعة")}</p>
        </Section>
      )}

      {/* 7 — Departments */}
      <Section tone="soft" id="departments" eyebrow={t("Departments", "الأقسام")} title={t("Four academic departments", "أربعة أقسام علمية")} action={<MoreLink href="/academic/departments">{t("All departments", "كل الأقسام")}</MoreLink>}>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {deps.map((d, i) => { const Icon = DEPT_ICONS[i % 4]; return (
            <li key={d.id}><Link href={`/academic/departments/${d.slug}`} className="group flex h-full flex-col rounded-2xl border border-line bg-white p-6 hover:border-brand">
              <span className="flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand group-hover:bg-brand group-hover:text-white" aria-hidden><Icon className="size-5" /></span>
              <span className="mt-4 font-display text-[1.2rem] font-semibold text-brand-ink">{tr(d.name, lang)}</span>
              <span className="mt-1.5 line-clamp-3 text-[13.5px] text-ink-soft">{tr(d.focus, lang)}</span>
              {myDept && sameDept(myDept.id, d.id) && <span className="mt-3 text-[12px] font-semibold text-brand">{t("Your department", "قسمك")}</span>}
            </Link></li>
          ); })}
        </ul>
      </Section>

      {/* 8 — Laboratories */}
      {labs.length > 0 && <Section id="labs" eyebrow={t("Laboratories", "المعامل")} title={t("Learning by doing", "التعلم بالممارسة")} action={<MoreLink href="/academic/laboratories">{t("All laboratories", "كل المعامل")}</MoreLink>}>
        <div className="grid gap-6 md:grid-cols-3">{labs.slice(0, 3).map((l) => <ContentCard key={l.id} href={`/academic/laboratories/${l.slug}`} image={l.image} title={tr(l.name, lang)} text={tr(l.overview, lang)} lang={lang} illustrative={l.illustrative} status={l.status} meta={<span className="inline-flex items-center gap-1"><FlaskConical className="size-3.5" aria-hidden />{l.room}</span>} />)}</div>
      </Section>}

      {/* 9 — Research */}
      {research.length > 0 && <Section tone="navy" id="research" eyebrow={t("Research & innovation", "البحث والابتكار")} title={t("Research that serves society", "بحث يخدم المجتمع")} action={<Link href="/research" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-white hover:underline">{t("Research showcase", "معرض البحث")}<ArrowRight className="size-4 rtl:rotate-180" aria-hidden /></Link>}>
        <ul className="grid gap-5 md:grid-cols-3">
          {research.slice(0, 3).map((r) => (
            <li key={r.id} className="rounded-2xl border border-white/15 bg-white/5 p-6">
              <div className="flex flex-wrap items-center gap-2 text-[12px]"><span className="rounded bg-white/12 px-2 py-0.5 font-semibold">{r.area}</span>{r.illustrative && <IllustrativeBadge lang={lang} tone="dark" />}</div>
              <h3 className="mt-3 text-[16.5px] font-semibold leading-snug"><Link href={`/research/projects/${r.slug}`} className="hover:underline">{tr(r.title, lang)}</Link></h3>
              <p className="mt-2 line-clamp-3 text-[13.5px] text-white/70">{tr(r.summary, lang)}</p>
            </li>
          ))}
        </ul>
      </Section>}

      {/* 10 — News */}
      {(latest.length > 0 || viewerCan(viewer, "news", "create")) && <Section id="news" eyebrow={t("News", "الأخبار")} title={t("Latest from the faculty", "أحدث أخبار الكلية")} action={<MoreLink href="/news">{t("All news", "كل الأخبار")}</MoreLink>}
        lang={lang} manage={allowedActions(viewer, [{ collection: "news", mode: "add", label: { en: "Add news", ar: "إضافة خبر" }, defaults: { status: "draft", date: now.slice(0, 10) }, record: { departmentId: viewer?.departmentId ?? null } }])}>
        <div className="grid gap-6 md:grid-cols-3">{latest.map((n) => <ContentCard key={n.id} href={`/news/${n.slug}`} image={n.image} title={tr(n.title, lang)} text={tr(n.excerpt, lang)} lang={lang} illustrative={n.illustrative} status={n.status} meta={<time dateTime={n.date}>{fmtDate(n.date, lang)}</time>} />)}</div>
      </Section>}

      {/* 11 — Events  +  12 — Announcements */}
      {(shownEvents.length > 0 || visibleAnn.length > 0) && <Section tone="soft" id="events">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div>
            <div className="mb-6 flex items-end justify-between"><div><Eyebrow>{t("Events", "الفعاليات")}</Eyebrow><h2 className="mt-3 font-display text-[1.75rem] font-semibold text-brand-ink">{upcoming.length ? t("Upcoming events", "الفعاليات القادمة") : t("Recent events", "فعاليات سابقة")}</h2></div><MoreLink href="/events">{t("All events", "كل الفعاليات")}</MoreLink></div>
            <ul className="space-y-3">{shownEvents.map((e) => (
              <li key={e.id} className="relative flex gap-4 rounded-xl border border-line bg-white p-4 hover:border-brand">
                <DateBlock iso={e.startsAt} lang={lang} />
                <div className="min-w-0"><h3 className="font-semibold text-brand-ink"><Link href={`/events/${e.slug}`} className="after:absolute after:inset-0">{tr(e.title, lang)}</Link></h3>
                  <div className="mt-1 flex flex-wrap gap-2 text-[12.5px] text-ink-soft"><EventMeta e={e} lang={lang} />{e.illustrative && <IllustrativeBadge lang={lang} />}<DraftBadge status={e.status} lang={lang} /></div></div>
              </li>
            ))}</ul>
          </div>
          <div id="announcements">
            <Eyebrow>{t("Announcements", "الإعلانات")}</Eyebrow>
            <h2 className="mt-3 font-display text-[1.75rem] font-semibold text-brand-ink">{t("Notice board", "لوحة الإعلانات")}</h2>
            <ul className="mt-6 space-y-3">{visibleAnn.map((a) => (
              <li key={a.id} className="rounded-xl border border-line bg-white p-4">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-soft"><Megaphone className="size-3.5 text-cta" aria-hidden />{fmtDate(a.date, lang)}
                  {a.audience && a.audience !== "public" && <span className="rounded bg-brand-soft px-1.5 py-0.5 font-semibold text-brand-ink">{a.audience === "students" ? t("Students", "للطلاب") : t("Staff", "للعاملين")}</span>}
                  {a.illustrative && <IllustrativeBadge lang={lang} />}</div>
                <p className="mt-1.5 text-[14.5px] font-semibold text-ink">{tr(a.title, lang)}</p>
              </li>
            ))}</ul>
          </div>
        </div>
      </Section>}

      {/* 13 — Student activities */}
      {activities.length > 0 && <Section id="activities" eyebrow={t("Student life", "الحياة الطلابية")} title={t("Student activities", "الأنشطة الطلابية")} action={<MoreLink href="/student-activities">{t("All activities", "كل الأنشطة")}</MoreLink>}>
        <div className="grid gap-6 md:grid-cols-3">{sortByDateDesc(activities).slice(0, 3).map((a) => <ContentCard key={a.id} href={`/student-activities/${a.slug}`} image={a.image} title={tr(a.title, lang)} text={tr(a.summary, lang)} lang={lang} illustrative={a.illustrative} status={a.status} meta={<time>{fmtDate(a.date, lang)}</time>} />)}</div>
      </Section>}

      {/* 14 — Partnerships */}
      {partners.length > 0 && <Section tone="soft" id="partners" titleSize="lg" eyebrow={t("Partnerships", "الشراكات")} title={t("Working with industry and academia", "تعاون مع الصناعة والجامعات")}
        intro={t("Cooperation with companies, universities, research centres and the community gives students real projects, training and career paths.", "يمنح التعاون مع الشركات والجامعات ومراكز البحث والمجتمع طلابَنا مشروعات حقيقية وتدريباً ومسارات مهنية.")}
        action={<MoreLink href="/partnerships">{t("All partnerships", "كل الشراكات")}</MoreLink>}>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">{partners.slice(0, 8).map((p) => (
          <li key={p.id}><Link href={`/partnerships/${p.slug}`} className="relative flex h-24 items-center justify-center rounded-xl border border-line bg-white hover:border-brand" aria-label={tr(p.name, lang)}>{p.logo && <Image src={p.logo} alt="" fill sizes="200px" className="object-contain p-4" />}</Link></li>
        ))}</ul>
        {partners.some((p) => p.illustrative) && <p className="mt-4 text-[12.5px] text-ink-soft">{t("Partners shown are fictional illustrative examples until official agreements are published.", "الشركاء المعروضون أمثلة توضيحية وهمية حتى نشر الاتفاقيات الرسمية.")}</p>}
      </Section>}

      {/* 15 — Quality & contact */}
      <Section id="quality">
        <div className="grid gap-6 md:grid-cols-2">
          <Link href="/quality-assurance" className="group rounded-2xl border border-line bg-white p-7 hover:border-brand">
            <ShieldCheck className="size-8 text-brand" aria-hidden />
            <h2 className="mt-3 font-display text-[1.5rem] font-semibold text-brand-ink">{t("Quality assurance", "ضمان الجودة")}</h2>
            <p className="mt-2 text-[14.5px] text-ink-soft">{t("How we assure and improve the quality of our programmes.", "كيف نضمن جودة برامجنا ونطورها.")}</p>
          </Link>
          <div className="rounded-2xl bg-brand p-7 text-white">
            <h2 className="font-display text-[1.5rem] font-semibold">{t("Get in touch", "تواصل معنا")}</h2>
            <p className="mt-2 text-[14.5px] text-white/80">{tr(settings["contact.address"]?.value, lang)}</p>
            <p className="mt-1 text-[14.5px] text-white/80" dir="ltr">{t("Hotline", "الخط الساخن")} {tr(settings["contact.hotline"]?.value, lang)}</p>
            <Button href="/contact" variant="light" className="mt-5">{t("Contact form", "نموذج التواصل")}</Button>
          </div>
        </div>
      </Section>
    </>
  );
}
