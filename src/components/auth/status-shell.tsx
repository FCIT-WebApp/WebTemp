import type { Lang } from "@/lib/i18n-core";

/**
 * Status card inside the unified website shell (access denied, 403, …).
 * The shared header and footer come from the (site) layout.
 */
export function StatusShell({ lang, children, wide = false }: { lang: Lang; children: React.ReactNode; wide?: boolean }) {
  const ar = lang === "ar";
  return (
    <div className="relative isolate bg-brand-soft">
      <div className="absolute inset-x-0 top-0 -z-10 h-40 bg-[linear-gradient(180deg,var(--brand-muted),transparent)]" aria-hidden />
      <div className="container-site flex justify-center py-14 sm:py-20">
        <div className={`w-full ${wide ? "max-w-3xl" : "max-w-lg"} rounded-xl border border-line bg-white p-7 shadow-[0_18px_50px_-24px_rgba(36,26,58,0.45)] sm:p-9`}>
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-brand">
            {ar ? "كلية الحاسبات وتكنولوجيا المعلومات" : "Faculty of Computers & Information Technology"}
          </p>
          {children}
        </div>
      </div>
    </div>
  );
}
