import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, MapPin } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { sameDept, getPublic } from "@/server/content/site";
import { viewerCan } from "@/server/viewer";
import { PageHeader, Section, tr, ContentCard, DocumentList, ForYou, IllustrativeBadge, InfoNote, MoreLink, Portrait, fmtDate, DraftBadge } from "@/components/site/blocks";
import { Prose } from "@/components/site/ui";
import { RANK_LABELS } from "@/content/illustrative";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await getPublic("departments", (await params).slug);
  return { title: d ? `Department of ${d.name?.en}` : "Department" };
}

export default async function DepartmentPage({ params, searchParams }: Props) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const { slug } = await params;
  const [deps, staff, labs, news, docs, research, students] = await Promise.all([
    items("departments", ctx), items("staff_members", ctx), items("labs", ctx), items("news", ctx), items("academic_documents", ctx), items("research_projects", ctx),
    // Student records only through the authorised server action (scoped by role).
    viewer ? import("@/server/actions/records").then((m) => m.listRecords("students")).then((r) => (r.ok ? r.items ?? [] : [])).catch(() => []) : Promise.resolve([]),
  ]);
  const d = deps.find((x) => x.slug === slug);
  if (!d) notFound();
  const inDept = <T extends Record<string, unknown>>(list: T[], f: string) => list.filter((x) => sameDept(x[f], d.id));
  const people = inDept(staff, "dep");
  const head = staff.find((s) => s.id === d.headId);
  const dLabs = inDept(labs, "dep");
  const dNews = inDept(news, "departmentId").slice(0, 3);
  const dDocs = inDept(docs, "departmentId");
  const dResearch = inDept(research, "departmentId").slice(0, 4);
  const myDept = !!viewer?.departmentId && sameDept(viewer.departmentId, d.id);
  const rec = { departmentId: d.id };
  const manage = allowedActions(viewer, [
    { collection: "departments", mode: "edit", id: String(d.id), label: { en: "Edit department page", ar: "تعديل صفحة القسم" }, record: rec, department: d.id },
    { collection: "staff_members", mode: "manage", label: { en: "Manage faculty profiles", ar: "إدارة ملفات الأعضاء" }, record: rec, department: d.id },
  ]);
  const myStudents = viewerCan(viewer, "students", "view", rec) && viewer?.role !== "student" ? (students as Record<string, unknown>[]).filter((s) => sameDept(s.departmentId, d.id)) : [];

  return (
    <>
      <PageHeader lang={lang} title={tr(d.name, lang)} summary={tr(d.focus, lang)} image={d.image} eyebrow={t(`Department · ${d.code}`, `قسم · ${d.code}`)}
        crumbs={[{ label: t("Academic", "الشؤون الأكاديمية"), href: "/academic" }, { label: t("Departments", "الأقسام"), href: "/academic/departments" }, { label: tr(d.name, lang) }]}
        badge={<>{d.illustrative && <IllustrativeBadge lang={lang} tone="dark" />}<DraftBadge status={d.status} lang={lang} /></>} actions={manage} />

      <Section>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            {d.illustrativeNote && <div className="mb-5"><InfoNote>{tr(d.illustrativeNote, lang)}</InfoNote></div>}
            {d.pending_revision && viewerCan(viewer, "departments", "edit", rec) && (
              <p className="mb-5 rounded-md border border-warning/30 bg-warning/10 px-4 py-3 text-[13.5px]" data-pending-revision>{t("Proposed changes to this page are awaiting approval. Visitors still see the published version.", "توجد تعديلات مقترحة على هذه الصفحة بانتظار الاعتماد، ويرى الزوار النسخة المنشورة.")}</p>
            )}
            <h2 className="font-display text-[1.5rem] font-semibold text-brand-ink">{t("About the department", "عن القسم")}</h2>
            <Prose text={tr(d.description, lang)} className="mt-3" />
            {(d.vision || d.mission) && (
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {d.vision && <div className="rounded-xl border border-line p-5"><h3 className="font-semibold text-brand-ink">{t("Vision", "الرؤية")}</h3><p className="mt-2 text-[14px] text-ink-soft">{tr(d.vision, lang)}</p></div>}
                {d.mission && <div className="rounded-xl border border-line p-5"><h3 className="font-semibold text-brand-ink">{t("Mission", "الرسالة")}</h3><p className="mt-2 text-[14px] text-ink-soft">{tr(d.mission, lang)}</p></div>}
              </div>
            )}
            {Array.isArray(d.researchAreas) && d.researchAreas.length > 0 && (
              <>
                <h2 className="mt-10 font-display text-[1.35rem] font-semibold text-brand-ink">{t("Research areas", "مجالات البحث")}</h2>
                <ul className="mt-4 flex flex-wrap gap-2">{d.researchAreas.map((a: unknown, i: number) => <li key={i} className="rounded-full bg-brand-soft px-3.5 py-1.5 text-[13.5px] font-medium text-brand-ink">{tr(a, lang)}</li>)}</ul>
              </>
            )}
          </div>
          <aside className="space-y-5">
            {myDept && viewer && (
              <ForYou lang={lang} role={tr(viewer.roleLabel, lang)} title={viewer.role === "student" ? t("This is your department", "هذا قسمك") : t("You belong to this department", "أنت عضو في هذا القسم")}>
                <ul className="space-y-1.5">
                  {viewer.role === "student" && <li><Link className="text-brand hover:underline" href="/academic/study-plans">{t("Study plans for your programme", "الخطط الدراسية لبرنامجك")}</Link></li>}
                  {viewer.role === "student" && <li><Link className="text-brand hover:underline" href="/portal/dashboard/student">{t("My studies & services", "دراستي وخدماتي")}</Link></li>}
                  {viewer.role !== "student" && <li><Link className="text-brand hover:underline" href="/account">{t("My profile & roles", "ملفي وأدواري")}</Link></li>}
                  {myStudents.length > 0 && <li data-dept-students>{t(`${myStudents.length} student record(s) in your scope`, `${myStudents.length} سجل طالب ضمن نطاقك`)} — <Link className="text-brand hover:underline" href="/portal/dashboard/department">{t("department overview", "نظرة على القسم")}</Link></li>}
                </ul>
              </ForYou>
            )}
            <div className="rounded-xl border border-line bg-white p-5">
              <h2 className="text-[15px] font-semibold text-brand-ink">{t("Head of department", "رئيس القسم")}</h2>
              {head ? (
                <Link href={`/academic/faculty/${head.slug}`} className="mt-3 flex items-center gap-3 hover:underline">
                  <Portrait name={tr(head.name, lang)} photo={head.photo} />
                  <span><span className="block font-semibold text-ink">{tr(head.name, lang)}</span><span className="text-[12.5px] text-ink-soft">{RANK_LABELS[head.rank as keyof typeof RANK_LABELS] ? tr(RANK_LABELS[head.rank as keyof typeof RANK_LABELS], lang) : ""}</span>{head.illustrative && <IllustrativeBadge lang={lang} className="mt-1" />}</span>
                </Link>
              ) : <p className="mt-2 text-[13.5px] text-ink-soft">{t("To be announced.", "يُعلن لاحقاً.")}</p>}
              <ul className="mt-4 space-y-2 border-t border-line pt-4 text-[13.5px] text-ink-soft">
                {d.email && <li className="flex items-center gap-2"><Mail className="size-4 text-brand" aria-hidden /><span dir="ltr">{d.email}</span></li>}
                {d.location && <li className="flex items-center gap-2"><MapPin className="size-4 text-brand" aria-hidden />{tr(d.location, lang)}</li>}
              </ul>
            </div>
          </aside>
        </div>
      </Section>

      <Section tone="soft" id="people" title={t("Faculty members", "أعضاء هيئة التدريس")} lang={lang}
        action={<MoreLink href={`/academic/faculty?department=${d.slug}`}>{t("Full directory", "الدليل الكامل")}</MoreLink>}
        manage={allowedActions(viewer, [{ collection: "staff_members", mode: "add", label: { en: "Add faculty profile", ar: "إضافة ملف عضو" }, defaults: { dep: d.id, status: "draft" }, record: rec, department: d.id }])}>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {people.map((p) => (
            <li key={p.id}>
              <Link href={`/academic/faculty/${p.slug}`} className="flex h-full items-center gap-3 rounded-xl border border-line bg-white p-4 hover:border-brand">
                <Portrait name={tr(p.name, lang)} photo={p.photo} />
                <span className="min-w-0"><span className="block truncate font-semibold text-ink">{tr(p.name, lang)}</span>
                  <span className="block truncate text-[12.5px] text-ink-soft">{tr(RANK_LABELS[p.rank as keyof typeof RANK_LABELS], lang)}</span>
                  {viewer && p.profileId === viewer.id && <span className="text-[11.5px] font-semibold text-brand">{t("Your profile", "ملفك")}</span>}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="labs" title={t("Laboratories", "المعامل")} lang={lang}
        manage={allowedActions(viewer, [{ collection: "labs", mode: "add", label: { en: "Add laboratory", ar: "إضافة معمل" }, defaults: { dep: d.id, status: "draft", operational: "operational" }, record: rec, department: d.id }])}>
        {dLabs.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {dLabs.map((l) => <ContentCard key={l.id} href={`/academic/laboratories/${l.slug}`} image={l.image} title={tr(l.name, lang)} text={tr(l.overview, lang)} lang={lang} illustrative={l.illustrative} status={l.status} meta={<span>{l.room}</span>} />)}
          </div>
        ) : <p className="text-[14px] text-ink-soft">{t("Laboratories of this department will be listed here.", "ستُدرج معامل القسم هنا.")}</p>}
      </Section>

      {dResearch.length > 0 && (
        <Section tone="soft" id="research" title={t("Research", "البحث العلمي")} action={<MoreLink href="/research">{t("Research showcase", "معرض البحث")}</MoreLink>}>
          <ul className="grid gap-4 md:grid-cols-2">
            {dResearch.map((r) => (
              <li key={r.id} className="rounded-xl border border-line bg-white p-5">
                <div className="flex flex-wrap gap-2 text-[12px]"><span className="rounded bg-brand-soft px-2 py-0.5 font-semibold text-brand-ink">{r.stage === "completed" ? t("Completed", "مكتمل") : t("Ongoing", "جارٍ")}</span>{r.illustrative && <IllustrativeBadge lang={lang} />}</div>
                <h3 className="mt-2 font-semibold text-brand-ink"><Link href={`/research/projects/${r.slug}`} className="hover:underline">{tr(r.title, lang)}</Link></h3>
                <p className="mt-1 line-clamp-2 text-[13.5px] text-ink-soft">{tr(r.summary, lang)}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section id="news" title={t("Department news", "أخبار القسم")} lang={lang} action={<MoreLink href={`/news?department=${d.slug}`}>{t("All news", "كل الأخبار")}</MoreLink>}
        manage={allowedActions(viewer, [{ collection: "news", mode: "add", label: { en: "Add department news", ar: "إضافة خبر للقسم" }, defaults: { departmentId: d.id, status: "draft" }, record: rec }])}>
        {dNews.length ? (
          <div className="grid gap-5 md:grid-cols-3">
            {dNews.map((n) => <ContentCard key={n.id} href={`/news/${n.slug}`} image={n.image} title={tr(n.title, lang)} text={tr(n.excerpt, lang)} lang={lang} illustrative={n.illustrative} status={n.status} meta={<time dateTime={n.date}>{fmtDate(n.date, lang)}</time>} />)}
          </div>
        ) : <p className="text-[14px] text-ink-soft">{t("No department news yet.", "لا توجد أخبار للقسم بعد.")}</p>}
      </Section>

      {(dDocs.length > 0 || allowedActions(viewer, [{ collection: "academic_documents", mode: "add", label: { en: "x", ar: "x" }, record: rec }]).length > 0) && (
        <Section tone="soft" id="documents" title={t("Documents", "الوثائق")} lang={lang}
          manage={allowedActions(viewer, [{ collection: "academic_documents", mode: "add", label: { en: "Upload document", ar: "رفع وثيقة" }, defaults: { departmentId: d.id, category: "study_plan", status: "draft" }, record: rec }])}>
          <DocumentList docs={dDocs} lang={lang} />
        </Section>
      )}
    </>
  );
}
