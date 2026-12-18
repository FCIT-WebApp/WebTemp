"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Bell, Check, ChevronDown, LayoutGrid, LogOut, Repeat, Settings, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { loc, type Lang } from "@/lib/i18n-core";
import { workspaceLabel } from "@/lib/workspace-label";
import type { ClientViewer } from "@/lib/viewer-types";
import { selectWorkspaceAction, signOutAction } from "@/server/actions/auth";
import { listMyNotifications, markAllNotificationsRead, type NotificationItem } from "@/server/actions/notifications";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function fmt(iso: string, lang: Lang) {
  try { return new Date(iso).toLocaleDateString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "short" }); } catch { return ""; }
}

/** Notifications bell (server actions in both live and demo modes). */
export function NotificationsBell({ lang, tone = "dark" }: { lang: Lang; tone?: "dark" | "light" }) {
  const ar = lang === "ar";
  const router = useRouter();
  const pathname = usePathname();
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => listMyNotifications().then((x) => alive && setItems(x)).catch(() => alive && setItems([]));
    load();
    const id = window.setInterval(load, 60_000);
    return () => { alive = false; window.clearInterval(id); };
  }, [pathname]);
  const unread = (items ?? []).filter((n) => !n.read_at).length;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" data-testid="notifications"
          className={cn("relative inline-flex size-8 items-center justify-center rounded-md", tone === "dark" ? "text-white/85 hover:bg-white/10 hover:text-white" : "text-brand-ink hover:bg-brand-soft")}
          aria-label={ar ? `الإشعارات (${unread} غير مقروءة)` : `Notifications (${unread} unread)`}>
          <Bell className="size-[17px]" aria-hidden />
          {unread > 0 && <span className="absolute -end-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-cta px-1 text-[10px] font-bold leading-4 text-white" aria-hidden>{unread}</span>}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[340px]">
        <div className="flex items-center justify-between px-2 py-1.5">
          <DropdownMenuLabel className="p-0">{ar ? "الإشعارات" : "Notifications"}</DropdownMenuLabel>
          {unread > 0 && (
            <button type="button" className="text-[12px] font-semibold text-brand hover:underline"
              onClick={() => void markAllNotificationsRead().then(() => setItems((x) => (x ?? []).map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() }))))}>
              {ar ? "تعليم الكل كمقروء" : "Mark all as read"}
            </button>
          )}
        </div>
        <DropdownMenuSeparator />
        {items === null ? (
          <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">{ar ? "جارٍ التحميل…" : "Loading…"}</p>
        ) : items.length === 0 ? (
          <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">{ar ? "لا توجد إشعارات جديدة." : "You are all caught up."}</p>
        ) : (
          items.slice(0, 8).map((n) => (
            <DropdownMenuItem key={n.id} onSelect={() => n.link && router.push(n.link.replace(/^\/portal#\//, "/portal/"))} className="flex flex-col items-start gap-0.5 py-2">
              <span className={cn("text-[13px] leading-snug", !n.read_at && "font-semibold")}>{ar ? n.title_ar : n.title_en}</span>
              {(n.body_en || n.body_ar) && <span className="line-clamp-1 text-[12px] text-muted-foreground">{ar ? n.body_ar ?? n.body_en : n.body_en}</span>}
              <span className="text-[11px] text-muted-foreground">{fmt(n.created_at, lang)}</span>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/account/notifications" className="justify-center text-[13px] font-semibold text-brand">{ar ? "كل الإشعارات" : "All notifications"}</Link></DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Account menu of the unified header: profile, role switch, notifications, settings, logout. */
export function AccountMenu({ viewer, lang }: { viewer: ClientViewer; lang: Lang }) {
  const ar = lang === "ar";
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const name = loc(viewer.name, lang);
  const initials = name.replace(/^(Prof\.|Dr\.|Eng\.|Mr\.|Ms\.|أ\.د\.|د\.|م\.)\s*/, "").slice(0, 1);
  const current = workspaceLabel(viewer.workspace, lang);
  const search = useSearchParams().toString();
  const here = pathname + (search ? `?${search}` : "");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" data-testid="user-menu" className="flex items-center gap-2 rounded-md py-0.5 pe-1.5 ps-0.5 text-white hover:bg-white/10" aria-label={ar ? `قائمة الحساب: ${name}` : `Account menu: ${name}`}>
          <span className="flex size-7 items-center justify-center rounded-full bg-cta text-[12px] font-bold text-white" aria-hidden>{initials}</span>
          <span className="hidden max-w-[220px] text-start leading-tight sm:block">
            <span className="block truncate text-[12.5px] font-semibold">{name}</span>
            <span className="block truncate text-[11px] text-white/70" data-testid="active-workspace">{current.role}{current.department ? ` · ${current.department}` : ""}</span>
          </span>
          <ChevronDown className="size-3.5 text-white/70" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-[13.5px] font-semibold text-brand-ink">{name}</span>
          <span className="block truncate text-[12px] text-muted-foreground" dir="ltr">{viewer.email}</span>
          {viewer.source === "demo" && <span className="mt-1 inline-block rounded bg-warning/15 px-1.5 py-0.5 text-[11px] font-semibold text-warning">{ar ? "حساب تجريبي" : "Demo persona"}</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/account"><UserRound className="size-4" aria-hidden />{ar ? "الملف الشخصي" : "Profile"}</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/account/notifications"><Bell className="size-4" aria-hidden />{ar ? "الإشعارات" : "Notifications"}</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/account/settings"><Settings className="size-4" aria-hidden />{ar ? "إعدادات الحساب" : "Account settings"}</Link></DropdownMenuItem>
        {viewer.workspaces.length > 1 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">{ar ? "أدواري" : "My roles"}</DropdownMenuLabel>
            {viewer.workspaces.map((w) => {
              const l = workspaceLabel(w, lang);
              const on = w.key === viewer.workspace.key;
              return (
                <form key={w.key} action={(fd) => start(() => selectWorkspaceAction(fd))}>
                  <input type="hidden" name="workspace" value={w.key} />
                  <input type="hidden" name="next" value={here} />
                  <button type="submit" disabled={on || pending} data-workspace={w.key} aria-current={on ? "true" : undefined}
                    className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-start text-[13px] hover:bg-brand-soft disabled:cursor-default disabled:hover:bg-transparent">
                    {on ? <Check className="size-4 text-brand" aria-hidden /> : <Repeat className="size-4 text-ink-soft" aria-hidden />}
                    <span className={cn("truncate", on && "font-semibold text-brand-ink")}>{l.role}{l.department ? ` · ${l.department}` : ""}</span>
                  </button>
                </form>
              );
            })}
            <p className="px-2 pb-1 text-[11px] leading-snug text-ink-soft">{ar ? "يغيّر الدورُ النشط الأدواتِ المعروضة فقط، ولا يضيف صلاحيات." : "The active role changes the tools shown; it never adds permissions."}</p>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/portal/dashboard"><LayoutGrid className="size-4" aria-hidden />{ar ? "نظرتي العامة" : "My overview"}</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <form action={signOutAction}>
          <input type="hidden" name="next" value={here} />
          <button type="submit" data-testid="sign-out" className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-[13.5px] text-danger hover:bg-danger/5">
            <LogOut className="size-4" aria-hidden /> {viewer.source === "live" ? (ar ? "تسجيل الخروج" : "Sign out") : (ar ? "إنهاء الجلسة التجريبية" : "End demo session")}
          </button>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
