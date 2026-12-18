"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import type { Lang } from "@/lib/i18n-core";

/** Share via the system share sheet, or copy the link. */
export function ShareButtons({ title, lang }: { title: string; lang: Lang }) {
  const [copied, setCopied] = useState(false);
  const ar = lang === "ar";
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={ar ? "مشاركة" : "Share"}>
      <button type="button" className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-[13px] font-semibold text-brand-ink hover:bg-brand-soft"
        onClick={async () => {
          const url = window.location.href.split("?")[0];
          if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { /* cancelled */ } }
          await navigator.clipboard?.writeText(url); setCopied(true); window.setTimeout(() => setCopied(false), 2000);
        }}>
        <Share2 className="size-3.5" aria-hidden />{ar ? "مشاركة" : "Share"}
      </button>
      <button type="button" className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-[13px] font-semibold text-brand-ink hover:bg-brand-soft"
        onClick={async () => { await navigator.clipboard?.writeText(window.location.href.split("?")[0]); setCopied(true); window.setTimeout(() => setCopied(false), 2000); }}>
        {copied ? <Check className="size-3.5" aria-hidden /> : <Link2 className="size-3.5" aria-hidden />}{copied ? (ar ? "تم النسخ" : "Copied") : (ar ? "نسخ الرابط" : "Copy link")}
      </button>
      <span className="sr-only" aria-live="polite">{copied ? (ar ? "تم نسخ الرابط" : "Link copied") : ""}</span>
    </div>
  );
}
