import type { Metadata, Viewport } from "next";
import "@fontsource-variable/outfit";
import "@fontsource-variable/playfair-display";
import "@fontsource/tajawal/400.css";
import "@fontsource/tajawal/500.css";
import "@fontsource/tajawal/700.css";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { getLang } from "@/server/lang";
import { SITE_URL } from "@/lib/config";

export async function generateMetadata(): Promise<Metadata> {
  const ar = (await getLang()) === "ar";
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: ar ? "كلية الحاسبات وتكنولوجيا المعلومات | جامعة الإبتكار" : "Faculty of Computers & Information Technology | Innovation University",
      template: ar ? "%s | كلية الحاسبات وتكنولوجيا المعلومات" : "%s | FCIT — Innovation University",
    },
    description: ar
      ? "كلية الحاسبات وتكنولوجيا المعلومات بجامعة الإبتكار بمدينة العاشر من رمضان — تعليم قائم على الجدارات يُدرَّس باللغة الإنجليزية."
      : "The Faculty of Computers and Information Technology at Innovation University, 10th of Ramadan City — competency-based, English-taught education in computer science, AI, information systems and digital information.",
    alternates: { languages: { en: "/", ar: "/" } },
  };
}

export const viewport: Viewport = {
  themeColor: "#654b99",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Language comes from the persisted cookie, so <html dir> is correct on the
  // very first paint (no RTL flash after hydration).
  const lang = await getLang();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          {lang === "ar" ? "انتقل إلى المحتوى" : "Skip to content"}
        </a>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
