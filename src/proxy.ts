import { NextResponse, type NextRequest } from "next/server";
import { DEMO_SESSION_COOKIE } from "@/lib/portal-access";

/**
 * Lightweight edge middleware: CMS preview header and demo-session gate for
 * /portal and /account (no external auth — personas use DEMO_SESSION_COOKIE).
 */
export async function proxy(request: NextRequest) {
  const previewLang = request.nextUrl.searchParams.get("preview_lang");
  if (previewLang === "ar" || previewLang === "en") request.headers.set("x-preview-lang", previewLang);

  const isProtected = /^\/(portal|account)(\/|$)/.test(request.nextUrl.pathname);
  if (isProtected) {
    const hasDemo = Boolean(request.cookies.get(DEMO_SESSION_COOKIE)?.value);
    if (!hasDemo) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = "";
      url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|api/files|brand/|illustrations/|media/|documents/|campus/|icon|apple-icon|favicon|robots|sitemap).*)"],
};