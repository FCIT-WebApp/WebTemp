import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getPortalIdentity } from "@/server/auth";
import { getTranslator } from "@/server/lang";
import { listMyNotifications } from "@/server/actions/notifications";
import { AccountFrame } from "@/components/site/account-ui";
import { MarkAllRead } from "@/components/site/mark-all-read";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const { state, user } = await getPortalIdentity();
  if (state.status === "signed_out") redirect("/login?next=/account/notifications");
  if (state.status !== "ok" || !user) redirect("/access-denied");
  const { lang } = await getTranslator();
  const ar = lang === "ar";
  const items = await listMyNotifications();
  return (
    <AccountFrame lang={lang} active="notifications" title={ar ? "الإشعارات" : "Notifications"}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-[13.5px] text-ink-soft">{ar ? "إشعارات الدور النشط: الاعتمادات والمهام والأدلة المسندة إليك." : "Notifications for your active role: approvals, tasks and evidence assigned to you."}</p>
        {items.some((n) => !n.read_at) && <MarkAllRead lang={lang} />}
      </div>
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line bg-white p-10 text-center text-[14px] text-ink-soft">{ar ? "لا توجد إشعارات." : "No notifications."}</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white" data-testid="notification-list">
          {items.map((n) => (
            <li key={n.id} className="flex items-start justify-between gap-4 p-4">
              <div className="min-w-0">
                <p className={`text-[14.5px] ${n.read_at ? "text-ink" : "font-semibold text-brand-ink"}`}>{ar ? n.title_ar : n.title_en}</p>
                {(n.body_en || n.body_ar) && <p className="mt-0.5 text-[13px] text-ink-soft">{ar ? n.body_ar ?? n.body_en : n.body_en}</p>}
                <p className="mt-1 text-[12px] text-ink-soft">{new Date(n.created_at).toLocaleString(ar ? "ar-EG-u-nu-latn" : "en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
              </div>
              {n.link && <Link href={n.link} className="shrink-0 rounded-md border border-line px-3 py-1.5 text-[13px] font-semibold text-brand-ink hover:bg-brand-soft">{ar ? "فتح" : "Open"}</Link>}
            </li>
          ))}
        </ul>
      )}
    </AccountFrame>
  );
}
