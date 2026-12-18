import { SiteFooter, SiteHeader } from "./site-chrome";

/** The unified shell for pages rendered outside the (site) layout (403 / 404 boundaries). */
export function ShellPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main id="main-content" className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
