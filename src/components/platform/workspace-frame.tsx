import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { NAV_MENUS } from "@/lib/nav";
import { canOpen, portalPath } from "@/lib/portal-access";
import { loc } from "@/lib/i18n-core";
import type { PermissionIndex, RoleKey } from "@/lib/permissions/matrix";
import { getTranslator } from "@/server/lang";
import { cn } from "@/lib/utils";

/**
 * Frame of a workspace tool page INSIDE the unified website (V3.2): the same
 * header, navigation and footer as every public page, plus a light page
 * heading with breadcrumbs and the sibling tools of the same group that the
 * active role may open. Replaces the separate dark "portal" shell of V3.1.
 */
export async function WorkspaceFrame({ portal, page, role, permissions, children }: {
  portal: string; page: string; role: RoleKey; permissions: PermissionIndex; children: React.ReactNode;
}) {
  const { lang } = await getTranslator();
  const ar = lang === "ar";
  const group = NAV_MENUS.find((m) => m.children?.some((c) => c.target.portal === portal && (c.target.page ?? "") === page))
    ?? NAV_MENUS.find((m) => m.children?.some((c) => c.target.portal === portal));
  const current = group?.children?.find((c) => c.target.portal === portal && (c.target.page ?? "") === page);
  const siblings = (group?.children ?? []).filter((c) => {
    if (c.target.portal === "dashboard") return c === current;
    return canOpen(permissions, role, c.target.portal, c.target.page ?? "");
  });

  return (
    <div className="bg-background" data-workspace-frame>
      <div className="border-b border-line bg-white">
        <div className="container-site py-5">
          <nav aria-label={ar ? "مسار التنقل" : "Breadcrumb"}>
            <ol className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-soft">
              <li><Link href="/" className="hover:text-brand-ink hover:underline">{ar ? "الرئيسية" : "Home"}</Link></li>
              <li aria-hidden><ChevronRight className="size-3.5 rtl:rotate-180" /></li>
              <li><Link href="/portal/dashboard" className="hover:text-brand-ink hover:underline">{ar ? "مساحة العمل" : "My workspace"}</Link></li>
              {group && (<><li aria-hidden><ChevronRight className="size-3.5 rtl:rotate-180" /></li><li>{loc(group.label, lang)}</li></>)}
              {current && (<><li aria-hidden><ChevronRight className="size-3.5 rtl:rotate-180" /></li><li className="font-semibold text-brand-ink" aria-current="page">{loc(current.label, lang)}</li></>)}
            </ol>
          </nav>
          {siblings.length > 1 && (
            <nav className="-mb-5 mt-4 flex gap-1 overflow-x-auto" aria-label={group ? loc(group.label, lang) : undefined}>
              {siblings.map((c) => {
                const on = c === current;
                return (
                  <Link key={c.id} href={portalPath(c.target.portal, c.target.page ?? "")} aria-current={on ? "page" : undefined}
                    className={cn("whitespace-nowrap border-b-[3px] px-3 pb-2.5 pt-1 text-[13.5px] font-semibold transition-colors",
                      on ? "border-iu-orange text-brand-ink" : "border-transparent text-ink-soft hover:border-brand-muted hover:text-brand-ink")}>
                    {loc(c.label, lang)}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </div>
      <div className="container-site py-7">
        {children}
      </div>
    </div>
  );
}
