/* Renders CMS page sections (statement, cards, timeline, list, positions)
 * with their verification state: verified, illustrative or pending. */

import { BadgeCheck, Compass, Eye, Flag, Lightbulb, Rocket, ShieldCheck, Sparkles, Target, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Lang } from "@/lib/i18n-core";
import { IllustrativeBadge } from "./blocks";

type Sec = Record<string, any>;
const ICONS: Record<string, React.ElementType> = { target: Target, eye: Eye, flag: Flag, users: Users, shield: ShieldCheck, lightbulb: Lightbulb, rocket: Rocket, compass: Compass, sparkles: Sparkles, check: BadgeCheck };
const tx = (o: Sec, k: string, lang: Lang) => String(o?.[`${k}_${lang}`] ?? o?.[`${k}_en`] ?? "");
const lt = (o: Sec, lang: Lang) => String(o?.[lang] ?? o?.en ?? "");

export function SectionTitle({ s, lang }: { s: Sec; lang: Lang }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="font-display text-[1.6rem] font-semibold text-brand-ink">{tx(s, "title", lang)}</h2>
      {s.illustrative && <IllustrativeBadge lang={lang} />}
    </div>
  );
}

export function PageSection({ s, lang, className }: { s: Sec; lang: Lang; className?: string }) {
  // Sections still waiting for official text are not shown at all (no
  // placeholder notices, no empty headings). They stay editable in the CMS.
  if (s.pending || (!tx(s, "body", lang) && !(s.items ?? []).length)) return null;
  switch (s.kind) {
    case "statement":
      return (
        <section className={cn("rounded-2xl border border-line bg-white p-7", className)} data-section={s.key}>
          <SectionTitle s={s} lang={lang} />
          <div className="prose-site mt-4">{tx(s, "body", lang).split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div>
        </section>
      );
    case "cards":
      return (
        <section className={className} data-section={s.key}>
          <SectionTitle s={s} lang={lang} />
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{(s.items ?? []).map((it: Sec, i: number) => {
            const Icon = ICONS[it.icon] ?? Sparkles;
            return (
              <li key={i} className="rounded-xl border border-line bg-white p-5">
                <span className="flex size-10 items-center justify-center rounded-lg bg-brand-soft text-brand" aria-hidden><Icon className="size-5" /></span>
                <h3 className="mt-3 font-semibold text-brand-ink">{lt(it, lang)}</h3>
                {tx(it, "body", lang) && <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">{tx(it, "body", lang)}</p>}
              </li>
            );
          })}</ul>
        </section>
      );
    case "timeline":
      return (
        <section className={className} data-section={s.key}>
          <SectionTitle s={s} lang={lang} />
          <ol className="mt-6 grid gap-5 md:grid-cols-4">{(s.items ?? []).map((it: Sec, i: number) => (
            <li key={i} className="relative rounded-xl border border-line bg-white p-5">
              <span className="font-display text-[2rem] font-semibold leading-none text-iu-orange">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 font-semibold text-brand-ink">{lt(it, lang)}</h3>
              {tx(it, "body", lang) && <p className="mt-1 text-[13.5px] text-ink-soft">{tx(it, "body", lang)}</p>}
            </li>
          ))}</ol>
        </section>
      );
    case "list":
    case "positions":
      return (
        <section className={cn("rounded-2xl border border-line bg-white p-7", className)} data-section={s.key}>
          <SectionTitle s={s} lang={lang} />
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">{(s.items ?? []).map((it: Sec, i: number) => <li key={i} className="flex gap-2 text-[14.5px]"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{lt(it, lang)}</li>)}</ul>
        </section>
      );
    default:
      return null;
  }
}
