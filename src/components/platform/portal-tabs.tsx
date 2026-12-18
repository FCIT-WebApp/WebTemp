"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUI } from "@/lib/store";
import { useLang, type LText } from "@/lib/i18n";
import { useSession } from "@/lib/rbac";
import { canOpen } from "@/lib/portal-access";

export function PortalTabs({
  portal,
  tabs,
}: {
  portal: string;
  tabs: { value: string; label: LText }[];
}) {
  const { t } = useLang();
  const route = useUI((s) => s.route);
  const navigate = useUI((s) => s.navigate);
  const index = useSession((s) => s.navPermissions);
  const role = useSession((s) => s.workspace?.role ?? s.liveUser?.role ?? null);
  // Only the pages this workspace may open (the server route guard decides
  // the same way; hiding is a convenience, not the security boundary).
  const visible = index && role ? tabs.filter((x) => canOpen(index, role, portal, x.value)) : tabs;
  if (!visible.length) return null;
  tabs = visible;
  const value = tabs.some((x) => x.value === route.page) ? route.page : tabs[0].value;
  return (
    <Tabs value={value} onValueChange={(v) => navigate(portal, v)}>
      <TabsList className="h-auto flex-wrap justify-start gap-1 bg-muted/60 p-1">
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            className="rounded-lg px-3.5 py-1.5 text-[13px] font-semibold data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-sm"
          >
            {t(tab.label)}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

export function useActivePage(fallback: string) {
  const route = useUI((s) => s.route);
  return route.page || fallback;
}
