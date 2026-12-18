import type { Metadata } from "next";
import Link from "next/link";
import { pageCtx, items, one, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { sameDept, sortByDateDesc } from "@/server/content/site";
import { PageHeader, Section, tr, ContentCard, FilterChips, fmtDate } from "@/components/site/blocks";

export const metadata: Metadata = { title: "News", description: "News from the Faculty of Computers & Information Technology." };

export default async function NewsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const ctx = await pageCtx(sp);
  const { lang, t, viewer } = ctx;
  const [news, cats, deps] = await Promise.all([items("news", ctx), items("blog_categories", ctx), items("departments", ctx)]);
  const cat = one(sp, "category"); const tag = one(sp, "tag"); const depSlug = one(sp, "department");
  const dep = deps.find((d) => d.slug === depSlug);
  const list = sortByDateDesc(news).filter((n) => (!cat || n.categoryId === cat) && (!tag || (n.tags ?? []).includes(tag)) && (!dep || sameDept(n.departmentId, dep.id)));
  const [lead, ...rest] = list;
  return (
    <>
      <PageHeader lang={lang} title={t("News", "الأخبار")} eyebrow={t("News & events", "الأخبار والفعاليات")} crumbs={[{ label: t("News", "الأخبار") }]}
        summary={t("Stories from the faculty's students, staff, laboratories and partners.", "قصص من طلاب الكلية وأعضائها ومعاملها وشركائها.")}
        actions={allowedActions(viewer, [{ collection: "news", mode: "add", label: { en: "Add news", ar: "إضافة خبر" }, defaults: { status: "draft", date: new Date().toISOString().slice(0, 10), departmentId: viewer?.role === "dept_head" ? viewer.departmentId : null }, record: { departmentId: viewer?.departmentId ?? null } },
          { collection: "news", mode: "manage", label: { en: "Manage news", ar: "إدارة الأخبار" }, record: { departmentId: viewer?.departmentId ?? null } }])} />
      <Section>
        <div className="space-y-3">
          <FilterChips lang={lang} label={t("Category", "الفئة")} param="category" active={cat} base="/news" options={cats.map((c) => ({ value: String(c.id), label: tr(c.name, lang) }))} />
          {(tag || dep) && <p className="text-[13.5px] text-ink-soft">{tag ? t(`Tag: #${tag}`, `الوسم: #${tag}`) : ""} {dep ? tr(dep.name, lang) : ""} — <Link href="/news" className="text-brand hover:underline">{t("clear", "إزالة")}</Link></p>}
        </div>
        {lead ? (
          <>
            <div className="mt-8"><ContentCard href={`/news/${lead.slug}`} image={lead.image} title={tr(lead.title, lang)} text={tr(lead.excerpt, lang)} lang={lang} illustrative={lead.illustrative} status={lead.status} className="md:grid md:grid-cols-2" meta={<time dateTime={lead.date}>{fmtDate(lead.date, lang)}</time>} /></div>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((n) => <ContentCard key={n.id} href={`/news/${n.slug}`} image={n.image} title={tr(n.title, lang)} text={tr(n.excerpt, lang)} lang={lang} illustrative={n.illustrative} status={n.status} meta={<><time dateTime={n.date}>{fmtDate(n.date, lang)}</time><span>· {tr(cats.find((c) => c.id === n.categoryId)?.name, lang)}</span></>} />)}
            </div>
          </>
        ) : <p className="mt-8 rounded-xl border border-dashed border-line bg-white p-10 text-center text-ink-soft">{t("No news matches these filters.", "لا توجد أخبار مطابقة.")}</p>}
      </Section>
    </>
  );
}
