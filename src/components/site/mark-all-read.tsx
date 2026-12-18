"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { markAllNotificationsRead } from "@/server/actions/notifications";
import type { Lang } from "@/lib/i18n-core";

export function MarkAllRead({ lang }: { lang: Lang }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(async () => { await markAllNotificationsRead(); router.refresh(); })}
      className="rounded-md border border-line px-3 py-1.5 text-[13px] font-semibold text-brand-ink hover:bg-brand-soft disabled:opacity-60">
      {lang === "ar" ? "تعليم الكل كمقروء" : "Mark all as read"}
    </button>
  );
}
