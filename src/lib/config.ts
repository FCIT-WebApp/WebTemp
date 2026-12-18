/* ============================================================================
 * Runtime configuration (isomorphic — safe in browser and server code).
 *
 * This prototype always uses the JSON database under data/db.json
 * (see src/server/demo/store.ts). There is no Supabase / live mode.
 * ==========================================================================*/

/** Deployment environment inlined at build time by next.config.ts
 *  (Vercel: "production" | "preview" | "development"; elsewhere empty). */
export const DEPLOYMENT_ENV = process.env.NEXT_PUBLIC_DEPLOYMENT_ENV ?? "";
/** Public base URL. NEXT_PUBLIC_SITE_URL wins; on Vercel the deployment URL is
 *  used when it is missing, so links never point to localhost in production. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_DEPLOYMENT_URL || "http://localhost:3000").replace(/\/$/, "");

/** Always JSON (historically named "demo"). Kept as DataMode for call-site compatibility. */
export type DataMode = "demo";
export const DATA_MODE: DataMode = "demo";

export const LANG_COOKIE = "iu_lang";
