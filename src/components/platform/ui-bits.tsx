"use client";

import React from "react";
import { Check, Circle, X, Info, FileText, FileSpreadsheet, Presentation, FileArchive, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLang, statusMeta, type LText, type StatusKey, fmtDate } from "@/lib/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/* ---------- Status badge ---------- */

const toneCls: Record<string, string> = {
  success: "bg-success/10 text-success border-success/30",
  warning: "bg-warning/10 text-warning border-warning/30",
  danger: "bg-danger/10 text-danger border-danger/30",
  info: "bg-primary/10 text-primary border-primary/30",
  neutral: "bg-muted text-muted-foreground border-border",
};

export function StatusBadge({ status, dot = true }: { status: StatusKey; dot?: boolean }) {
  const { t } = useLang();
  const meta = statusMeta[status] ?? statusMeta.pending;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        toneCls[meta.tone]
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {t(meta.label)}
    </span>
  );
}

/* ---------- Progress ring ---------- */

export function ProgressRing({
  value,
  size = 120,
  stroke = 10,
  color = "#17365D",
  track = "#E7EDF4",
  label,
  sublabel,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  label?: string;
  sublabel?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c - (Math.min(100, Math.max(0, value)) / 100) * c;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={off}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold" style={{ color }}>
          {label ?? `${Math.round(value)}%`}
        </span>
        {sublabel && <span className="text-[11px] text-muted-foreground mt-0.5">{sublabel}</span>}
      </div>
    </div>
  );
}

/* ---------- Mini progress bar ---------- */

export function MiniProgress({ value, className, color }: { value: number; className?: string; color?: string }) {
  return (
    <div className={cn("h-2 w-full rounded-full bg-muted overflow-hidden", className)}>
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color ?? "var(--primary)" }}
      />
    </div>
  );
}

/* ---------- Workflow steps ---------- */

export function WorkflowSteps({
  steps,
  current,
  rejected,
  compact = false,
}: {
  steps: LText[];
  current: number;
  rejected?: boolean;
  compact?: boolean;
}) {
  const { t } = useLang();
  return (
    <ol className={cn("flex items-start w-full", compact ? "gap-0" : "gap-1")}>
      {steps.map((s, i) => {
        const done = rejected ? i < current : i < current;
        const active = i === current && !rejected;
        const isReject = rejected && i === current;
        return (
          <li key={i} className="flex-1 min-w-0">
            <div className="flex items-center">
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold",
                  done && "bg-success border-success text-white",
                  active && "bg-primary border-primary text-white",
                  isReject && "bg-danger border-danger text-white",
                  !done && !active && !isReject && "bg-card border-border text-muted-foreground"
                )}
              >
                {done ? <Check className="size-3.5" /> : isReject ? <X className="size-3.5" /> : !rejected && i === current ? (
                  <Circle className="size-2 fill-current" />
                ) : (
                  i + 1
                )}
              </span>
              {i < steps.length - 1 && (
                <span className={cn("h-0.5 flex-1 rounded", i < current ? "bg-success" : "bg-border")} />
              )}
            </div>
            <p
              className={cn(
                "mt-1.5 text-[11px] leading-tight font-medium pe-1",
                active && "text-primary font-semibold",
                isReject && "text-danger font-semibold",
                done && "text-foreground",
                !done && !active && !isReject && "text-muted-foreground"
              )}
            >
              {t(s)}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- Document row ---------- */

const docIcons: Record<string, React.ElementType> = {
  PDF: FileText,
  DOCX: FileText,
  XLSX: FileSpreadsheet,
  PPTX: Presentation,
  ZIP: FileArchive,
};

export function DocRow({
  name,
  meta,
  kind,
  status,
  onDownload,
}: {
  name: LText;
  meta: LText;
  kind?: string;
  status?: StatusKey;
  onDownload?: () => void;
}) {
  const { t } = useLang();
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 hover:border-primary/40 transition-colors">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {(() => {
          const Icon = docIcons[kind ?? ""] ?? FileText;
          return <Icon className="size-4.5" />;
        })()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{t(name)}</p>
        <p className="text-xs text-muted-foreground truncate">{t(meta)}</p>
      </div>
      {status && <StatusBadge status={status} />}
      <button
        onClick={onDownload}
        aria-label="Download"
        className="rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-accent hover:text-primary transition-colors"
      >
        <Download className="size-4" />
      </button>
    </div>
  );
}

/* ---------- Info item / grid ---------- */

export function InfoItem({ label, value, className }: { label: LText; value: React.ReactNode; className?: string }) {
  const { t } = useLang();
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t(label)}</p>
      <p className="mt-0.5 text-sm font-medium break-words">{value}</p>
    </div>
  );
}

/* ---------- Demo note ---------- */

export function DemoNote({ text }: { text?: LText }) {
  const { t } = useLang();
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-[13px] text-foreground">
      <Info className="mt-0.5 size-4 shrink-0 text-warning" />
      <p>{text ? t(text) : t({ en: "Demonstration prototype — data shown is simulated and no external systems are connected.", ar: "نموذج تجريبي — البيانات المعروضة محاكاة ولا يوجد اتصال بأنظمة خارجية." })}</p>
    </div>
  );
}

/* ---------- Empty state ---------- */

export function EmptyState({ icon: Icon, title, sub }: { icon?: React.ElementType; title: LText; sub?: LText }) {
  const { t } = useLang();
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      {Icon && <Icon className="size-9 text-muted-foreground/50" />}
      <p className="text-sm font-semibold text-muted-foreground">{t(title)}</p>
      {sub && <p className="text-xs text-muted-foreground/80 max-w-sm">{t(sub)}</p>}
    </div>
  );
}

/* ---------- Avatar (initials) ---------- */

const AVATAR_COLORS = ["#17365D", "#246B8E", "#26966D", "#D99A35", "#C74B50", "#6B5B95"];

export function InitialAvatar({ name, size = 36, className }: { name: LText; size?: number; className?: string }) {
  const { t } = useLang();
  const display = t(name);
  const initials = display
    .replace(/^(Prof\.|Dr\.|Assoc\.|Eng\.|أ\.د\.|د\.|م\.)\s*/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  const hash = display.split("").reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const color = AVATAR_COLORS[hash % AVATAR_COLORS.length];
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white select-none", className)}
      style={{ width: size, height: size, background: color, fontSize: size * 0.36 }}
    >
      {initials}
    </span>
  );
}

/* ---------- Select filter ---------- */

export function SelectFilter({
  value,
  onChange,
  options,
  allLabel,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: LText | string }[];
  allLabel?: LText | string;
  className?: string;
}) {
  const { t } = useLang();
  const tt = (v: LText | string) => (typeof v === "string" ? v : t(v));
  const allValue = "__all__";
  const selected =
    value === allValue && allLabel
      ? { label: allLabel }
      : options.find((o) => o.value === value);
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("h-9 w-[170px] text-[13px]", className)}>
        <span className="truncate">
          {selected ? tt(selected.label) : t({ en: "Select…", ar: "اختر…" })}
        </span>
      </SelectTrigger>
      <SelectContent>
        {allLabel && (
          <SelectItem value={allValue}>{tt(allLabel)}</SelectItem>
        )}
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {tt(o.label)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/* ---------- Date label ---------- */

export function DateLabel({ iso }: { iso: string }) {
  const { lang } = useLang();
  return <>{fmtDate(iso, lang)}</>;
}

/* ---------- Section card ---------- */

export function SectionCard({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}: {
  title?: LText | string;
  description?: LText | string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  const { t } = useLang();
  return (
    <section className={cn("rounded-xl border border-border bg-card shadow-sm", className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            {title && <h3 className="text-[15px] font-bold">{t(title)}</h3>}
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{t(description)}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn("p-5", contentClassName)}>{children}</div>
    </section>
  );
}

/* ---------- Chip ---------- */

export function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground", className)}>
      {children}
    </span>
  );
}
