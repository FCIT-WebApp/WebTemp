import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Network } from "lucide-react";
import { pageCtx, items, one, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { UNIT_KINDS, UNITS_PATH, groupUnits, unitPath } from "@/lib/units";
import { PageHeader, Section, tr, FilterChips, IllustrativeBadge, InfoNote, DraftBadge, MoreLink } from "@/components/site/blocks";
import { EmptyState } from "@/components/site/ui";
import { unitGroupIcon } from "@/components/site/unit-icons";

export const metadata: Metadata = { title: "Units & Centres", description: "The faculty's units and centres: what each one does, who it serves and how to reach it." };

export default async function UnitsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const ctx = await pageCtx(sp);
  const { lang, t, viewer } = ctx;
  const [units, staff] = await Promise.all([items("units", ctx), items("staff_members", ctx)]);
  const all = groupUnits(units);
  // An unknown ?group= shows the whole directory instead of an empty page.
  const active = all.find((g) => g.group.id === one(sp, "group"))?.group.id ?? null;
  const shown = active ? all.filter((g) => g.group.id === active) : all;
  return (
    <>
      <PageHeader lang={lang} title={t("Units & Centres", "الوحدات والمراكز")} eyebrow={t("Faculty", "الكلية")}
        summary={t("Find the unit that can help you: what it does, who it serves and how to reach it.", "تعرّف على الوحدة التي يمكنها مساعدتك: ما تقدمه، ومن تخدمه، وكيف تتواصل معها.")}
        crumbs={[{ label: t("Units & Centres", "الوحدات والمراكز") }]}
        actions={allowedActions(viewer, [
          { collection: "units", mode: "add", label: { en: "Add unit or centre", ar: "إضافة وحدة أو مركز" }, defaults: { status: "draft", kind: "unit", ...(active ? { group: active } : {}) }, record: { departmentId: null } },
          { collection: "units", mode: "manage", label: { en: "Manage units & centres", ar: "إدارة الوحدات والمراكز" }, record: { departmentId: null } },
        ])} />
      <Section>
        {units.some((u) => u.illustrative) && (
          <div className="mb-8"><InfoNote>{t("The faculty has not published its official list of units and centres yet. The entries marked as examples show how each unit will be presented; their descriptions and names of staff are not official.", "لم تُنشر القائمة الرسمية لوحدات الكلية ومراكزها بعد. توضح العناصر المعلَّمة «مثال توضيحي» طريقة عرض كل وحدة، والأوصاف وأسماء الأعضاء فيها ليست رسمية.")}</InfoNote></div>
        )}
        {all.length > 1 && (
          <FilterChips lang={lang} label={t("Unit group", "مجموعة الوحدات")} param="group" active={active} base={UNITS_PATH} options={all.map((g) => ({ value: g.group.id, label: tr(g.group.label, lang) }))} />
        )}
        {shown.length === 0 && <EmptyState icon={Network} title={t("No units have been published yet.", "لم تُنشر أي وحدات بعد.")} />}
        <div className="mt-10 space-y-12" data-units>
          {shown.map(({ group, units: list }) => {
            const Icon = unitGroupIcon(group.id);
            return (
              <section key={group.id} aria-labelledby={`group-${group.id}`} className="grid gap-6 border-t border-line pt-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10" data-unit-group={group.id}>
                <div className="flex gap-4 lg:block">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><Icon className="size-6" aria-hidden /></span>
                  <div className="lg:mt-4">
                    <h2 id={`group-${group.id}`} className="font-display text-[1.45rem] font-semibold leading-tight text-brand-ink">{tr(group.label, lang)}</h2>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">{tr(group.summary, lang)}</p>
                  </div>
                </div>
                <ul className="grid gap-5 sm:grid-cols-2">
                  {list.map((u) => {
                    const head = staff.find((s) => s.id === u.headId);
                    return (
                      <li key={u.id}>
                        <article className="group relative flex h-full flex-col rounded-xl border border-line bg-white p-5 transition-shadow hover:border-brand hover:shadow-[0_18px_40px_-24px_rgba(36,26,58,0.45)]">
                          <p className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-soft">
                            {tr(UNIT_KINDS[u.kind] ?? UNIT_KINDS.unit, lang)}
                            {u.illustrative && <IllustrativeBadge lang={lang} />}<DraftBadge status={u.status} lang={lang} />
                          </p>
                          <h3 className="mt-2 text-[17px] font-semibold leading-snug text-brand-ink">
                            <Link href={`${unitPath(u.slug)}${ctx.preview ? "?preview=1" : ""}`} className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-brand/40 group-hover:underline-offset-4">{tr(u.name, lang)}</Link>
                          </h3>
                          <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">{tr(u.summary, lang)}</p>
                          <p className="mt-auto flex items-center justify-between gap-3 pt-4 text-[13px] text-ink-soft">
                            <span>{head ? tr(head.name, lang) : ""}</span>
                            <ArrowRight className="size-4 shrink-0 text-brand transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
                          </p>
                        </article>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </Section>
      <Section tone="soft" title={t("Looking for something else?", "تبحث عن شيء آخر؟")}>
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <MoreLink href="/academic/laboratories">{t("Teaching and research laboratories", "معامل التدريس والبحث")}</MoreLink>
          <MoreLink href="/academic/departments">{t("Academic departments", "الأقسام العلمية")}</MoreLink>
          <MoreLink href="/contact">{t("Contact the Faculty", "تواصل مع الكلية")}</MoreLink>
        </div>
      </Section>
    </>
  );
}
