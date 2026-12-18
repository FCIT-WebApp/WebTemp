"use client";

import React, { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Search, ChevronRight, ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLang, type LText } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export type Column<T> = {
  key: string;
  header: LText | string;
  render: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
  headerClassName?: string;
};

export function DataTable<T>({
  columns,
  rows,
  searchValue,
  searchPlaceholder,
  pageSize = 8,
  onRowClick,
  toolbarExtra,
  emptyTitle,
}: {
  columns: Column<T>[];
  rows: T[];
  searchValue?: (row: T) => string;
  searchPlaceholder?: LText | string;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  toolbarExtra?: React.ReactNode;
  emptyTitle?: LText | string;
}) {
  const { t } = useLang();
  const [q, setQ] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    let out = rows;
    if (q && searchValue) {
      const needle = q.toLowerCase();
      out = out.filter((r) => searchValue(r).toLowerCase().includes(needle));
    }
    return out;
  }, [rows, q, searchValue]);

  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return filtered;
    const dir = sortDir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const va = col.sortValue!(a);
      const vb = col.sortValue!(b);
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
      return String(va).localeCompare(String(vb)) * dir;
    });
  }, [filtered, sortKey, sortDir, columns]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const pageSafe = Math.min(page, pageCount - 1);
  const pageRows = sorted.slice(pageSafe * pageSize, pageSafe * pageSize + pageSize);

  const toggleSort = (key: string) => {
    const col = columns.find((c) => c.key === key);
    if (!col?.sortValue) return;
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card shadow-sm">
      {(searchValue || toolbarExtra) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          {searchValue ? (
            <div className="relative w-full max-w-xs">
              <Search className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(0);
                }}
                placeholder={t(searchPlaceholder ?? { en: "Search…", ar: "بحث…" })}
                className="h-9 ps-9 text-sm"
              />
            </div>
          ) : (
            <span />
          )}
          {toolbarExtra}
        </div>
      )}
      <div className="overflow-x-auto scrollbar-slim">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-start">
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={cn(
                    "px-4 py-3 text-start text-[11px] font-bold uppercase tracking-wide text-muted-foreground",
                    c.sortValue && "cursor-pointer select-none hover:text-foreground",
                    c.headerClassName
                  )}
                  onClick={() => toggleSort(c.key)}
                >
                  <span className="inline-flex items-center gap-1">
                    {t(c.header)}
                    {c.sortValue &&
                      (sortKey === c.key ? (
                        sortDir === "asc" ? (
                          <ArrowUp className="size-3" />
                        ) : (
                          <ArrowDown className="size-3" />
                        )
                      ) : (
                        <ArrowUpDown className="size-3 opacity-40" />
                      ))}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-muted-foreground">
                  {t(emptyTitle ?? { en: "No matching results", ar: "لا توجد نتائج مطابقة" })}
                </td>
              </tr>
            )}
            {pageRows.map((row, i) => (
              <tr
                key={i}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  "border-b border-border/70 last:border-0 transition-colors",
                  onRowClick && "cursor-pointer hover:bg-accent/60"
                )}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-4 py-3 align-middle", c.className)}>
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pageCount > 1 && (
        <div className="flex items-center justify-between border-t border-border px-4 py-2.5">
          <p className="text-xs text-muted-foreground">
            {pageSafe * pageSize + 1}–{Math.min(sorted.length, (pageSafe + 1) * pageSize)}{" "}
            / {sorted.length} {t({ en: "results", ar: "نتيجة" })}
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              disabled={pageSafe === 0}
              onClick={() => setPage(pageSafe - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft className="size-4 rtl:rotate-180" />
            </Button>
            <span className="px-2 text-xs font-semibold tabular-nums">
              {pageSafe + 1} / {pageCount}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              disabled={pageSafe >= pageCount - 1}
              onClick={() => setPage(pageSafe + 1)}
              aria-label="Next page"
            >
              <ChevronRight className="size-4 rtl:rotate-180" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
