import Image from "next/image";
import { BookOpenCheck, FlaskConical, ShieldCheck } from "lucide-react";
import type { Lang } from "@/lib/i18n-core";

/**
 * Sign-in / password pages inside the unified website shell (V3.2). The
 * shared header (with language switch) and footer come from the (site)
 * layout; this frame adds the faculty identity panel — official IU logo at
 * its native aspect ratio on IU purple over the campus photograph — next to
 * the form.
 */
export function AuthLayout({ lang, title, intro, children }: { lang: Lang; title: string; intro?: string; children: React.ReactNode }) {
  const ar = lang === "ar";
  const points = ar
    ? [
        { icon: BookOpenCheck, text: "الموقع نفسه، مع الأقسام والإجراءات المصرّح بها لك" },
        { icon: ShieldCheck, text: "الصلاحيات تُقرأ من قاعدة البيانات، وليس من اختيارك عند الدخول" },
        { icon: FlaskConical, text: "تعود إلى الصفحة التي كنت تتصفحها بعد تسجيل الدخول" },
      ]
    : [
        { icon: BookOpenCheck, text: "The same website, with the sections and actions you are authorised for" },
        { icon: ShieldCheck, text: "Permissions come from the database — never from a choice made at sign-in" },
        { icon: FlaskConical, text: "You return to the page you were browsing after signing in" },
      ];
  return (
    <div className="bg-brand-soft py-10 sm:py-14">
      <div className="container-site">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-30px_rgba(36,26,58,0.5)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <section className="relative isolate flex flex-col justify-between gap-8 overflow-hidden bg-brand-deep p-7 text-white sm:p-10" aria-label={ar ? "هوية الكلية" : "Faculty identity"}>
            <Image src="/campus/home-hero.jpg" alt="" fill priority sizes="(min-width:1024px) 480px, 100vw" className="-z-20 object-cover" />
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(165deg,rgba(36,26,58,0.92)_0%,rgba(101,75,153,0.7)_50%,rgba(36,26,58,0.94)_92%)]" aria-hidden />
            <Image src="/brand/iu-logo-white.png" alt="Innovation University" width={1040} height={329} className="h-[52px] w-auto self-start" priority />
            <div>
              <span className="inline-block h-1 w-14 rounded-full bg-iu-orange" aria-hidden />
              <p className="mt-4 font-display text-[1.75rem] font-semibold leading-[1.2] sm:text-[2rem]">
                {ar ? "كلية الحاسبات وتكنولوجيا المعلومات" : "Faculty of Computers & Information Technology"}
              </p>
              <ul className="mt-6 hidden space-y-3 sm:block">
                {points.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-start gap-3 text-[14px] leading-snug text-white/85">
                    <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-white/12 ring-1 ring-white/20" aria-hidden><Icon className="size-4" /></span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-[12.5px] text-white/65">{ar ? "جامعة الإبتكار · مدينة العاشر من رمضان" : "Innovation University · 10th of Ramadan City"}</p>
          </section>
          <section className="p-7 sm:p-10">
            <div className="mx-auto w-full max-w-[420px]">
              <h1 className="font-display text-[2rem] font-semibold leading-tight text-brand-ink">{title}</h1>
              {intro && <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">{intro}</p>}
              <div className="mt-7">{children}</div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
