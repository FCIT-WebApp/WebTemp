import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { pageCtx, items, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { getPublic } from "@/server/content/site";
import { PageHeader, Section, tr, DraftBadge, IllustrativeBadge } from "@/components/site/blocks";
import { PageSection } from "@/components/site/page-sections";
import { SourceNote } from "@/components/site/ui";
import { PAGE_SLUG_RE, SYSTEM_PAGE_ROUTES } from "@/lib/page-routes";

/**
 * Dynamic CMS page (V3.2 corrections): every page created in the CMS is
 * published at /pages/<slug>, inside the shared website shell, in Arabic and
 * English. Visitors only see published pages; unknown, draft, unpublished and
 * archived pages return 404. Editors may open drafts with ?preview=1.
 */
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = PAGE_SLUG_RE.test(slug) ? await getPublic("pages", slug) : null;
  return p ? { title: String(p.title?.en ?? slug), description: p.summary?.en ? String(p.summary.en) : undefined } : { title: "Page not found" };
}

export default async function CmsPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  if (!PAGE_SLUG_RE.test(slug)) notFound();
  // System pages keep their own addresses.
  if (SYSTEM_PAGE_ROUTES[slug]) redirect(`${SYSTEM_PAGE_ROUTES[slug]}${sp.preview === "1" ? "?preview=1" : ""}`);
  const ctx = await pageCtx(sp);
  const { lang, t, viewer, preview } = ctx;
  const page = (await items("pages", ctx)).find((p) => p.slug === slug);
  if (!page) notFound();
  const sections = ((page.sections ?? []) as Record<string, unknown>[]).map((s) => ({ kind: "statement", ...s }) as Record<string, unknown>);
  const body = tr(page.body, lang);
  const isDraft = page.status !== "published";
  return (
    <>
      <PageHeader
        lang={lang} title={tr(page.title, lang)} summary={tr(page.summary, lang) || null} image={page.heroImage ?? null}
        crumbs={[{ label: tr(page.title, lang) }]}
        badge={<>{page.illustrative && <IllustrativeBadge lang={lang} tone="dark" />}<DraftBadge status={page.status} lang={lang} /></>}
        actions={allowedActions(viewer, [{ collection: "pages", mode: "edit", id: String(page.id), ids: [String(page.id)], label: { en: "Edit page", ar: "تعديل الصفحة" }, record: { departmentId: null } }])}
      />
      <Section>
        <article className="mx-auto max-w-3xl space-y-10" data-cms-page={slug}>
          {preview && isDraft && (
            <p className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-[14px]" role="status" data-preview-banner>
              {t("Preview — this page is not published. Visitors cannot see it.", "معاينة — هذه الصفحة غير منشورة ولا يراها الزوار.")}
            </p>
          )}
          {body && <div className="prose-site" data-page-body>{body.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div>}
          {sections.map((s, i) => <div key={String(s.key ?? i)} id={String(s.key ?? `section-${i + 1}`)} className="scroll-mt-20"><PageSection s={s} lang={lang} /></div>)}
          <SourceNote url={page.sourceUrl ?? null} lang={lang} />
          <Link href="/" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand hover:underline" data-back>
            <ArrowLeft className="size-4 rtl:rotate-180" /> {t("Back to the homepage", "العودة إلى الصفحة الرئيسية")}
          </Link>
        </article>
      </Section>
    </>
  );
}
