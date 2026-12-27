import { expect, test } from "@playwright/test";
import { previewAs } from "./helpers";

const PAGES = ["/", "/academic/departments/computer-science", "/academic/faculty", "/news", "/events", "/contact", "/login", "/dean-message", "/leadership", "/units-and-centres", "/units-and-centres/graduation-projects-unit", "/units-and-centres/quality-assurance-unit"];

test("mobile: no horizontal overflow on public pages", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(1);
  }
});

test("mobile: menu drawer lists every navigation item and, when signed in, the workspace tools", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const nav = page.getByRole("dialog");
  for (const item of ["Home", "Faculty Identity", "Academic", "Research", "Units & Centres", "Partnerships", "News & Events", "Student Activities", "Contact"]) {
    await expect(nav.getByRole("link", { name: item, exact: true })).toBeVisible();
  }
  await nav.getByRole("button", { name: "Academic — menu" }).click();
  await expect(nav.getByRole("link", { name: "Study Plans" })).toBeVisible();
  await nav.getByRole("button", { name: "Units & Centres — menu" }).click();
  await expect(nav.getByRole("link", { name: "Quality Assurance", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await previewAs(page, "demo-dean");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog")).toContainText("My workspace");
  await expect(page.getByRole("dialog")).toContainText("Content management");
});

test("mobile: workspace tool pages stay inside the same shell without overflow", async ({ page }) => {
  await previewAs(page, "demo-dean", "/portal/college/completeness");
  await expect(page.locator("[data-main-nav]")).toBeAttached();
  await expect(page.getByTestId("completeness")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
