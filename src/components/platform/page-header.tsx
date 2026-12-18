"use client";

import React from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLang, type LText } from "@/lib/i18n";

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: LText;
  description?: LText;
  actions?: React.ReactNode;
  eyebrow?: LText;
}) {
  const { t } = useLang();
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-widest text-secondary">{t(eyebrow)}</p>
        )}
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">{t(title)}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{t(description)}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  delta,
  deltaUp,
  iconClass,
  onClick,
}: {
  icon: React.ElementType;
  label: LText;
  value: React.ReactNode;
  sub?: LText;
  delta?: string;
  deltaUp?: boolean;
  iconClass?: string;
  onClick?: () => void;
}) {
  const { t } = useLang();
  return (
    <div
      onClick={onClick}
      className={cn(
        "group rounded-xl border border-border bg-card p-5 shadow-sm transition-all",
        onClick && "cursor-pointer hover:-translate-y-0.5 hover:shadow-md hover:border-primary/30"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t(label)}</p>
          <p className="mt-2 text-[28px] leading-none font-extrabold tabular-nums text-foreground">{value}</p>
          {sub && <p className="mt-2 text-xs text-muted-foreground">{t(sub)}</p>}
        </div>
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", iconClass ?? "bg-primary/10 text-primary")}>
          <Icon className="size-5" />
        </span>
      </div>
      {delta && (
        <div className="mt-3 flex items-center gap-1 text-xs font-bold">
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5",
              deltaUp ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
            )}
          >
            {deltaUp ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
            {delta}
          </span>
        </div>
      )}
    </div>
  );
}
