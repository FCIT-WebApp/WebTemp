import Link from "next/link";
import { Suspense } from "react";
import Image from "next/image";
import { ExternalLink, FlaskConical, LogIn, Mail, MapPin, Phone } from "lucide-react";
import { getNavigation } from "@/server/content/repository";
import { getSiteSettings, listPublic } from "@/server/content/site";
import { getTranslator } from "@/server/lang";
import { getViewer, clientViewer } from "@/server/viewer";
import { DATA_MODE } from "@/lib/config";
import { MainNav, MobileMainNav, WorkspaceMenu } from "./main-nav";
import { LangSwitch } from "./lang-switch";
import { AccountMenu, NotificationsBell } from "./account-menu";
import { SocialIcon } from "./social-icon";
import { LoginLink } from "./login-link";
import { SessionBridge } from "./session-bridge";

function Logo({ variant = "color", className = "h-[46px] w-auto" }: { variant?: "color" | "white"; className?: string }) {
  return (
    <Image src={variant === "white" ? "/brand/iu-logo-white.png" : "/brand/iu-logo.png"} alt="Innovation University"
      width={1040} height={329} priority className={className} />
  );
}

/**
 * Shared header of the unified website — identical for visitors and every
 * role. Rows: (1) social media / utility bar, (2) identity row, (3) sticky
 * main navigation. Signed-in users additionally see notifications, the
 * account menu and a "My workspace" menu built from their own permissions.
 */
export async function SiteHeader() {
  const { lang, t } = await getTranslator();
  const ar = lang === "ar";
  const [nav, settings, social, viewer] = await Promise.all([getNavigation("header"), getSiteSettings(), listPublic("social_links"), getViewer()]);
  const hotline = settings["contact.hotline"]?.value;
  const cv = clientViewer(viewer);

  return (
    <>
      {DATA_MODE === "demo" && (
        <div className="bg-warning text-[12.5px] font-medium text-white" data-demo-banner>
          <div className="container-site flex items-center gap-2 py-1.5">
            <FlaskConical className="size-3.5 shrink-0" aria-hidden />
            <span className="min-w-0">
              {ar
                ? "وضع العرض التجريبي: المحتوى المعلَّم «مثال توضيحي» بيانات نموذجية. الحقائق المؤسسية مأخوذة من موقع الجامعة الرسمي."
                : "Demonstration mode: content marked “Illustrative example” is sample data. Institutional facts come from the official university website."}
            </span>
          </div>
        </div>
      )}

      <SessionBridge viewer={cv} />
      {/* (1) Social media & utility bar */}
      <div className="bg-iu-navy text-white" data-utility-bar>
        <div className="container-site flex h-10 items-center justify-between gap-3 text-[12.5px]">
          <div className="flex min-w-0 items-center gap-1">
            {social.length > 0 && (
              <ul className="flex items-center gap-0.5" aria-label={ar ? "حسابات الكلية على وسائل التواصل" : "Faculty social media"}>
                {social.map((s) => (
                  <li key={s.id}>
                    <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex size-8 items-center justify-center rounded-md text-white/80 hover:bg-white/10 hover:text-white"
                      aria-label={`${t(s.label)} — ${ar ? "يفتح في نافذة جديدة" : "opens in a new tab"}`} data-social={s.platform}>
                      <SocialIcon platform={String(s.platform)} className="size-[15px]" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <span className="mx-2 hidden h-4 w-px bg-white/20 md:block" aria-hidden />
            <a href="https://iu.edu.eg/" target="_blank" rel="noreferrer" className="hidden items-center gap-1 text-white/75 hover:text-white md:inline-flex">
              {ar ? "جامعة الإبتكار" : "Innovation University"} <ExternalLink className="size-3" aria-hidden />
            </a>
            {hotline && (
              <a href={`tel:${t(hotline)}`} className="ms-3 hidden items-center gap-1.5 text-white/75 hover:text-white lg:inline-flex" dir="ltr">
                <Phone className="size-3.5" aria-hidden /> {t(hotline)}
              </a>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <LangSwitch lang={lang} tone="dark" className="py-1" />
            {cv ? (
              <>
                <NotificationsBell lang={lang} />
                <Suspense fallback={null}><AccountMenu viewer={cv} lang={lang} /></Suspense>
              </>
            ) : (
              <Suspense fallback={<Link href="/login" className="ms-1 rounded-md bg-cta px-3 py-1.5 text-[12.5px] font-semibold text-white">{ar ? "تسجيل الدخول" : "Login"}</Link>}>
                <LoginLink lang={lang} />
              </Suspense>
            )}
          </div>
        </div>
      </div>

      {/* (2) Identity row */}
      <header className="border-b border-line bg-white">
        <div className="container-site flex h-[78px] items-center justify-between gap-4">
          <Link href="/" className="flex min-w-0 items-center gap-3.5" aria-label={ar ? "الصفحة الرئيسية — كلية الحاسبات وتكنولوجيا المعلومات" : "Home — Faculty of Computers & Information Technology"}>
            <Logo className="h-[44px] w-auto shrink-0 sm:h-[48px]" />
            <span className="hidden h-10 w-px bg-line sm:block" aria-hidden />
            <span className="hidden min-w-0 leading-tight sm:block">
              <span className="block truncate font-display text-[16px] font-semibold text-brand-ink">
                {ar ? "كلية الحاسبات وتكنولوجيا المعلومات" : "Faculty of Computers & Information Technology"}
              </span>
              <span className="block text-[12.5px] text-ink-soft">{ar ? "جامعة الإبتكار · مدينة العاشر من رمضان" : "Innovation University · 10th of Ramadan City"}</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            {cv && <WorkspaceMenu lang={lang} viewer={cv} />}
            <Link href="/academic/programmes" className="hidden items-center rounded-md bg-cta px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-cta-hover md:inline-flex">
              {ar ? "استكشف البرامج" : "Explore programmes"}
            </Link>
            {!cv && (
              <Link href="/contact" className="hidden items-center gap-1.5 rounded-md border border-line px-3.5 py-2 text-[13.5px] font-semibold text-brand-ink hover:bg-brand-soft xl:inline-flex">
                <Mail className="size-4" aria-hidden /> {ar ? "تواصل معنا" : "Contact"}
              </Link>
            )}
            <MobileMainNav items={nav} lang={lang} viewer={cv} />
          </div>
        </div>
      </header>

      {/* (3) Main navigation (sticky) */}
      <div className="sticky top-0 z-40 bg-brand shadow-[0_6px_16px_-12px_rgba(36,26,58,0.6)]" data-main-nav>
        <div className="container-site">
          <MainNav items={nav} lang={lang} />
        </div>
      </div>
    </>
  );
}

export async function SiteFooter() {
  const { lang, t } = await getTranslator();
  const ar = lang === "ar";
  const [nav, quick, settings, social] = await Promise.all([getNavigation("header"), getNavigation("quick_links"), getSiteSettings(), listPublic("social_links")]);
  const s = (k: string) => settings[k]?.value;
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-iu-navy text-white">
      <div className="h-1 bg-[linear-gradient(90deg,var(--brand)_0%,var(--brand)_60%,var(--iu-orange)_60%)]" aria-hidden />
      <div className="container-site grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo variant="white" className="h-[52px] w-auto" />
          <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-white/70">{t(s("footer.about"))}</p>
          {social.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label={ar ? "حسابات التواصل الاجتماعي" : "Social media"}>
              {social.map((x) => (
                <li key={x.id}>
                  <a href={x.url} target="_blank" rel="noreferrer" aria-label={t(x.label)} className="inline-flex size-9 items-center justify-center rounded-md border border-white/15 text-white/80 hover:border-white/40 hover:text-white">
                    <SocialIcon platform={String(x.platform)} className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <nav aria-label={ar ? "استكشف" : "Explore"}>
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.12em] text-white/55">{ar ? "استكشف" : "Explore"}</h3>
          <ul className="mt-4 space-y-2.5 text-[14px]">
            {nav.filter((n) => n.href !== "/").map((n) => <li key={n.id}><Link href={n.href} className="text-white/80 hover:text-white">{t(n.label)}</Link></li>)}
          </ul>
        </nav>
        <nav aria-label={ar ? "روابط سريعة" : "Quick links"}>
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.12em] text-white/55">{ar ? "روابط سريعة" : "Quick links"}</h3>
          <ul className="mt-4 space-y-2.5 text-[14px]">
            {quick.map((n) => (
              <li key={n.id}>
                <Link href={n.href} target={n.external ? "_blank" : undefined} rel={n.external ? "noreferrer" : undefined} className="inline-flex items-center gap-1 text-white/80 hover:text-white">
                  {t(n.label)} {n.external && <ExternalLink className="size-3 opacity-60" aria-hidden />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.12em] text-white/55">{ar ? "تواصل معنا" : "Contact"}</h3>
          <ul className="mt-4 space-y-3 text-[14px] text-white/80">
            {s("contact.address") && <li className="flex gap-2.5"><MapPin className="mt-0.5 size-4 shrink-0 text-iu-orange" aria-hidden />{t(s("contact.address"))}</li>}
            {s("contact.hotline") && (
              <li className="flex gap-2.5"><Phone className="mt-0.5 size-4 shrink-0 text-iu-orange" aria-hidden />
                <a href={`tel:${t(s("contact.hotline"))}`} dir="ltr" className="hover:text-white">{ar ? "الخط الساخن" : "Hotline"} {t(s("contact.hotline"))}</a>
              </li>
            )}
            <li className="flex gap-2.5"><LogIn className="mt-0.5 size-4 shrink-0 text-iu-orange" aria-hidden /><Link href="/login" className="hover:text-white">{ar ? "تسجيل الدخول للعاملين والطلاب" : "Staff & student sign-in"}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-site flex flex-col gap-2 py-5 text-[12.5px] text-white/55 md:flex-row md:items-center md:justify-between">
          <p>© {year} {ar ? "جامعة الإبتكار — كلية الحاسبات وتكنولوجيا المعلومات" : "Innovation University — Faculty of Computers & Information Technology"}</p>
          <p>{ar ? "المحتوى المعلَّم «مثال توضيحي» محتوى لأغراض العرض." : "Content marked “Illustrative example” is demonstration content."}</p>
        </div>
      </div>
    </footer>
  );
}
