import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/** https://<host> of the current Vercel deployment (production domain first). */
function deploymentUrl(): string {
  const host = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
  return host ? `https://${host}` : "";
}

const nextConfig: NextConfig = {
  // Build-time values shared by server and browser code (src/lib/config.ts).
  env: {
    NEXT_PUBLIC_DEPLOYMENT_ENV: process.env.VERCEL_ENV ?? "",
    NEXT_PUBLIC_DEPLOYMENT_URL: deploymentUrl(),
  },
  // Ship the prototype JSON DB with serverless / standalone traces so demo
  // mode on Vercel can seed from data/db.json (writable copy stays in /tmp).
  outputFileTracingIncludes: {
    "/**": ["./data/db.json"],
  },
  // Standalone output: self-contained server in .next/standalone for Docker /
  // self-hosting. Vercel ignores this setting and works out of the box.
  output: "standalone",
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [],
  },
  reactStrictMode: true,
  poweredByHeader: false,
  // forbidden() → app/forbidden.tsx with HTTP 403 for portal pages the
  // active workspace may not open (server route guard).
  experimental: {
    authInterrupts: true,
    serverActions: { bodySizeLimit: "52mb" },
  },
  // The workspace root must be THIS project directory, otherwise the
  // standalone output nests the server under ../../ and breaks self-hosting.
  turbopack: {
    root: process.cwd(),
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // V3.2 information architecture: old addresses keep working (permanent).
  // Postgraduate study is not offered on this website; its old address goes
  // to the programmes directory.
  async redirects() {
    return [
      { source: "/about", destination: "/faculty-identity", permanent: true },
      { source: "/about/identity", destination: "/faculty-identity", permanent: true },
      { source: "/about/vision-mission", destination: "/faculty-identity", permanent: true },
      { source: "/about/dean", destination: "/dean-message", permanent: true },
      { source: "/about/leadership", destination: "/leadership", permanent: true },
      { source: "/programs", destination: "/academic/programmes", permanent: true },
      { source: "/programs/:slug", destination: "/academic/programmes/:slug", permanent: true },
      { source: "/departments", destination: "/academic/departments", permanent: true },
      { source: "/departments/:slug", destination: "/academic/departments/:slug", permanent: true },
      { source: "/faculty", destination: "/academic/faculty", permanent: true },
      { source: "/laboratories", destination: "/academic/laboratories", permanent: true },
      { source: "/study/undergraduate", destination: "/academic/programmes", permanent: true },
      { source: "/study/postgraduate", destination: "/academic/programmes", permanent: true },
      { source: "/study", destination: "/academic", permanent: true },
      { source: "/regulations", destination: "/academic/regulations", permanent: true },
      // American spelling and short form of the Units & Centres directory.
      { source: "/units-and-centers", destination: "/units-and-centres", permanent: true },
      { source: "/units-and-centers/:slug", destination: "/units-and-centres/:slug", permanent: true },
      { source: "/units", destination: "/units-and-centres", permanent: true },
    ];
  },
};

export default nextConfig;
