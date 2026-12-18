import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { canOpen } from "@/lib/portal-access";
import { PageHeader, Section, tr, DocumentList, ForYou, InfoNote } from "@/components/site/blocks";
import { PageSection } from "@/components/site/page-sections";

export const metadata: Metadata = { title: "Quality assurance", description: "Quality assurance and accreditation at the faculty." };

/**
 * Public quality information + quality documents. Confidential records
 * (evidence, audits, reports) are never rendered here: authorised quality
 * roles see only counts from the server-scoped query and links to their tools.
 */
export default async function QualityPage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const [pages, docs] = await Promise.all([items("pages", ctx), items("academic_documents", ctx)]);
  const page = pages.find((p) => p.slug === "quality-assurance");
  const qDocs = docs.filter((d) => d.category === "quality");
  const qualityRole = !!viewer && canOpen(viewer.permissions, viewer.role, "quality", "");
  const evidence = qualityRole ? await import("@/server/actions/records").then((m) => m.listRecords("evidence")).then((r) => (r.ok ? r.items ?? [] : [])).catch(() => []) : [];
  const mine = (evidence as Record<string, unknown>[]).filter((e) => e.responsibleId === viewer?.id || e.reviewerId === viewer?.id);
  const pending = (evidence as Record<string, unknown>[]).filter((e) => e.status === "under_review").length;
  return (
    <>
      <PageHeader lang={lang} title={t("Quality assurance & accreditation", "ضمان الجودة والاعتماد")} eyebrow={t("Faculty", "الكلية")}
        summary={t("How the faculty assures and continuously improves the quality of its programmes.", "كيف تضمن الكلية جودة برامجها وتطورها باستمرار.")} crumbs={[{ label: t("Quality assurance", "ضمان الجودة") }]}
        actions={allowedActions(viewer, [
          ...(page ? [{ collection: "pages", mode: "edit" as const, id: String(page.id), ids: [String(page.id)], label: { en: "Edit page", ar: "تعديل الصفحة" }, record: { departmentId: null } }] : []),
          { collection: "academic_documents", mode: "add", label: { en: "Publish quality document", ar: "نشر وثيقة جودة" }, defaults: { category: "quality", status: "draft" }, record: { departmentId: null } },
        ])} />
      <Section>
        {qualityRole && viewer && (
          <div className="mb-10"><ForYou lang={lang} role={tr(viewer.roleLabel, lang)} title={t("Your quality work", "عملك في الجودة")}>
            <ul className="grid gap-3 sm:grid-cols-3" data-quality-summary>
              <li className="rounded-lg bg-white p-3"><span className="block text-[1.6rem] font-semibold text-brand-ink">{mine.length}</span>{t("evidence items assigned to you", "دليلاً مسنداً إليك")}</li>
              <li className="rounded-lg bg-white p-3"><span className="block text-[1.6rem] font-semibold text-brand-ink">{evidence.length}</span>{t("evidence items you may view", "دليلاً يمكنك الاطلاع عليه")}</li>
              <li className="rounded-lg bg-white p-3"><span className="block text-[1.6rem] font-semibold text-brand-ink">{pending}</span>{t("awaiting review", "بانتظار المراجعة")}</li>
            </ul>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1"><Link className="text-brand hover:underline" href="/portal/quality/review">{t("Evidence management", "إدارة الأدلة")}</Link><Link className="text-brand hover:underline" href="/portal/quality/dashboard">{t("Quality dashboard", "لوحة الجودة")}</Link></p>
            <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-ink-soft"><Lock className="size-3.5" aria-hidden />{t("Confidential evidence is visible only to the people assigned to it and to authorised approvers.", "الأدلة السرية مرئية فقط للمسندة إليهم ولأصحاب صلاحية الاعتماد.")}</p>
          </ForYou></div>
        )}
        <div className="space-y-12">{((page?.sections ?? []) as Record<string, any>[]).map((s) => <PageSection key={s.key} s={s} lang={lang} />)}</div>
      </Section>
      <Section tone="soft" id="documents" title={t("Quality documents", "وثائق الجودة")}>
        <DocumentList docs={qDocs} lang={lang} />
        <div className="mt-6"><InfoNote>{t("Accreditation evidence, internal audits and confidential reports are managed in the restricted quality workspace and are never published on this page.", "تُدار أدلة الاعتماد والمراجعات الداخلية والتقارير السرية في مساحة الجودة المقيدة، ولا تُنشر في هذه الصفحة.")}</InfoNote></div>
      </Section>
    </>
  );
}
