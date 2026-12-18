import Image from "next/image";

/** Branded loading screen (official IU logo + brand-purple progress). Hook-free. */
export function BrandLoader({ label = "Loading…", labelAr = "جارٍ التحميل…", fullscreen = true }: { label?: string; labelAr?: string; fullscreen?: boolean }) {
  return (
    <div role="status" aria-live="polite" className={fullscreen ? "flex min-h-screen flex-col items-center justify-center gap-6 bg-background" : "flex flex-col items-center justify-center gap-5 py-24"}>
      <Image src="/brand/iu-logo.png" alt="Innovation University" width={180} height={57} priority className="h-[52px] w-auto" />
      <span className="relative block h-1 w-40 overflow-hidden rounded-full bg-brand-muted" aria-hidden>
        <span className="absolute inset-y-0 w-1/3 animate-[brand-progress_1.1s_ease-in-out_infinite] rounded-full bg-brand" />
      </span>
      <span className="sr-only">{label} · {labelAr}</span>
    </div>
  );
}
