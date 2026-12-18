"use client";

import { useRouter } from "next/navigation";

/* Shared building blocks of the executive and role dashboards. */

import { ArrowUpRight, Database, FlaskConical } from "lucide-react";
import { useLang, L, fmtDate, type LText } from "@/lib/i18n";
import { DATA_MODE } from "@/lib/config";
import { cn } from "@/lib/utils";
import { useUI } from "@/lib/store";
import { canOpenPage, useSession } from "@/lib/rbac";

/**
 * Link factory for dashboard tiles and lists: returns a click handler only
 * when the active workspace may open the target page (same rule as the
 * server guard), so dashboards never offer links that would end in 403.
 */
/** Public website pages that replaced the former portal copies (V3.2). */
const PUBLIC_PAGES: Record<string, (params?: Record<string, string>) => string> = {
  "staff/directory": () => "/academic/faculty",
  "staff/profile": (p) => (p?.slug ? `/academic/faculty/${p.slug}` : "/academic/faculty"),
  "college/departments": () => "/academic/departments",
  "college/news": () => "/news",
};

export function useGo() {
  const navigate = useUI((s) => s.navigate);
  const router = useRouter();
  useSession((s) => s.workspace?.key);
  return (portal: string, page = "", params?: Record<string, string>) => {
    const pub = PUBLIC_PAGES[`${portal}/${page}`];
    if (pub) return () => router.push(pub(params));
    return canOpenPage(portal, page) ? () => navigate(portal, page, params) : undefined;
  };
}

export const isLiveMode = false;

export function Card({ title, subtitle, action, children, className, testId }: {
  title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; testId?: string;
}) {
  return (
    <section className={cn("rounded-lg border border-border bg-card", className)} data-testid={testId}>
      <header className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-brand-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function LinkButton({ onClick, children }: { onClick?: () => void; children: React.ReactNode }) {
  if (!onClick) return null;
  return (
    <button type="button" onClick={onClick} className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-semibold text-brand hover:underline">
      {children} <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden />
    </button>
  );
}

export function Tile({ icon: Icon, label, value, hint, onClick, tone }: {
  icon: React.ElementType; label: string; value: string; hint?: string; onClick?: () => void; tone?: "alert";
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp type={onClick ? "button" : undefined} onClick={onClick}
      className={cn("flex flex-col rounded-lg border bg-card p-4 text-start", tone === "alert" ? "border-cta/40" : "border-border",
        onClick && "transition-shadow hover:shadow-md focus-visible:shadow-md")}>
      <span className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
        <Icon className={cn("size-4", tone === "alert" ? "text-cta" : "text-brand")} aria-hidden /> {label}
      </span>
      <span className="mt-2 text-[28px] font-semibold leading-none text-brand-ink">{value}</span>
      {hint && <span className="mt-1.5 text-[12px] text-muted-foreground">{hint}</span>}
    </Comp>
  );
}

/** Dashboard heading + where the figures come from (live database or sample data). */
export function DashHeader({ eyebrow, title, subtitle, testId }: { eyebrow: LText; title: LText; subtitle?: string; testId?: string }) {
  const { t } = useLang();
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-brand">{t(eyebrow)}</p>
        <h1 className="mt-1 font-display text-[1.75rem] font-semibold text-brand-ink" data-testid={testId}>{t(title)}</h1>
        {subtitle && <p className="mt-1 text-[13.5px] text-muted-foreground">{subtitle}</p>}
      </div>
      <SourceBadge />
    </div>
  );
}

export function SourceBadge() {
  const { t } = useLang();
  return (
    <div className={cn("flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-[12.5px] font-semibold",
      isLiveMode ? "border-success/30 bg-success/5 text-success" : "border-warning/40 bg-warning/10 text-warning")}>
      {isLiveMode ? <Database className="size-4" aria-hidden /> : <FlaskConical className="size-4" aria-hidden />}
      {isLiveMode
        ? t(L("Live database — only records you may see", "قاعدة البيانات الفعلية — السجلات المسموح لك بها فقط"))
        : t(L("Demonstration data — sample figures only", "بيانات تجريبية — أرقام نموذجية فقط"))}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-md border border-dashed border-border px-3 py-4 text-center text-[13px] text-muted-foreground">{children}</p>;
}

export function Loading() {
  const { t } = useLang();
  return <p className="text-[13px] text-muted-foreground" aria-busy="true">{t(L("Loading…", "جارٍ التحميل…"))}</p>;
}

/** Honest placeholder for data owned by a system that is not integrated. */
export function NotIntegrated({ what, system }: { what: LText; system: LText }) {
  const { t } = useLang();
  return (
    <p className="rounded-md border border-border bg-brand-soft px-3 py-3 text-[13px] leading-relaxed text-ink-soft">
      {t(L(`${what.en} come from the ${system.en}, which is not integrated with this platform yet. Nothing is estimated here.`,
        `${what.ar} مصدرها ${system.ar}، وهو غير مرتبط بهذه المنصة بعد. لا تُعرض أرقام تقديرية هنا.`))}
    </p>
  );
}

const TASK_STATUS: Record<string, LText> = {
  todo: L("To do", "للتنفيذ"), in_progress: L("In progress", "جارٍ التنفيذ"), blocked: L("Blocked", "متوقفة"),
  done: L("Done", "منجزة"), cancelled: L("Cancelled", "ملغاة"),
};
const GENERIC_STATUS: Record<string, LText> = {
  ...TASK_STATUS,
  submitted: L("Submitted", "مقدَّم"), assigned: L("Assigned", "مُسند"), resolved: L("Resolved", "تم الحل"), closed: L("Closed", "مغلق"),
  rejected: L("Rejected", "مرفوض"), draft: L("Draft", "مسودة"), under_review: L("Under review", "قيد المراجعة"), approved: L("Approved", "معتمد"),
  published: L("Published", "منشور"), scheduled: L("Scheduled", "مجدول"), held: L("Held", "انعقد"), planned: L("Planned", "مخطط"),
  reported: L("Reported", "صدر التقرير"), pending_submission: L("Pending submission", "بانتظار التقديم"),
  revision_required: L("Revision required", "يتطلب تعديلاً"), pending: L("Pending", "قيد الانتظار"), open: L("Open", "مفتوح"),
  completed: L("Completed", "مكتمل"), active: L("Active", "نشط"), inactive: L("Inactive", "غير نشط"), archived: L("Archived", "مؤرشف"),
};

export function StatusText({ status }: { status: string | null | undefined }) {
  const { t } = useLang();
  if (!status) return null;
  const tone = ["done", "approved", "published", "resolved", "closed", "completed", "active"].includes(status) ? "text-success"
    : ["blocked", "revision_required", "rejected"].includes(status) ? "text-danger"
    : ["under_review", "submitted", "in_progress", "assigned"].includes(status) ? "text-brand" : "text-ink-soft";
  return <span className={cn("text-[12px] font-semibold", tone)}>{t(GENERIC_STATUS[status] ?? L(status, status))}</span>;
}

export type RowItem = { id: string; title: string; meta?: string; status?: string | null; alert?: boolean; onOpen?: () => void };

/** Compact list of records with status, an optional alert mark and a link. */
export function RowList({ items, empty, max = 6, testId }: { items: RowItem[]; empty: string; max?: number; testId?: string }) {
  const { t } = useLang();
  if (items.length === 0) return <Empty>{empty}</Empty>;
  return (
    <ul className="divide-y divide-border" data-testid={testId}>
      {items.slice(0, max).map((x) => {
        const inner = (
          <>
            <span className="min-w-0">
              <span className="block truncate text-[13.5px] font-medium text-ink">{x.title}</span>
              {x.meta && <span className={cn("block truncate text-[12px]", x.alert ? "font-semibold text-danger" : "text-muted-foreground")}>{x.meta}</span>}
            </span>
            <StatusText status={x.status} />
          </>
        );
        return (
          <li key={x.id}>
            {x.onOpen ? (
              <button type="button" onClick={x.onOpen} className="flex w-full items-center justify-between gap-3 py-2.5 text-start hover:bg-brand-soft/60">
                {inner}
              </button>
            ) : <div className="flex items-center justify-between gap-3 py-2.5">{inner}</div>}
          </li>
        );
      })}
      {items.length > max && (
        <li className="pt-2 text-[12px] text-muted-foreground">{t(L(`+ ${items.length - max} more`, `+ ${items.length - max} أخرى`))}</li>
      )}
    </ul>
  );
}

/* ---------- Small pure helpers ---------- */

export const today = () => new Date().toISOString().slice(0, 10);
export const inDays = (days: number) => new Date(new Date().getTime() + days * 864e5).toISOString().slice(0, 10);
export const isOpenTask = (s: string | undefined) => !["done", "cancelled"].includes(String(s));
export const isOverdue = (due: string | null | undefined, open = true) => !!due && open && due < today();
export const text = (v: unknown, lang: "en" | "ar"): string =>
  typeof v === "string" ? v : v && typeof v === "object" ? String((v as LText)[lang] || (v as LText).en || "") : "";
export const dueLabel = (due: string | null | undefined, lang: "en" | "ar") =>
  due ? (lang === "ar" ? `الاستحقاق ${fmtDate(due, lang)}` : `Due ${fmtDate(due, lang)}`) : "";
