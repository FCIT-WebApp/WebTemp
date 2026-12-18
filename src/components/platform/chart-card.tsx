"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { useLang, type LText } from "@/lib/i18n";

export const CHART_COLORS = ["#17365D", "#246B8E", "#D5AD61", "#26966D", "#D99A35", "#C74B50", "#7A94B8", "#8C6E4B"];

export const tooltipStyle: React.CSSProperties = {
  borderRadius: 10,
  border: "1px solid #E2E8F0",
  boxShadow: "0 4px 16px rgba(23,54,93,0.10)",
  fontSize: 12,
  fontFamily: "inherit",
  padding: "8px 12px",
};

export const axisProps = {
  tick: { fontSize: 11, fill: "#5B6B80" },
  axisLine: { stroke: "#E2E8F0" },
  tickLine: false as const,
};

export function ChartCard({
  title,
  description,
  action,
  children,
  className,
  height = 260,
}: {
  title: LText;
  description?: LText;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  height?: number;
}) {
  const { t } = useLang();
  return (
    <section className={cn("rounded-xl border border-border bg-card shadow-sm", className)}>
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-border px-5 py-4">
        <div>
          <h3 className="text-[15px] font-bold">{t(title)}</h3>
          {description && <p className="mt-0.5 text-xs text-muted-foreground">{t(description)}</p>}
        </div>
        {action}
      </header>
      <div className="p-4" dir="ltr" style={{ height: height + 32 }}>
        {children}
      </div>
    </section>
  );
}
