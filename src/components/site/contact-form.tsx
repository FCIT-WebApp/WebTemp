"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Loader2, MapPin } from "lucide-react";
import { submitContactAction, type ContactState } from "@/server/actions/contact";
import type { Lang } from "@/lib/i18n-core";

const LABELS = {
  name: ["Full name", "الاسم الكامل"], email: ["E-mail", "البريد الإلكتروني"], phone: ["Phone (optional)", "الهاتف (اختياري)"], topic: ["Topic", "الموضوع العام"],
  subject: ["Subject", "عنوان الرسالة"], message: ["Message", "الرسالة"],
} as const;
const TOPICS: [string, string, string][] = [["general", "General enquiry", "استفسار عام"], ["admissions", "Admissions", "القبول"], ["academic", "Academic affairs", "الشؤون الأكاديمية"], ["partnerships", "Partnerships", "الشراكات"], ["media", "Media", "الإعلام"], ["other", "Other", "أخرى"]];

export function ContactForm({ lang }: { lang: Lang }) {
  const ar = lang === "ar";
  const [state, action, pending] = useActionState<ContactState, FormData>(submitContactAction, { ok: false });
  const bad = new Set(state.fields ?? []);
  const t = (k: keyof typeof LABELS) => LABELS[k][ar ? 1 : 0];
  if (state.ok) {
    return (
      <div role="status" className="rounded-2xl border border-success/30 bg-success/5 p-8 text-center" data-testid="contact-sent">
        <CheckCircle2 className="mx-auto size-10 text-success" aria-hidden />
        <p className="mt-3 text-[17px] font-semibold text-ink">{ar ? "تم إرسال رسالتك" : "Your message has been sent"}</p>
        <p className="mt-1 text-[14px] text-ink-soft">{ar ? "سيتواصل معك فريق الكلية عبر البريد الإلكتروني." : "The faculty team will reply by e-mail."}</p>
      </div>
    );
  }
  const field = "mt-1.5 w-full rounded-md border bg-white px-3 py-2.5 text-[14.5px] focus-visible:outline-2 focus-visible:outline-brand";
  const err = (k: string) => (bad.has(k) ? <span id={`${k}-err`} className="mt-1 block text-[12.5px] text-danger">{ar ? "يرجى التحقق من هذا الحقل." : "Please check this field."}</span> : null);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate data-testid="contact-form">
      {(["name", "email", "phone"] as const).map((k) => (
        <label key={k} className={k === "phone" ? "" : ""}><span className="text-[13.5px] font-semibold text-ink">{t(k)}{k !== "phone" && <span className="text-danger"> *</span>}</span>
          <input name={k} type={k === "email" ? "email" : k === "phone" ? "tel" : "text"} required={k !== "phone"} autoComplete={k === "name" ? "name" : k === "email" ? "email" : "tel"}
            aria-invalid={bad.has(k) || undefined} aria-describedby={bad.has(k) ? `${k}-err` : undefined} dir={k === "name" ? undefined : "ltr"} className={`${field} ${bad.has(k) ? "border-danger" : "border-line"}`} />{err(k)}</label>
      ))}
      <label><span className="text-[13.5px] font-semibold text-ink">{t("topic")}</span>
        <select name="topic" defaultValue="general" className={`${field} border-line`}>{TOPICS.map(([v, en, a]) => <option key={v} value={v}>{ar ? a : en}</option>)}</select></label>
      <label className="sm:col-span-2"><span className="text-[13.5px] font-semibold text-ink">{t("subject")}<span className="text-danger"> *</span></span>
        <input name="subject" required minLength={3} maxLength={200} aria-invalid={bad.has("subject") || undefined} className={`${field} ${bad.has("subject") ? "border-danger" : "border-line"}`} />{err("subject")}</label>
      <label className="sm:col-span-2"><span className="text-[13.5px] font-semibold text-ink">{t("message")}<span className="text-danger"> *</span></span>
        <textarea name="message" required minLength={10} maxLength={5000} rows={6} aria-invalid={bad.has("message") || undefined} className={`${field} ${bad.has("message") ? "border-danger" : "border-line"}`} />{err("message")}</label>
      <label className="hidden" aria-hidden>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      {state.code && !state.ok && state.code !== "invalid" && (
        <p role="alert" className="sm:col-span-2 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-[13.5px] text-danger">
          {state.code === "rate_limited" ? (ar ? "تم استلام عدة رسائل من هذا البريد. حاول لاحقاً." : "Several messages were received from this address. Please try again later.") : (ar ? "تعذر إرسال الرسالة. حاول مرة أخرى." : "The message could not be sent. Please try again.")}
        </p>
      )}
      <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="inline-flex h-11 items-center gap-2 rounded-md bg-brand px-6 text-[14.5px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60">
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}{ar ? "إرسال الرسالة" : "Send message"}
        </button>
        <span className="text-[12.5px] text-ink-soft">{ar ? "تُستخدم بياناتك للرد على رسالتك فقط." : "Your details are used only to reply to your message."}</span>
      </div>
    </form>
  );
}

/** Privacy-friendly map: nothing is loaded from a map provider until the visitor asks for it. */
export function MapCard({ lang, mapUrl }: { lang: Lang; mapUrl: string | null }) {
  const ar = lang === "ar";
  const [show, setShow] = useState(false);
  const embed = "https://www.openstreetmap.org/export/embed.html?bbox=31.70%2C30.26%2C31.80%2C30.33&layer=mapnik";
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      {show ? (
        <iframe src={embed} title={ar ? "خريطة مدينة العاشر من رمضان" : "Map of 10th of Ramadan City"} className="h-72 w-full" loading="lazy" referrerPolicy="no-referrer" />
      ) : (
        <div className="relative flex h-72 flex-col items-center justify-center gap-3 bg-[linear-gradient(135deg,#efe9f8,#fbf8ff)] p-6 text-center">
          <svg aria-hidden className="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 400 300"><path d="M0 220 L400 120 M60 0 L180 300 M260 0 L320 300 M0 80 L400 60" stroke="#654b99" strokeWidth="6" fill="none" opacity=".25" /></svg>
          <MapPin className="relative size-9 text-cta" aria-hidden />
          <p className="relative text-[14px] font-semibold text-brand-ink">{ar ? "جامعة الإبتكار — مدينة العاشر من رمضان" : "Innovation University — 10th of Ramadan City"}</p>
          <button type="button" onClick={() => setShow(true)} className="relative rounded-md bg-brand px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-brand-hover">{ar ? "عرض الخريطة التفاعلية" : "Show interactive map"}</button>
          <p className="relative text-[11.5px] text-ink-soft">{ar ? "تُحمَّل الخريطة من OpenStreetMap عند الطلب فقط." : "The map loads from OpenStreetMap only when you ask for it."}</p>
        </div>
      )}
      {mapUrl && <a href={mapUrl} target="_blank" rel="noreferrer" className="block border-t border-line px-5 py-3 text-[13.5px] font-semibold text-brand hover:bg-brand-soft">{ar ? "فتح الموقع في خرائط جوجل" : "Open the location in Google Maps"}</a>}
    </div>
  );
}
