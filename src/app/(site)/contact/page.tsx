import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { pageCtx, type SP } from "@/server/content/page-context";
import { getSiteSettings } from "@/server/content/site";
import { canOpen } from "@/lib/portal-access";
import { PageHeader, Section, tr, ForYou } from "@/components/site/blocks";
import { ContactForm, MapCard } from "@/components/site/contact-form";

export const metadata: Metadata = { title: "Contact", description: "Contact the Faculty of Computers & Information Technology." };

export default async function ContactPage({ searchParams }: { searchParams: Promise<SP> }) {
  const ctx = await pageCtx(await searchParams);
  const { lang, t, viewer } = ctx;
  const s = await getSiteSettings();
  const v = (k: string) => (s[k]?.value ? tr(s[k]!.value, lang) : null);
  return (
    <>
      <PageHeader lang={lang} title={t("Contact us", "تواصل معنا")} eyebrow={t("Faculty", "الكلية")} crumbs={[{ label: t("Contact", "تواصل معنا") }]}
        summary={t("Questions about study, admissions or cooperation — we are happy to help.", "للاستفسار عن الدراسة أو القبول أو التعاون — يسعدنا مساعدتك.")} />
      <Section>
        {viewer && canOpen(viewer.permissions, viewer.role, "college", "messages") && (
          <div className="mb-8"><ForYou lang={lang} role={tr(viewer.roleLabel, lang)} title={t("Contact form messages", "رسائل نموذج التواصل")}>
            <Link href="/portal/college/messages" className="text-brand hover:underline">{t("Open the inbox", "فتح صندوق الرسائل")}</Link>
          </ForYou></div>
        )}
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="rounded-2xl border border-line bg-white p-6 sm:p-8">
            <h2 className="font-display text-[1.5rem] font-semibold text-brand-ink">{t("Send us a message", "أرسل رسالة")}</h2>
            <div className="mt-5"><ContactForm lang={lang} /></div>
          </div>
          <div className="space-y-5">
            <ul className="space-y-4 rounded-2xl border border-line bg-white p-6 text-[14.5px]">
              {v("contact.address") && <li className="flex gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /><span><span className="block font-semibold text-ink">{t("Address", "العنوان")}</span>{v("contact.address")}</span></li>}
              {v("contact.hotline") && <li className="flex gap-3"><Phone className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /><span><span className="block font-semibold text-ink">{t("University hotline", "الخط الساخن للجامعة")}</span><a href={`tel:${v("contact.hotline")}`} dir="ltr" className="hover:underline">{v("contact.hotline")}</a></span></li>}
              <li className="flex gap-3"><Mail className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /><span><span className="block font-semibold text-ink">{t("E-mail", "البريد الإلكتروني")}</span>{v("contact.email") ?? t("The faculty e-mail address will be published after approval — please use the form.", "سيُنشر البريد الإلكتروني للكلية بعد اعتماده — يرجى استخدام النموذج.")}</span></li>
            </ul>
            <MapCard lang={lang} mapUrl={v("contact.map_url")} />
          </div>
        </div>
      </Section>
    </>
  );
}
