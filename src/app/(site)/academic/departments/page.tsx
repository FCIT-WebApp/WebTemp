import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, FlaskConical, Users } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { sameDept } from "@/server/content/site";
import { PageHeader, Section, tr, ForYou, IllustrativeBadge } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Departments", description: "The four academic departments of the Faculty of Computers & Information Technology." };

export default async function DepartmentsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const [deps, staff, labs] = await Promise.all([items("departments", ctx), items("staff_members", ctx), items("labs", ctx)]);
  const mine = viewer?.departmentId ? deps.find((d) => sameDept(d.id, viewer.departmentId)) : null;
  return (
    <>
      <PageHeader lang={lang} title={t("Academic departments", "الأقسام العلمية")} eyebrow={t("Academic", "الشؤون الأكاديمية")}
        summary={t("The faculty is organised in four departments. Each department page presents its focus, people, laboratories and activities.", "تنتظم الكلية في أربعة أقسام علمية، وتعرض صفحة كل قسم مجاله وأعضاءه ومعامله وأنشطته.")}
        crumbs={[{ label: t("Academic", "الشؤون الأكاديمية"), href: "/academic" }, { label: t("Departments", "الأقسام") }]}
        actions={allowedActions(viewer, [{ collection: "departments", mode: "manage", label: { en: "Manage departments", ar: "إدارة الأقسام" }, department: viewer?.departmentId, record: { departmentId: viewer?.departmentId ?? null } }])} />
      <Section>
        {mine && (
          <div className="mb-8"><ForYou lang={lang} role={tr(viewer!.roleLabel, lang)} title={t("Your department", "قسمك")}>
            <Link href={`/academic/departments/${mine.slug}`} className="font-semibold text-brand hover:underline">{tr(mine.name, lang)}</Link>
          </ForYou></div>
        )}
        <div className="grid gap-6 md:grid-cols-2">
          {deps.map((d) => {
            const people = staff.filter((s) => sameDept(s.dep, d.id)).length;
            const nlabs = labs.filter((l) => sameDept(l.dep, d.id)).length;
            return (
              <article key={d.id} className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white sm:flex-row">
                {d.image && <div className="relative aspect-[16/10] sm:aspect-auto sm:w-56 sm:shrink-0"><Image src={d.image} alt="" fill sizes="300px" className="object-cover" /></div>}
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-brand">{d.code}</p>
                  <h2 className="mt-1 font-display text-[1.35rem] font-semibold text-brand-ink">
                    <Link href={`/academic/departments/${d.slug}`} className="after:absolute after:inset-0">{tr(d.name, lang)}</Link>
                  </h2>
                  {d.focus && <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">{tr(d.focus, lang)}</p>}
                  <div className="mt-auto flex flex-wrap items-center gap-4 pt-4 text-[13px] text-ink-soft">
                    <span className="inline-flex items-center gap-1"><Users className="size-4" aria-hidden />{people} {t("faculty", "عضو")}</span>
                    <span className="inline-flex items-center gap-1"><FlaskConical className="size-4" aria-hidden />{nlabs} {t("labs", "معامل")}</span>
                    {d.illustrative && <IllustrativeBadge lang={lang} />}
                    <ArrowRight className="ms-auto size-4 text-brand rtl:rotate-180" aria-hidden />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <p className="mt-6 text-[12.5px] text-ink-soft">{t("Department names are official (iu.edu.eg). Descriptions marked as illustrative will be replaced by the departments' approved texts.", "أسماء الأقسام رسمية (iu.edu.eg)، والأوصاف المعلّمة بأنها توضيحية ستُستبدل بالنصوص المعتمدة من الأقسام.")}</p>
      </Section>
    </>
  );
}
