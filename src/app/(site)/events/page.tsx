import type { Metadata } from "next";
import Link from "next/link";
import { pageCtx, items, one, type SP } from "@/server/content/page-context";
import { allowedActions } from "@/server/manage";
import { PageHeader, Section, tr, FilterChips, IllustrativeBadge, EventMeta, DraftBadge } from "@/components/site/blocks";
import { DateBlock } from "@/components/site/ui";

export const metadata: Metadata = { title: "Events", description: "Upcoming and past events of the faculty." };

export default async function EventsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const ctx = await pageCtx(sp);
  const { lang, t, viewer } = ctx;
  const events = await items("events", ctx);
  const when = one(sp, "when") ?? "upcoming";
  const now = new Date().toISOString();
  const upcoming = events.filter((e) => String(e.endsAt ?? e.startsAt) >= now).sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)));
  const past = events.filter((e) => String(e.endsAt ?? e.startsAt) < now).sort((a, b) => String(b.startsAt).localeCompare(String(a.startsAt)));
  const list = when === "past" ? past : upcoming;
  return (
    <>
      <PageHeader lang={lang} title={t("Events", "الفعاليات")} eyebrow={t("News & events", "الأخبار والفعاليات")} crumbs={[{ label: t("Events", "الفعاليات") }]}
        summary={t("Workshops, seminars, competitions and open days.", "ورش العمل والندوات والمسابقات والأيام المفتوحة.")}
        actions={allowedActions(viewer, [{ collection: "events", mode: "add", label: { en: "Add event", ar: "إضافة فعالية" }, defaults: { status: "draft" }, record: { departmentId: viewer?.departmentId ?? null } }])} />
      <Section>
        <FilterChips lang={lang} label={t("When", "التوقيت")} param="when" active={when === "upcoming" ? null : when} base="/events" options={[{ value: "past", label: t("Past events", "فعاليات سابقة") }]} />
        <p className="mt-4 text-[13.5px] font-semibold text-brand-ink">{when === "past" ? t("Past events", "فعاليات سابقة") : t("Upcoming events", "الفعاليات القادمة")}</p>
        <ul className="mt-4 space-y-4">
          {list.map((e) => (
            <li key={e.id} className="relative flex gap-5 rounded-2xl border border-line bg-white p-5 hover:border-brand">
              <DateBlock iso={e.startsAt} lang={lang} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-soft"><EventMeta e={e} lang={lang} />{e.illustrative && <IllustrativeBadge lang={lang} />}<DraftBadge status={e.status} lang={lang} /></div>
                <h2 className="mt-1.5 text-[17px] font-semibold text-brand-ink"><Link href={`/events/${e.slug}`} className="after:absolute after:inset-0">{tr(e.title, lang)}</Link></h2>
                <p className="mt-1 line-clamp-2 text-[14px] text-ink-soft">{tr(e.description, lang)}</p>
              </div>
            </li>
          ))}
        </ul>
        {!list.length && <p className="mt-4 rounded-xl border border-dashed border-line bg-white p-10 text-center text-ink-soft">{when === "past" ? t("No past events.", "لا توجد فعاليات سابقة.") : t("No upcoming events are scheduled yet.", "لا توجد فعاليات قادمة مجدولة بعد.")}</p>}
      </Section>
    </>
  );
}
