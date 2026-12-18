import type { Metadata } from "next";
import Link from "next/link";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { canOpen } from "@/lib/portal-access";
import { PageHeader, Section, DocumentList, InfoNote, ForYou, tr } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Academic regulations", description: "Download the academic regulations of the faculty." };

export default async function RegulationsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const docs = (await items("academic_documents", ctx)).filter((d) => d.category === "regulations" || d.category === "programme");
  const current = docs.filter((d) => d.category === "regulations");
  const other = docs.filter((d) => d.category !== "regulations");
  return (
    <>
      <PageHeader lang={lang} title={t("Academic regulations", "اللائحة الأكاديمية")} eyebrow={t("Academic · Download", "الشؤون الأكاديمية · تحميل")}
        summary={t("The rules governing study, registration, assessment and graduation.", "القواعد المنظمة للدراسة والتسجيل والتقييم والتخرج.")}
        crumbs={[{ label: t("Academic", "الشؤون الأكاديمية"), href: "/academic" }, { label: t("Academic regulations", "اللائحة الأكاديمية") }]}
        actions={allowedActions(viewer, [
          { collection: "academic_documents", mode: "add", label: { en: "Upload new version", ar: "رفع إصدار جديد" }, defaults: { category: "regulations", status: "draft" }, record: { departmentId: null } },
          { collection: "academic_documents", mode: "manage", label: { en: "Manage documents", ar: "إدارة الوثائق" }, record: { departmentId: viewer?.departmentId ?? null } },
        ])} />
      <Section title={t("Current regulations", "اللائحة الحالية")}>
        <DocumentList docs={current} lang={lang} />
        {viewer && canOpen(viewer.permissions, viewer.role, "regulations", "rules") && (
          <div className="mt-6"><ForYou lang={lang} role={tr(viewer.roleLabel, lang)} title={t("Academic rules tools", "أدوات القواعد الأكاديمية")}>
            <Link className="text-brand hover:underline" href="/portal/regulations/rules">{t("Rules engine, regulation versions and cohorts", "محرك القواعد وإصدارات اللوائح والدفعات")}</Link>
          </ForYou></div>
        )}
      </Section>
      {other.length > 0 && <Section tone="soft" title={t("Programme documents", "وثائق البرنامج")}><DocumentList docs={other} lang={lang} /></Section>}
      <Section><InfoNote>{t("The official, approved regulations are the reference. Files marked as illustrative are samples for the demonstration platform.", "اللائحة الرسمية المعتمدة هي المرجع. الملفات المعلّمة بأنها توضيحية نماذج لمنصة العرض.")}</InfoNote></Section>
    </>
  );
}
