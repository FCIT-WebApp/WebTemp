"use client";

import { create } from "zustand";
import type { Lang } from "./i18n-core";
import { LANG_COOKIE } from "./config";
import { hashToPath, portalPath } from "./portal-access";

export type { Lang };

/** The server renders <html lang> from the language cookie; start from it. */
function initialLang(): Lang {
  if (typeof document === "undefined") return "en";
  return document.documentElement.lang === "ar" ? "ar" : "en";
}

/** Persist the language choice (cookie → server rendering; 1 year). */
export function persistLang(l: Lang) {
  if (typeof document === "undefined") return;
  document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.lang = l;
  document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
}

export type Route = {
  portal: string;
  page: string;
  params: Record<string, string>;
};

/** Legacy V2/V3 hash links (#/portal/page?x=y) → route. */
export function parseHash(h: string): Route {
  const s = h.replace(/^#\/?/, "");
  const [path, query] = s.split("?");
  const parts = path.split("/").filter(Boolean);
  const params: Record<string, string> = {};
  if (query) new URLSearchParams(query).forEach((v, k) => { params[k] = v; });
  return { portal: parts[0] || "dashboard", page: parts[1] || "", params };
}

/**
 * Navigation goes through the Next.js router, so EVERY page change is
 * authorised again by the server route guard (src/app/portal/[[...slug]]).
 * The portal registers the router here once it mounts.
 */
let routerPush: ((path: string) => void) | null = null;
export function registerRouter(push: ((path: string) => void) | null) {
  routerPush = push;
}

export function goToPath(path: string) {
  if (routerPush) routerPush(path);
  else if (typeof window !== "undefined") window.location.assign(path);
}

/** Open a link stored in data (notifications): /portal/... paths or legacy hashes. */
export function openStoredLink(link: string | null | undefined) {
  if (!link) return;
  if (link.startsWith("/portal") && !link.includes("#")) return goToPath(link);
  const hash = link.includes("#") ? link.slice(link.indexOf("#")) : "";
  const path = hash ? hashToPath(hash) : null;
  if (path) goToPath(path);
}

type UIState = {
  lang: Lang;
  setLang: (l: Lang) => void;
  route: Route;
  navigate: (portal: string, page?: string, params?: Record<string, string>) => void;
  setRoute: (r: Route) => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (v: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  guideOpen: boolean;
  setGuideOpen: (v: boolean) => void;
  expandedNav: string[];
  toggleNavExpand: (id: string) => void;
  notifRead: boolean;
  markNotifRead: () => void;
};

export const useUI = create<UIState>((set, get) => ({
  lang: initialLang(),
  setLang: (l) => {
    persistLang(l);
    set({ lang: l });
  },
  route: { portal: "dashboard", page: "", params: {} },
  navigate: (portal, page = "", params = {}) => {
    set({ mobileNavOpen: false });
    goToPath(portalPath(portal, page, params));
  },
  setRoute: (r) => set({ route: r }),
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  mobileNavOpen: false,
  setMobileNavOpen: (v) => set({ mobileNavOpen: v }),
  searchOpen: false,
  setSearchOpen: (v) => set({ searchOpen: v }),
  guideOpen: false,
  setGuideOpen: (v) => set({ guideOpen: v }),
  expandedNav: ["quality", "college"],
  toggleNavExpand: (id) =>
    set((s) => ({
      expandedNav: s.expandedNav.includes(id)
        ? s.expandedNav.filter((x) => x !== id)
        : [...s.expandedNav, id],
    })),
  notifRead: false,
  markNotifRead: () => set({ notifRead: true }),
}));
