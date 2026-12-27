import { expect, test, type Page } from "@playwright/test";
import { closePanel, fillLang, mainNavLabels, previewAs, signOut } from "./helpers";

/*
 * V3.2 scenarios, executed with the application's real permission checks
 * (demo personas are validated by the server; every page, server action and
 * demo-store write applies the same permission matrix and workflow rules).
 */

async function manageButtons(page: Page) {
  return page.locator("[data-context-action]").evaluateAll((els) => els.map((e) => e.getAttribute("data-context-action")));
}

test("Scenario 1 — visitor: public pages only; tools and account require sign-in", async ({ page }) => {
  await page.goto("/academic/departments/computer-science");
  await expect(page.locator("[data-for-you]")).toHaveCount(0);
  expect(await manageButtons(page)).toEqual([]);
  await page.goto("/portal/admin/users");
  await expect(page).toHaveURL(/\/login\?next=%2Fportal%2Fadmin%2Fusers/);
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=(%2F|\/)account/);
  await page.goto("/research");
  await expect(page.getByTestId("login-button")).toHaveAttribute("href", "/login?next=%2Fresearch");
});

test("Scenario 2 — student: returns to the page after sign-in, sees own context, no management", async ({ page }) => {
  await previewAs(page, "demo-student", "/academic/departments/computer-science");
  await expect(page).toHaveURL(/\/academic\/departments\/computer-science$/);
  await expect(page.locator("[data-for-you]")).toContainText("This is your department");
  expect(await manageButtons(page)).toEqual([]);
  await page.goto("/");
  await expect(page.locator("[data-widget=student-programme]")).toContainText("Artificial Intelligence");
  expect((await page.goto("/portal/admin/users"))?.status()).toBe(403);
  await expect(page.locator("[data-main-nav]")).toBeVisible(); // 403 inside the same shell
  await page.goto("/account");
  await expect(page.getByTestId("role-list")).toContainText("Student");
});

test("Scenario 3 — faculty member: edits own profile in place; cannot manage departments or colleagues", async ({ page }) => {
  await previewAs(page, "demo-staff");
  await expect(page).toHaveURL(/\/$/);
  await page.locator("[data-widget=my-profile]").click();
  await expect(page).toHaveURL(/\/academic\/faculty\//);
  await expect(page.locator("[data-for-you]")).toContainText("This is your public profile");
  await page.locator('[data-context-action="edit:staff_members"]').click();
  await expect(page.getByTestId("proposal-note")).toContainText("updated directly");
  const bio = `Updated biography ${Date.now()}`;
  await page.getByLabel("Biography (English)", { exact: true }).fill(bio);
  await page.getByRole("button", { name: "Save record" }).click();
  await closePanel(page); // the page refreshes with the saved data
  await expect(page.locator("main")).toContainText(bio);
  await page.goto("/academic/faculty/hany-mostafa");
  expect(await manageButtons(page)).toEqual([]);
  await page.goto("/academic/departments/artificial-intelligence");
  expect(await manageButtons(page)).toEqual([]);
});

test("Scenario 4 — department head: manages his department only; new content starts as a draft", async ({ page, browser }) => {
  await previewAs(page, "demo-dept_head", "/academic/departments/computer-science");
  const cs = await manageButtons(page);
  expect(cs).toEqual(expect.arrayContaining(["edit:departments", "add:labs", "add:news", "add:staff_members"]));
  await page.goto("/academic/departments/artificial-intelligence");
  expect(await manageButtons(page)).toEqual([]);
  // Add a laboratory to CS from the page itself.
  await page.goto("/academic/departments/computer-science");
  await page.locator('[data-context-action="add:labs"]').click();
  const name = `Robotics Studio ${Date.now()}`;
  await fillLang(page, "Name", name, "استوديو الروبوتات");
  await page.getByRole("button", { name: "Save record" }).click();
  await closePanel(page);
  // Not public yet …
  const visitor = await browser.newPage();
  await visitor.goto("/academic/laboratories");
  await expect(visitor.locator("main")).not.toContainText(name);
  await visitor.close();
  // … but visible to the head in preview, labelled as a draft.
  await page.goto("/academic/departments/computer-science?preview=1");
  await expect(page.locator("#labs")).toContainText(name);
  await expect(page.locator("#labs")).toContainText("Preview: Draft");
});

test("Scenario 5 — quality member: sees own quality work; confidential evidence is not delivered", async ({ page }) => {
  await previewAs(page, "demo-quality_member", "/quality-assurance");
  await expect(page.locator("[data-quality-summary]")).toBeVisible();
  await page.goto("/portal/quality/review");
  await expect(page.locator("main")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Staff appraisal summary (confidential)");
  await expect(page.locator("body")).not.toContainText("Student complaints analysis (confidential)");
  await signOut(page);
  await previewAs(page, "demo-quality_manager", "/portal/quality/review");
  await expect(page.locator("body")).toContainText(/confidential/);
});

test("Scenario 6 — multi-role user: switches role in the account menu; tools change, permissions never combine", async ({ page }) => {
  await previewAs(page, "demo-multi", "/academic/faculty");
  await expect(page).toHaveURL(/\/academic\/faculty$/);
  await expect(page.getByTestId("active-workspace")).toContainText("Faculty Member");
  await page.getByTestId("workspace-menu").click();
  await expect(page.locator("#menu-ws")).not.toContainText("Standards & indicators");
  await page.keyboard.press("Escape");
  await page.getByTestId("user-menu").click();
  await page.locator('button[data-workspace="quality_member@is"]').click();
  await expect(page.getByTestId("active-workspace")).toContainText("Quality Committee Member");
  await expect(page).toHaveURL(/\/academic\/faculty$/); // stays on the same page
  await page.getByTestId("workspace-menu").click();
  await expect(page.locator("#menu-ws")).toContainText("Standards & indicators");
  expect((await page.goto("/portal/admin/users"))?.status()).toBe(403);
});

test("Scenario 7 — CMS: editor drafts in place → submits → dean previews (EN/AR, mobile) → approves & publishes → public", async ({ page, browser }) => {
  const title = `Open day announced ${Date.now()}`;
  await previewAs(page, "demo-editor", "/news");
  await page.locator('[data-context-action="add:news"]').click();
  await fillLang(page, "Title", title, "الإعلان عن اليوم المفتوح");
  await page.getByRole("button", { name: "Save record" }).click();
  await expect(page.getByRole("cell", { name: new RegExp(title) })).toBeVisible();
  await page.getByRole("row", { name: new RegExp(title) }).getByRole("button", { name: "Row actions" }).click();
  await page.getByRole("menuitem", { name: "Submit for review" }).click();
  await closePanel(page);
  // The editor cannot publish.
  await page.goto("/portal/college/cms?section=news");
  await page.getByRole("row", { name: new RegExp(title) }).getByRole("button", { name: "Row actions" }).click();
  await expect(page.getByRole("menuitem", { name: "Approve & publish" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await signOut(page);

  // Not public while under review.
  const visitor = await browser.newPage();
  await visitor.goto("/news");
  await expect(visitor.locator("main")).not.toContainText(title);

  // The dean sees the pending approval, previews the real page and publishes.
  await previewAs(page, "demo-dean");
  await expect(page.locator("[data-widget=approvals]")).toBeVisible();
  await page.goto("/portal/college/cms?section=news");
  const row = page.getByRole("row", { name: new RegExp(title) });
  await row.getByRole("button", { name: "Row actions" }).click();
  await page.getByRole("menuitem", { name: "Preview" }).click();
  const frame = page.frameLocator("[data-testid=preview-frame]");
  await expect(frame.locator("h1")).toHaveText(title);
  await expect(frame.locator("main")).toContainText("Preview: Under review");
  await page.getByRole("button", { name: "العربية" }).click();
  await expect(page.frameLocator("[data-testid=preview-frame]").locator("h1")).toHaveText("الإعلان عن اليوم المفتوح");
  await page.getByRole("button", { name: "Mobile" }).click();
  await expect(page.locator("[data-testid=preview-frame]")).toHaveAttribute("style", /390px/);
  await page.keyboard.press("Escape");
  await row.getByRole("button", { name: "Row actions" }).click();
  await page.getByRole("menuitem", { name: "Approve & publish" }).click();
  await expect(row).toContainText("Published");

  await visitor.goto("/news");
  await expect(visitor.locator("main")).toContainText(title);
  await visitor.close();

  // Every step is in the audit log.
  await page.goto("/portal/admin/audit");
  await expect(page.locator("main")).toContainText(title);
});

test("Same pages, same navigation for every role — only authorised sections differ", async ({ page }) => {
  await page.goto("/");
  const visitorNav = await mainNavLabels(page);
  for (const persona of ["demo-student", "demo-dept_head", "demo-dean"]) {
    await previewAs(page, persona);
    expect(await mainNavLabels(page), persona).toEqual(visitorNav);
    await expect(page.locator("[data-home=for-you]")).toBeVisible();
    await signOut(page);
  }
});

test("Department head's proposed change to a published page waits for the dean", async ({ page }) => {
  await previewAs(page, "demo-dept_head", "/academic/departments/computer-science");
  await page.locator('[data-context-action="edit:departments"]').click();
  await expect(page.getByTestId("proposal-note")).toContainText("sent for approval");
  const summary = `CS summary proposal ${Date.now()}`;
  await page.getByLabel("Short summary (English)", { exact: true }).fill(summary);
  await page.getByRole("button", { name: "Save record" }).click();
  await closePanel(page);
  await expect(page.locator("[data-pending-revision]")).toBeVisible();
  await expect(page.locator("h1 + * , section p").first()).not.toContainText(summary);
  await signOut(page);
  await previewAs(page, "demo-dean", "/portal/college/cms?section=departments");
  const row = page.getByRole("row", { name: /Computer Science/ });
  await expect(row).toContainText("Changes awaiting approval");
  await row.getByRole("button", { name: "Row actions" }).click();
  await page.getByTestId("review-proposal").click();
  await page.getByTestId("apply-proposal").click();
  await page.goto("/academic/departments/computer-science");
  await expect(page.locator("main")).toContainText(summary);
});

test("Units & centres: the editor drafts a unit in place, the dean publishes it, each role sees its own tools", async ({ page, browser }) => {
  const name = `Robotics Centre ${Date.now()}`;
  const url = `/units-and-centres/${name.toLowerCase().replaceAll(" ", "-")}`;
  await previewAs(page, "demo-editor", "/units-and-centres");
  await page.locator('[data-context-action="add:units"]').click();
  await fillLang(page, "Official name", name, "مركز الروبوتات التجريبي");
  await fillLang(page, "Short summary (shown in the directory)", "A unit created by the test.", "وحدة أنشأها الاختبار.");
  await page.getByRole("combobox").filter({ hasText: "Select…" }).first().click();
  await page.getByRole("option", { name: "Innovation & community" }).click();
  await page.getByRole("button", { name: "Save record" }).click();
  const row = page.getByRole("dialog").getByRole("row", { name: new RegExp(name) });
  await expect(row).toContainText("Draft");
  await row.getByRole("button", { name: "Row actions" }).click();
  await page.getByRole("menuitem", { name: "Submit for review" }).click();
  await expect(row).toContainText(/Under review/i);
  await closePanel(page);
  await signOut(page);

  const visitor = await browser.newPage();
  expect((await visitor.goto(url))?.status(), "not public before approval").toBe(404);
  expect((await visitor.goto(`${url}?preview=1`))?.status(), "visitors cannot preview").toBe(404);

  await previewAs(page, "demo-dean", `${url}?preview=1`);
  await expect(page.locator("main")).toContainText("Preview: Under review");
  await page.goto("/portal/college/cms?section=units");
  const adminRow = page.getByRole("row", { name: new RegExp(name) });
  await adminRow.getByRole("button", { name: "Row actions" }).click();
  await page.getByRole("menuitem", { name: "Approve & publish" }).click();
  await expect(adminRow).toContainText("Published");
  expect((await visitor.goto(url))?.status()).toBe(200);
  await expect(visitor.locator("h1")).toHaveText(name);
  await visitor.goto("/units-and-centres?group=community");
  await expect(visitor.locator("[data-units]")).toContainText(name);
  await visitor.close();
  await signOut(page);

  // A student sees the advising unit's services for students, and no management actions.
  await previewAs(page, "demo-student", "/units-and-centres/academic-advising-and-student-support-unit");
  await expect(page.locator("[data-for-you]")).toContainText("Submit a request");
  await expect(page.locator("[data-manage-bar]")).toHaveCount(0);
  await page.goto("/units-and-centres/quality-assurance-unit");
  await expect(page.locator("main")).not.toContainText("Evidence management");
});
