"use client";

import React, { useMemo } from "react";
import {
  Facebook, Instagram, Linkedin, Youtube, Twitter, Music2, MessageCircle, Globe, Share2,
} from "lucide-react";
import { useLang, L, type LText } from "@/lib/i18n";
import { useCollection } from "@/lib/collections";
import { cn } from "@/lib/utils";

/* ============================================================
 * Social media hyperlinks — rendered from the managed
 * "social_links" collection. Used by the College portal pages
 * (Home, About & Identity, Contact) and the global footer.
 * ============================================================ */

export const SOCIAL_ICON: Record<string, React.ElementType> = {
  facebook: Facebook,
  instagram: Instagram,
  linkedin: Linkedin,
  youtube: Youtube,
  x: Twitter,
  tiktok: Music2,
  whatsapp: MessageCircle,
  website: Globe,
  other: Share2,
};

export const SOCIAL_NAME: Record<string, LText> = {
  facebook: L("Facebook", "فيسبوك"),
  instagram: L("Instagram", "إنستجرام"),
  linkedin: L("LinkedIn", "لينكدإن"),
  youtube: L("YouTube", "يوتيوب"),
  x: L("X (Twitter)", "إكس (تويتر)"),
  tiktok: L("TikTok", "تيك توك"),
  whatsapp: L("WhatsApp", "واتساب"),
  website: L("Website", "الموقع الإلكتروني"),
  other: L("Follow us", "تابعنا"),
};

export const SOCIAL_PLATFORMS = Object.keys(SOCIAL_NAME);

/** Active social links from the managed collection, in display order. */
export function useSocialLinks() {
  const { items } = useCollection("social_links");
  return useMemo(
    () =>
      [...items]
        .filter((x: any) => x.status === "active" && !x.archived)
        .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0)),
    [items]
  );
}

/**
 * Hyperlinked social media buttons.
 * tone="light" (default) on white cards · tone="dark" for the navy footer.
 * variant="icons" renders compact icon-only circles.
 */
export function SocialLinksRow({
  tone = "light",
  variant = "labels",
  className,
}: {
  tone?: "light" | "dark";
  variant?: "labels" | "icons";
  className?: string;
}) {
  const { t } = useLang();
  const links = useSocialLinks();
  if (links.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-2.5", className)}>
      {links.map((x: any) => {
        const Icon = SOCIAL_ICON[x.platform] ?? Share2;
        const name = t(x.label) || t(SOCIAL_NAME[x.platform] ?? L("Follow us", "تابعنا"));
        if (variant === "icons") {
          return (
            <a
              key={x.id}
              href={x.url}
              target="_blank"
              rel="noreferrer"
              title={name}
              aria-label={name}
              className={cn(
                "inline-flex size-9 items-center justify-center rounded-full border transition-all hover:-translate-y-0.5",
                tone === "dark"
                  ? "border-white/15 bg-white/10 text-white hover:border-gold/60 hover:text-gold"
                  : "border-border bg-background text-foreground/80 hover:border-primary/40 hover:text-primary"
              )}
            >
              <Icon className="size-4" />
            </a>
          );
        }
        return (
          <a
            key={x.id}
            href={x.url}
            target="_blank"
            rel="noreferrer"
            title={name}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-[12px] font-bold transition-all hover:-translate-y-0.5",
              tone === "dark"
                ? "border-white/15 bg-white/10 text-white hover:border-gold/60 hover:text-gold"
                : "border-border bg-background text-foreground/85 hover:border-primary/40 hover:text-primary"
            )}
          >
            <Icon className="size-4 shrink-0" />
            {name}
          </a>
        );
      })}
    </div>
  );
}
