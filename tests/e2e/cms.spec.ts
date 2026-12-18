import { expect, test } from "@playwright/test";
import { previewAs, signOut } from "./helpers";

test("content completeness dashboard reports missing content, drafts and approvals", async ({ page }) => {
  await previewAs(page, "demo-dean", "/portal/college/completeness");
  const dash = page.getByTestId("completeness");
  for (const m of ["published", "drafts", "underReview", "missingImage", "missingTranslation", "missingDocument", "brokenLinks", "illustrative"]) {
    await expect(dash.locator(`[data-metric=${m}] p`).first()).not.toHaveText("…");
  }
  await expect(dash.locator("table")).toContainText("Academic documents");
  await expect(dash).toContainText("internal links checked");
});

test("tool pages are part of the website: same header and navigation, breadcrumb from Home", async ({ page }) => {
  await previewAs(page, "demo-dean", "/portal/college/cms");
  await expect(page.locator("[data-utility-bar]")).toBeVisible();
  await expect(page.locator("[data-main-nav]")).toBeVisible();
  await expect(page.locator("[data-workspace-frame] nav").first()).toContainText("Home");
  await expect(page.locator("aside.bg-sidebar")).toHaveCount(0); // no separate dark dashboard shell
});

test("uploads are validated on the server (type and content)", async ({ page }) => {
  await previewAs(page, "demo-faculty_admin", "/academic/regulations");
  await page.locator('[data-context-action="add:academic_documents"]').click();
  const input = page.locator('input[type=file][accept="application/pdf"]').first();
  await input.setInputFiles({ name: "fake.pdf", mimeType: "application/pdf", buffer: Buffer.from("this is not a pdf") });
  await expect(page.getByRole("alert").filter({ hasText: "does not match" })).toBeVisible();
  await input.setInputFiles({ name: "real.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF") });
  await expect(page.locator("text=real.pdf")).toBeVisible();
});

test("social links are managed in the CMS and drive the header utility bar", async ({ page, browser }) => {
  await previewAs(page, "demo-faculty_admin", "/portal/college/cms?section=social");
  const row = page.getByRole("row", { name: /linkedin/i });
  await row.getByRole("button", { name: "Row actions" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await page.locator('input[placeholder]').first(); // dialog open
  await page.getByRole("dialog").locator("input").nth(2).fill("https://www.linkedin.com/company/example-fcit");
  await page.getByRole("dialog").getByRole("switch").click();
  await page.getByRole("button", { name: "Save record" }).click();
  await signOut(page);
  const v = await browser.newPage();
  await v.goto("/");
  await expect(v.locator('[data-utility-bar] a[data-social="linkedin"]')).toHaveAttribute("href", "https://www.linkedin.com/company/example-fcit");
  await v.close();
});

test("notifications and account pages work for signed-in users", async ({ page }) => {
  await previewAs(page, "demo-dean");
  await page.goto("/account/notifications");
  await expect(page.locator("h1")).toHaveText("Notifications");
  await page.goto("/account/settings");
  await expect(page.locator("main")).toContainText("Demo personas have no passwords");
});

test("every role's overview opens inside the website shell without client errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  for (const persona of ["demo-dean", "demo-vice_dean", "demo-faculty_admin", "demo-quality_manager", "demo-quality_member", "demo-dept_head", "demo-program_coordinator", "demo-staff", "demo-teaching_assistant", "demo-admin_staff", "demo-editor", "demo-student", "demo-super_admin"]) {
    await previewAs(page, persona);
    await page.goto("/portal"); // → the active role's overview (server decides)
    await expect(page.locator("[data-workspace-frame]"), persona).toBeVisible();
    await expect(page.locator("[data-main-nav]"), persona).toBeVisible();
    await expect(page.locator("text=This page couldn’t load"), persona).toHaveCount(0);
    await signOut(page);
  }
  expect(errors).toEqual([]);
});
