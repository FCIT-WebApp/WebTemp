import type { Metadata } from "next";
import { pageCtx, items, one, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { PageHeader, Section, DocumentList, FilterChips, InfoNote, ForYou, tr } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Study plans", description: "Study plans of the bachelor's programme by specialisation." };

export default async function StudyPlansPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const ctx = await pageCtx(sp);
  const { lang, t, viewer } = ctx;
  const docs = (await items("academic_documents", ctx)).filter((d) => d.category === "study_plan");
  const years = [...new Set(docs.map((d) => String(d.academicYear ?? "")).filter(Boolean))].sort().reverse();
  const year = one(sp, "year");
  const list = docs.filter((d) => !year || d.academicYear === year);
  const student = viewer?.role === "student" ? await import("@/server/actions/records").then((m) => m.listRecords("students")).then((r) => (r.ok ? (r.items ?? [])[0] : null)).catch(() => null) : null;
  const myPlan = student ? docs.find((d) => d.track && d.track === student.track) : null;
  return (
    <>
      <PageHeader lang={lang} title={t("Study plans", "الخطط الدراسية")} eyebrow={t("Academic", "الشؤون الأكاديمية")}
        summary={t("Semester-by-semester plans for each specialisation of the bachelor's programme.", "الخطط الفصلية لكل تخصص في برنامج البكالوريوس.")}
        crumbs={[{ label: t("Academic", "الشؤون الأكاديمية"), href: "/academic" }, { label: t("Study plans", "الخطط الدراسية") }]}
        actions={allowedActions(viewer, [
          { collection: "academic_documents", mode: "add", label: { en: "Upload study plan", ar: "رفع خطة دراسية" }, defaults: { category: "study_plan", status: "draft", departmentId: viewer?.departmentId ?? null }, record: { departmentId: viewer?.departmentId ?? null } },
          { collection: "academic_documents", mode: "manage", label: { en: "Manage documents", ar: "إدارة الوثائق" }, record: { departmentId: viewer?.departmentId ?? null } },
        ])} />
      <Section>
        {myPlan && viewer && <div className="mb-8"><ForYou lang={lang} role={tr(viewer.roleLabel, lang)} title={t("Your specialisation's plan", "خطة تخصصك")}><p>{tr(myPlan.title, lang)} — <a className="font-semibold text-brand hover:underline" href={myPlan.file?.url} download>{t("Download", "تحميل")}</a></p></ForYou></div>}
        {years.length > 1 && <div className="mb-6"><FilterChips lang={lang} label={t("Academic year", "العام الأكاديمي")} param="year" active={year} base="/academic/study-plans" options={years.map((y) => ({ value: y, label: y }))} /></div>}
        <DocumentList docs={list} lang={lang} />
        <div className="mt-6"><InfoNote>{t("Documents marked as illustrative are samples prepared for the demonstration and will be replaced by the approved plans.", "الوثائق المعلّمة بأنها توضيحية نماذج أُعدت للعرض وستُستبدل بالخطط المعتمدة.")}</InfoNote></div>
      </Section>
    </>
  );
}
