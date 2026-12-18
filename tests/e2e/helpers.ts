import { expect, type BrowserContext, type Page } from "@playwright/test";

export async function setLang(context: BrowserContext, lang: "en" | "ar", baseURL: string) {
  await context.addCookies([{ name: "iu_lang", value: lang, url: baseURL }]);
}

/**
 * Demo mode sign-in: open /login (optionally with ?next=) and pick a
 * fictional persona. The server validates the persona, sets the session
 * cookie and — V3.2 — returns to the requested page or the homepage.
 */
export async function previewAs(page: Page, personaId: string, next?: string) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  await page.locator(`button[data-persona="${personaId}"]`).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
  await page.getByTestId("user-menu").waitFor();
}

export async function signOut(page: Page) {
  await page.getByTestId("user-menu").click();
  await page.getByTestId("sign-out").click();
  await expect(page.getByTestId("login-button")).toBeVisible();
}

/** Text of the main navigation items (same for every viewer). */
export async function mainNavLabels(page: Page) {
  return page.locator("[data-main-nav] [role=navigation] > a, [data-main-nav] [role=navigation] > div > a").allInnerTexts();
}

export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/accounts\.google|favicon|net::ERR|openstreetmap/.test(m.text())) errors.push(m.text()); });
  return errors;
}

/** Fill a bilingual text field of the CMS editor. */
export async function fillLang(page: Page, label: string, en: string, ar: string) {
  await page.getByLabel(`${label} (English)`, { exact: true }).fill(en);
  await page.getByLabel(`${label} (العربية)`, { exact: true }).fill(ar);
}

/** Close the contextual side panel (the page then refreshes with the saved data). */
export async function closePanel(page: Page) {
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).last().click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}
