import type { Metadata } from "next";
import { pageCtx, items, one, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { sameDept } from "@/server/content/site";
import { PageHeader, Section, tr, ContentCard, FilterChips } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Laboratories", description: "Teaching and research laboratories of the faculty." };

export default async function LabsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const ctx = await pageCtx(sp);
  const { lang, t, viewer } = ctx;
  const [labs, deps] = await Promise.all([items("labs", ctx), items("departments", ctx)]);
  const depSlug = one(sp, "department");
  const dep = deps.find((d) => d.slug === depSlug);
  const list = labs.filter((l) => !dep || sameDept(l.dep, dep.id));
  return (
    <>
      <PageHeader lang={lang} title={t("Laboratories", "المعامل")} eyebrow={t("Academic", "الشؤون الأكاديمية")}
        summary={t("Hands-on learning spaces for programming, AI, cybersecurity, networks and digital media.", "مساحات تعلم تطبيقي للبرمجة والذكاء الاصطناعي والأمن السيبراني والشبكات والوسائط الرقمية.")}
        crumbs={[{ label: t("Academic", "الشؤون الأكاديمية"), href: "/academic" }, { label: t("Laboratories", "المعامل") }]}
        actions={allowedActions(viewer, [{ collection: "labs", mode: "add", label: { en: "Add laboratory", ar: "إضافة معمل" }, defaults: { status: "draft", dep: viewer?.departmentId ?? null, operational: "operational" }, record: { departmentId: viewer?.departmentId ?? null }, department: viewer?.role === "dept_head" ? viewer.departmentId : null }])} />
      <Section>
        <FilterChips lang={lang} label={t("Filter by department", "تصفية حسب القسم")} param="department" active={depSlug} base="/academic/laboratories" options={deps.map((d) => ({ value: String(d.slug), label: tr(d.name, lang) }))} />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((l) => (
            <ContentCard key={l.id} href={`/academic/laboratories/${l.slug}`} image={l.image} imageAlt="" title={tr(l.name, lang)} text={tr(l.overview, lang)} lang={lang} illustrative={l.illustrative} status={l.status}
              meta={<span>{[l.code, l.room, l.capacity ? t(`${l.capacity} seats`, `${l.capacity} مقعداً`) : null].filter(Boolean).join(" · ")}</span>}
              footer={<span className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${l.operational === "maintenance" ? "bg-warning/15 text-[#8a5a00]" : "bg-success/12 text-success"}`}>{l.operational === "maintenance" ? t("Under maintenance", "تحت الصيانة") : t("Operational", "يعمل")}</span>} />
          ))}
        </div>
      </Section>
    </>
  );
}
