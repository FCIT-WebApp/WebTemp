/**
 * Public addresses of CMS pages (V3.2 corrections).
 * System pages keep their dedicated routes; every other CMS page is served by
 * the dynamic route /pages/[slug]. Shared by the CMS (preview links, address
 * column) and by the public route (redirects for system slugs).
 */
export const SYSTEM_PAGE_ROUTES: Record<string, string> = {
  "faculty-identity": "/faculty-identity",
  "dean-message": "/dean-message",
  leadership: "/leadership",
  "quality-assurance": "/quality-assurance",
};

export const PAGE_SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/;

export function pagePath(slug: string | null | undefined): string | null {
  if (!slug) return null;
  return SYSTEM_PAGE_ROUTES[slug] ?? (PAGE_SLUG_RE.test(slug) ? `/pages/${slug}` : null);
}
