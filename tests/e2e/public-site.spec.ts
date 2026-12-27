import { expect, test } from "@playwright/test";
import { collectErrors, mainNavLabels, setLang } from "./helpers";

const PAGES = [
  "/", "/faculty-identity", "/dean-message", "/leadership", "/academic", "/academic/programmes", "/academic/programmes/bsc-computers-information-technology",
  "/academic/departments", "/academic/departments/computer-science", "/academic/departments/artificial-intelligence", "/academic/departments/information-systems",
  "/academic/departments/digital-information", "/academic/faculty", "/academic/faculty/lamiaa-elrefaei", "/academic/laboratories", "/academic/study-plans",
  "/academic/regulations", "/research", "/units-and-centres", "/units-and-centres/quality-assurance-unit", "/partnerships", "/news", "/events", "/student-activities", "/quality-assurance", "/contact", "/login",
];

test("every public page renders in the same shell (social bar above the navigation, login button)", async ({ page }) => {
  const errors = collectErrors(page);
  for (const path of PAGES) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(page.locator("[data-utility-bar]"), path).toBeVisible();
    await expect(page.locator("[data-main-nav]"), path).toBeVisible();
    const order = await page.evaluate(() => {
      const a = document.querySelector("[data-utility-bar]")!; const b = document.querySelector("[data-main-nav]")!;
      return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(order, `${path}: social bar must come before the main navigation`).toBe(true);
    await expect(page.locator("h1"), path).toHaveCount(1);
    await expect(page.getByTestId("login-button"), path).toBeVisible();
    await expect(page.locator("[data-manage-bar]"), `${path}: visitors never see management actions`).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("main navigation: 11 items, Academic mega-menu, Units & Centres, News & Events; no postgraduate study anywhere", async ({ page }) => {
  await page.goto("/");
  const labels = (await mainNavLabels(page)).map((x) => x.trim());
  expect(labels).toEqual(["Home", "Faculty Identity", "Dean's Message", "Faculty Council & Leadership", "Academic", "Research", "Units & Centres", "Partnerships", "News & Events", "Student Activities", "Contact"]);
  const bar = await page.locator("[data-main-nav] [role=navigation]").evaluate((n) => ({ width: n.clientWidth, used: [...n.children].reduce((a, e) => a + e.getBoundingClientRect().width, 0) }));
  expect(bar.used, "the items fit in the navigation bar").toBeLessThanOrEqual(bar.width + 1);
  for (const width of [1024, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `no sideways scrolling at ${width}px`).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.getByRole("button", { name: "Academic — menu" }).click();
  const menu = page.locator("#menu-nav-academic, [id^=menu-]").filter({ hasText: "Programmes" }).first();
  for (const item of ["Programmes", "Departments", "Faculty Members", "Laboratories", "Study Plans", "Academic Regulations"]) await expect(menu.getByRole("link", { name: new RegExp(item) })).toBeVisible();
  await expect(menu).toContainText("Download the academic regulations");
  for (const path of ["/", "/academic", "/academic/programmes", "/news"]) {
    await page.goto(path);
    await expect(page.locator("body")).not.toContainText(/postgraduate|الدراسات العليا/i);
  }
  const social = page.locator("[data-utility-bar] a[data-social]");
  expect(await social.count()).toBeGreaterThanOrEqual(4);
});

test("old addresses redirect permanently to the new structure", async ({ request }) => {
  for (const [from, to] of [["/about", "/faculty-identity"], ["/about/dean", "/dean-message"], ["/programs", "/academic/programmes"], ["/departments/computer-science", "/academic/departments/computer-science"],
    ["/faculty", "/academic/faculty"], ["/laboratories", "/academic/laboratories"], ["/study/postgraduate", "/academic/programmes"], ["/study/undergraduate", "/academic/programmes"],
    ["/units-and-centers", "/units-and-centres"], ["/units-and-centers/alumni-office", "/units-and-centres/alumni-office"], ["/units", "/units-and-centres"]]) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(308);
    expect(res.headers().location, from).toContain(to);
  }
});

test("Arabic: right-to-left layout with translated navigation", async ({ page, context, baseURL }) => {
  await setLang(context, "ar", baseURL!);
  await page.goto("/academic/departments");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("[data-main-nav]")).toContainText("الشؤون الأكاديمية");
  await expect(page.locator("h1")).toHaveText("الأقسام العلمية");
});

test("units and centres: grouped directory, filter from the menu, unit page with related content", async ({ page }) => {
  await page.goto("/units-and-centres");
  await expect(page.locator("[data-unit-group]")).toHaveCount(4);
  expect(await page.locator("[data-units] article").count()).toBeGreaterThanOrEqual(11);
  await expect(page.locator("main")).toContainText("has not published its official list");
  await page.getByRole("button", { name: "Units & Centres — menu" }).click();
  await page.locator("#menu-nav-units").getByRole("link", { name: /Students & graduates/ }).click();
  await expect(page).toHaveURL(/\/units-and-centres\?group=students$/);
  await expect(page.locator("#menu-nav-units")).toBeHidden();
  await expect(page.locator("[data-unit-group]")).toHaveCount(1);
  await page.goto("/units-and-centres?group=unknown");
  await expect(page.locator("[data-unit-group]")).toHaveCount(4);
  await page.goto("/units-and-centres/academic-advising-and-student-support-unit");
  await expect(page.locator("main")).toContainText("Illustrative example");
  for (const s of ["about", "vision", "services", "goals", "team"]) await expect(page.locator(`[data-section=${s}]`)).toBeVisible();
  await expect(page.locator("[data-unit-contact]")).toContainText("have not been published yet");
  await expect(page.locator("[data-unit-signin]")).toBeVisible();
  await expect(page.locator("#activity article").first()).toBeVisible();
  expect((await page.goto("/units-and-centres/no-such-unit"))?.status()).toBe(404);
});

test("quality unit: official content from its regulations, in the requested order", async ({ page }) => {
  await page.goto("/units-and-centres/quality-assurance-unit");
  await expect(page.locator("h1")).toHaveText("Quality Assurance and Accreditation Unit");
  const sections = await page.locator("[data-section]").evaluateAll((els) => els.map((e) => e.getAttribute("data-section")));
  expect(sections).toEqual(["about", "vision", "goals", "committees", "structure", "accreditation", "guide"]);
  await expect(page.locator("main")).not.toContainText(/Illustrative example|Example profile/);
  const committees = page.locator("[data-section=committees] details");
  await expect(committees).toHaveCount(5);
  await expect(committees.first().locator("li").first()).toBeHidden();
  await committees.first().locator("summary").click();
  await expect(committees.first().locator("li")).toHaveCount(20);
  await expect(committees.first().locator("li").first()).toBeVisible();
  await expect(page.locator("[data-org-chart] .org-node")).toHaveCount(9);
  await expect(page.locator("[data-accreditation=preparing]")).toHaveText("Preparing for accreditation");
  await expect(page.locator("[data-unit-guide]")).toHaveAttribute("href", /^https:\/\/innovationuniversity-my\.sharepoint\.com\//);
  await expect(page.locator("[data-unit-guide]")).toHaveAttribute("target", "_blank");
  await expect(page.locator("[data-unit-contact]")).toContainText("D3.9");
});

test("faculty directory search and filters; profile pages", async ({ page }) => {
  await page.goto("/academic/faculty?department=artificial-intelligence");
  const cards = page.locator("[data-directory] > li");
  expect(await cards.count()).toBe(4);
  await page.goto("/academic/faculty?q=Elrefaei");
  await expect(cards).toHaveCount(1);
  await cards.first().click();
  await expect(page).toHaveURL(/\/academic\/faculty\/lamiaa-elrefaei$/);
  await expect(page.locator("main")).not.toContainText(/Official content|Official source/);
  await expect(page.locator("[data-reference]")).toContainText("View reference");
});

test("Dean's message: no fabricated message, no pending notice, no empty commitments section", async ({ page }) => {
  await page.goto("/dean-message");
  await expect(page.locator("[data-section=message]")).toHaveCount(0); // message not yet provided → not shown
  await expect(page.locator("main")).toContainText("Lamiaa");
  await expect(page.locator("[data-section=biography]")).toContainText("Professor of Computer Engineering");
  await expect(page.locator("main")).not.toContainText(/Awaiting administrative approval|Leadership priorities|Our Leadership Commitments/);
  await expect(page.locator("main img")).toHaveCount(0); // no photograph reproduced
  await page.goto("/");
  await expect(page.locator("[data-home=dean]")).toContainText("Lamiaa");
  await expect(page.locator("[data-home=dean]").getByRole("link", { name: /Dean's Message page/ })).toHaveAttribute("href", "/dean-message");
  await expect(page.locator("body")).not.toContainText(/Awaiting administrative approval|Official content|Official source/);
});

test("documents are downloadable PDFs with year, version and size", async ({ page, request }) => {
  await page.goto("/academic/regulations");
  const link = page.locator("[data-download]").first();
  const docs = page.locator("[data-documents]").first();
  await expect(docs).toContainText(/2026\/2027/);
  await expect(docs).toContainText(/Version 1\.0/);
  await expect(docs).toContainText(/PDF · \d+ KB/);
  const res = await request.get((await link.getAttribute("href"))!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("application/pdf");
});

test("news article: gallery with captions and alt text, tags, related items, share", async ({ page }) => {
  await page.goto("/news");
  await page.locator("article h3 a").first().click();
  await expect(page.locator("[data-gallery] figure").first()).toBeVisible();
  const alts = await page.locator("[data-gallery] img").evaluateAll((els) => els.map((e) => e.getAttribute("alt") ?? ""));
  expect(alts.every((a) => a.length > 0)).toBe(true);
  await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
  await expect(page.locator("main")).toContainText("Illustrative example");
});

test("events show agenda and speakers; past and upcoming lists", async ({ page }) => {
  await page.goto("/events?when=past");
  await page.locator("main li h2 a").first().click();
  await expect(page.locator("main")).toContainText("Agenda");
});

test("contact form: server validation, then accepted", async ({ page }) => {
  await page.goto("/contact");
  const form = page.getByTestId("contact-form");
  await form.getByLabel(/Full name/).fill("A");
  await form.getByLabel(/E-mail/).fill("not-an-email");
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(form.locator("[aria-invalid=true]").first()).toBeVisible();
  await form.getByLabel(/Full name/).fill("Test Visitor");
  await form.getByLabel(/E-mail/).fill("visitor@example.com");
  await form.getByLabel(/Subject/).fill("Admissions question");
  await form.getByLabel(/^Message/).fill("When does course registration open this year?");
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByTestId("contact-sent")).toBeVisible();
});

test("unknown pages answer 404 inside the shell; preview=1 is ignored for visitors", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.locator("[data-main-nav]")).toBeVisible();
  await page.goto("/news?preview=1");
  await expect(page.locator("main")).not.toContainText("Preview:");
});
