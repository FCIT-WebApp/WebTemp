"use client";

import Image from "next/image";
import { useLang } from "@/lib/i18n";

/**
 * Official Innovation University logo (retrieved from iu.edu.eg).
 * Two variants: purple mark for light surfaces, white mark for dark surfaces.
 */
export function IULogo({
  variant = "purple",
  height = 44,
  className,
}: {
  variant?: "purple" | "white";
  height?: number;
  className?: string;
}) {
  const src = variant === "white" ? "/brand/iu-logo-white.png" : "/brand/iu-logo.png";
  const w = Math.round(height * (1040 / 329));
  return (
    <Image
      src={src}
      alt="Innovation University"
      width={w}
      height={height}
      priority
      className={`h-auto w-auto object-contain ${className ?? ""}`}
      style={{ height }}
    />
  );
}

/** Compact square monogram for collapsed sidebars and avatars. */
export function IUMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-xl bg-primary shadow-inner ${className ?? ""}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Image
        src="/brand/iu-logo-white.png"
        alt=""
        width={Math.round(size * 0.78)}
        height={Math.round(size * 0.78)}
        className="object-contain p-1"
      />
    </span>
  );
}

export function BrandBlock({ collapsed }: { collapsed?: boolean }) {
  const { t } = useLang();
  return (
    <div className="flex items-center gap-3">
      <IULogo variant="white" height={collapsed ? 26 : 34} />
      {!collapsed && (
        <div className="hidden min-w-0 border-s border-white/15 ps-3 leading-tight md:block">
          <p className="truncate text-[12.5px] font-extrabold text-white">
            {t({ en: "Faculty of Computers & IT", ar: "كلية الحاسبات وتكنولوجيا المعلومات" })}
          </p>
          <p className="truncate text-[10.5px] font-medium text-white/60">
            {t({ en: "Digital Platform", ar: "المنصة الرقمية" })}
          </p>
        </div>
      )}
    </div>
  );
}
