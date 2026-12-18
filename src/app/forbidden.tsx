import Link from "next/link";
import { Lock } from "lucide-react";
import { getPortalIdentity } from "@/server/auth";
import { getTranslator } from "@/server/lang";
import { StatusShell } from "@/components/auth/status-shell";
import { workspaceLabel } from "@/lib/workspace-label";

/**
 * HTTP 403 — rendered by forbidden() in the portal route guard when the
 * active workspace may not open the requested page (direct URL or link).
 */
export default async function Forbidden() {
  const { lang } = await getTranslator();
  const ar = lang === "ar";
  const { user } = await getPortalIdentity();
  const ws = user ? workspaceLabel(user.workspace, lang) : null;
  return (
    <StatusShell lang={lang}>
      <div className="mt-4 flex size-11 items-center justify-center rounded-full bg-brand-muted text-brand" aria-hidden>
        <Lock className="size-5" />
      </div>
      <h1 className="mt-4 font-display text-[1.6rem] font-semibold leading-tight text-brand-ink" data-testid="forbidden">
        {ar ? "ليست لديك صلاحية لفتح هذه الصفحة" : "You don't have access to this page"}
      </h1>
      <p className="mt-3 text-[14.5px] leading-relaxed text-ink-soft">
        {ws
          ? ar
            ? `دورك النشط (${ws.role}${ws.department ? ` · ${ws.department}` : ""}) لا يملك الصلاحيات المطلوبة. تم رفض الطلب على الخادم.`
            : `Your active role (${ws.role}${ws.department ? ` · ${ws.department}` : ""}) does not hold the required permissions. The request was refused by the server.`
          : ar ? "تم رفض الطلب على الخادم." : "The request was refused by the server."}
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link href="/" className="rounded-md bg-brand px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-brand-hover">
          {ar ? "الصفحة الرئيسية" : "Homepage"}
        </Link>
        {user && user.workspaces.length > 1 && (
          <Link href="/account#roles" className="rounded-md border border-line px-5 py-2.5 text-[14px] font-semibold text-brand-ink hover:bg-brand-soft">
            {ar ? "تبديل الدور" : "Switch role"}
          </Link>
        )}
      </div>
    </StatusShell>
  );
}
