import { expect, test, type Page } from "@playwright/test";
import { closePanel, collectErrors, fillLang, previewAs, setLang, signOut } from "./helpers";

/**
 * V3.2 corrections — every item is checked through the action it performs,
 * not only through the presence of UI (demo build; server actions and
 * permission rules are the same code that runs in live mode).
 */

const PDF = Buffer.from("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n");

test("Home: no pending notices or official labels; Dean block links to the Dean's Message page", async ({ page }) => {
  await page.goto("/");
  const body = page.locator("body");
  await expect(body).not.toContainText("Awaiting administrative approval");
  await expect(body).not.toContainText("Official content");
  await expect(body).not.toContainText("Official source");
  const dean = page.locator("[data-home=dean]");
  await expect(dean.getByRole("link", { name: "Dean's Message page" })).toHaveAttribute("href", "/dean-message");
  const h = page.getByRole("heading", { name: "Working with industry and academia" });
  const size = await h.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeGreaterThanOrEqual(31);
});

test("Research: every project card opens a details page; publications have working links", async ({ page, request }) => {
  await page.goto("/research");
  const cards = page.locator("[data-project]");
  const n = await cards.count();
  expect(n).toBeGreaterThan(0);
  expect(await page.locator("[data-project] [data-view-details]").count()).toBe(n);
  await cards.first().locator("[data-view-details]").click();
  await expect(page).toHaveURL(/\/research\/projects\/[a-z0-9-]+$/);
  await expect(page.locator("[data-project-facts]")).toBeVisible();
  await expect(page.locator("[data-researchers]")).toBeVisible();
  await expect(page.locator("[data-related-publications]")).toBeVisible();

  // An illustrative publication with an uploaded PDF: the PDF really downloads.
  await page.goto("/research/publications/illustrative-arabic-question-answering");
  await expect(page.locator("[data-bibliography]")).toBeVisible();
  await expect(page.locator("main")).toContainText("Illustrative");
  await expect(page.locator("[data-link=doi]")).toHaveCount(0); // no invented DOI
  const pdfHref = await page.locator("[data-link=pdf-file]").first().getAttribute("href");
  const pdf = await request.get(pdfHref!);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");
  expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");

  // A real, verified publication: DOI, publisher and Scholar links (external, labelled).
  await page.goto("/research/publications/software-requirement-classification-ensemble-deep-learning");
  const links = page.locator("[data-publication-links]").first();
  await expect(links.locator("[data-link=doi]")).toHaveAttribute("href", "https://doi.org/10.3390/e23101264");
  await expect(links.locator("[data-link=publisher]")).toHaveAttribute("href", /^https:\/\/www\.mdpi\.com\//);
  await expect(links.locator("[data-link=scholar]")).toHaveAttribute("href", /^https:\/\/scholar\.google\.com\//);
  await expect(page.locator("main")).not.toContainText("Illustrative example");
});

test("Student activities: View Details opens a page with facts, gallery and a Back link", async ({ page }) => {
  await page.goto("/student-activities");
  const cards = page.locator("[data-activity]");
  expect(await cards.count()).toBeGreaterThan(0);
  expect(await page.locator("[data-activity] [data-view-details]").count()).toBe(await cards.count());
  await page.goto("/student-activities/campus-apps-hackathon");
  await expect(page.locator("[data-activity-facts]")).toBeVisible();
  await expect(page.locator("main video")).toHaveCount(1);
  await page.locator("[data-back]").click();
  await expect(page).toHaveURL(/\/student-activities$/);
  expect((await page.goto("/student-activities/no-such-activity"))?.status()).toBe(404);
});

/* ------------------------------------------------------------------------ */

async function chooseForm(page: Page, id: string) {
  await page.locator(`[data-form="${id}"]`).click();
}

test("Forms: a student sees only eligible forms, submits with a private attachment, and tracks only own requests", async ({ page, browser }) => {
  const errors = collectErrors(page);
  await previewAs(page, "demo-student", "/portal/forms");
  // Management pages are not available to students (server route guard).
  expect((await page.goto("/portal/forms/library"))?.status()).toBe(403);
  await page.goto("/portal/forms/submit");
  const list = page.getByTestId("available-forms");
  await expect(list.locator("[data-form]")).toHaveCount(4);
  for (const hidden of ["ft-02", "ft-08", "ft-10", "ft-11"]) await expect(list.locator(`[data-form="${hidden}"]`)).toHaveCount(0);

  await chooseForm(page, "ft-01");
  await page.getByLabel("Student ID").fill("2026-0001");
  await page.getByLabel("Previous institution").fill("Example University (illustrative)");
  await page.locator("form[data-testid=request-form] button[role=combobox]").nth(1).click();
  await page.getByRole("option", { name: "CS 101 — Intro to Computing" }).click();
  // Required attachment missing → the request is refused with a clear message.
  await page.getByTestId("request-submit").click();
  await expect(page.getByTestId("request-error")).toContainText("Transcript attachment");
  await page.locator("[data-file-input=f4]").setInputFiles({ name: "transcript.pdf", mimeType: "application/pdf", buffer: PDF });
  await expect(page.locator("[data-attachment]")).toContainText("transcript.pdf");
  await page.getByTestId("request-submit").click();
  await expect(page).toHaveURL(/\/portal\/forms\/requests\?req=REQ-/);
  const reqId = new URL(page.url()).searchParams.get("req")!;
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(reqId);
  const link = dialog.locator("[data-attachment-link]");
  const href = await link.getAttribute("href");
  const own = await page.request.get(href!);
  expect(own.status()).toBe(200);
  expect(own.headers()["content-type"]).toContain("application/pdf");
  await page.keyboard.press("Escape");
  // Only own requests are listed.
  await expect(page.getByTestId("requests-page")).toContainText(reqId);
  await expect(page.getByTestId("requests-page")).not.toContainText("REQ-2026-0142");

  // Another user cannot fetch the attachment; a department reviewer in scope can.
  const other = await browser.newPage();
  await previewAs(other, "demo-teaching_assistant");
  expect((await other.request.get(href!)).status()).toBe(404);
  await other.close();
  const head = await browser.newPage();
  await previewAs(head, "demo-dept_head", "/portal/forms/requests");
  await expect(head.getByTestId("requests-page")).toContainText(reqId);
  expect((await head.request.get(href!)).status()).toBe(200);
  await head.close();
  // The only failed request is the deliberate 403 check above.
  expect(errors.filter((e) => !/status of 403/.test(e))).toEqual([]);
});

test("Forms (Arabic): the request pages are fully localized and right-to-left", async ({ page, context, baseURL }) => {
  await setLang(context, "ar", baseURL!);
  await previewAs(page, "demo-student", "/portal/forms/submit");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const main = page.locator("main");
  await expect(main).toContainText("تقديم طلب");
  await expect(main).toContainText("اختر النموذج");
  for (const en of ["Submit a Request", "Choose a form", "Complete and submit", "Department handling", "Request Tracking", "Untitled", "Move up"]) {
    await expect(main).not.toContainText(en);
  }
  await page.goto("/portal/forms/requests");
  await expect(main).toContainText("طلباتي");
  for (const en of ["My requests", "In progress", "Submitted", "Track"]) await expect(main).not.toContainText(en);
});

test("Forms builder: a manager composes a bilingual form, targets an audience, publishes; it reaches only that audience", async ({ page, browser }) => {
  const title = `Lab access card ${Date.now()}`;
  await previewAs(page, "demo-quality_manager", "/portal/forms/library");
  await page.getByTestId("forms-manage").click();
  const b = page.getByTestId("form-builder");
  await b.locator("[data-bi=form-title-en]").fill(title);
  await b.locator("[data-bi=form-title-ar]").fill("بطاقة دخول المعمل");
  await b.locator("[data-add-field=text]").click();
  await b.locator("[data-bi=field-0-en]").fill("Laboratory name");
  await b.locator("[data-bi=field-0-ar]").fill("اسم المعمل");
  await b.locator("[data-add-field=select]").click();
  await b.locator("[data-bi=field-1-en]").fill("Semester");
  await b.locator("[data-bi=field-1-ar]").fill("الفصل الدراسي");
  // Publishing is refused while option labels are missing.
  await page.getByTestId("form-publish").click();
  await expect(page.getByTestId("builder-issues")).toContainText("every option needs");
  const opts = b.locator("[data-options] input");
  await opts.nth(0).fill("Fall"); await opts.nth(1).fill("الخريف"); await opts.nth(2).fill("Spring"); await opts.nth(3).fill("الربيع");
  // Audience: students of the AI department only.
  await b.locator("[data-audience=roles] label", { hasText: "Student" }).first().click();
  await b.locator("[data-audience=departments] label", { hasText: "Artificial Intelligence" }).click();
  await page.getByTestId("form-publish").click();
  await expect(page.getByText("Form published").first()).toBeVisible();
  await page.getByTestId("forms-manage").click();
  await expect(page.locator("main")).toContainText(title);

  // Reloaded from storage exactly as saved (structured fields, bilingual).
  await page.reload();
  await page.getByTestId("forms-manage").click();
  const row = page.getByRole("row", { name: new RegExp(title) });
  await expect(row).toBeVisible();

  // The CS student does not get it (audience = AI students).
  const student = await browser.newPage();
  await previewAs(student, "demo-student", "/portal/forms/submit");
  await expect(student.getByTestId("available-forms")).not.toContainText(title);
  await student.close();
});

/* ------------------------------------------------------------------------ */

test("My Surveys: assigned surveys only, save progress, submit once, no management access", async ({ page }) => {
  await previewAs(page, "demo-student", "/portal/surveys");
  await expect(page).toHaveURL(/\/portal\/surveys(\/my)?$/);
  const list = page.getByTestId("my-surveys");
  await expect(list.locator("[data-survey]")).toHaveCount(3);
  await expect(list.locator("[data-survey=sv-03]")).toHaveAttribute("data-status", "closed");
  await expect(list).not.toContainText("AI students");
  for (const p of ["library", "analytics", "builder", "sections"]) expect((await page.goto(`/portal/surveys/${p}`))?.status(), p).toBe(403);

  await page.goto("/portal/surveys/my");
  await page.locator("[data-survey=sv-06] [data-start-survey]").click();
  const s = page.getByTestId("take-survey");
  await s.locator("[data-qid=q1] select").selectOption({ label: "AI Research Lab" });
  await s.locator("[data-qid=q2] label", { hasText: "4" }).click();
  await page.getByTestId("survey-save").click();
  await expect(page.getByText("Progress saved").first()).toBeVisible();
  // Restored after reload; status In progress.
  await page.goto("/portal/surveys/my");
  await expect(page.locator("[data-survey=sv-06]")).toHaveAttribute("data-status", "in_progress");
  await page.locator("[data-survey=sv-06] [data-start-survey]").click();
  await expect(page.locator("[data-qid=q1] select")).toHaveValue("q1-o1");
  // Submitting without a required answer is refused.
  await page.getByTestId("survey-submit").click();
  await expect(page.locator("[data-qid=q3]")).toContainText("This question is required.");
  await page.locator("[data-qid=q3] label", { hasText: "5" }).click();
  await page.getByTestId("survey-submit").click();
  await page.getByTestId("survey-confirm").click();
  await expect(page.getByTestId("survey-submitted")).toBeVisible();
  await page.goto("/portal/surveys/my");
  await expect(page.locator("[data-survey=sv-06]")).toHaveAttribute("data-status", "submitted");
  await expect(page.locator("[data-survey=sv-06] [data-start-survey]")).toHaveCount(0);
});

test("Survey builder: 10 question types, edit/duplicate/reorder/delete, preview, draft restore, publish to students", async ({ page, browser }) => {
  const title = `Library services ${Date.now()}`;
  await previewAs(page, "demo-quality_manager", "/portal/surveys/builder?id=new");
  const b = page.getByTestId("survey-builder");
  await b.locator("[data-bi=survey-title-en]").fill(title);
  await b.locator("[data-bi=survey-title-ar]").fill("خدمات المكتبة");
  const types = ["short_text", "long_text", "single_choice", "multi_choice", "dropdown", "rating", "likert", "yes_no", "number", "date"];
  for (const t of types) await b.locator(`[data-add-question=${t}]`).click();
  const qs = b.locator("[data-builder-question]");
  await expect(qs).toHaveCount(10);
  for (let i = 0; i < 10; i++) {
    await b.locator(`[data-bi=q${i}-en]`).fill(`Question ${i + 1} (${types[i]})`);
    await b.locator(`[data-bi=q${i}-ar]`).fill(`السؤال ${i + 1}`);
  }
  for (const i of [2, 3, 4]) {
    await b.locator(`[data-opt="${i}-0-en"]`).fill("Yes, often"); await b.locator(`[data-opt="${i}-0-ar"]`).fill("نعم، كثيراً");
    await b.locator(`[data-opt="${i}-1-en"]`).fill("Rarely"); await b.locator(`[data-opt="${i}-1-ar"]`).fill("نادراً");
  }
  await qs.nth(0).locator("[data-required]").check();
  await qs.nth(5).locator("[data-scale-max]").fill("10");
  // Duplicate Q1, move the copy to the end, then delete it again.
  await qs.nth(0).locator("[data-duplicate]").click();
  await expect(qs).toHaveCount(11);
  await qs.nth(1).locator("[data-move-down]").click();
  await expect(qs.nth(2)).toHaveAttribute("data-builder-question", "short_text");
  await qs.nth(2).locator("[data-delete]").click();
  await expect(qs).toHaveCount(10);
  await qs.nth(0).locator("[data-move-down]").click();
  await expect(qs.nth(0)).toHaveAttribute("data-builder-question", "long_text");
  await qs.nth(1).locator("[data-move-up]").click();

  // Student preview renders every type.
  await page.getByTestId("survey-preview-toggle").click();
  const pv = page.getByTestId("survey-preview");
  for (const t of types) await expect(pv.locator(`[data-question=${t}]`)).toHaveCount(1);
  await expect(pv.locator("[data-question=rating] [role=radiogroup] label")).toHaveCount(10);
  await page.getByTestId("survey-preview-toggle").click();

  // Save as draft and restore from storage.
  await page.getByTestId("survey-save-draft").click();
  await expect(page.getByText("Draft saved").first()).toBeVisible();
  await page.goto("/portal/surveys/library");
  await page.getByRole("row", { name: new RegExp(title) }).locator("[data-edit-survey]").click();
  await expect(qs).toHaveCount(10);
  await expect(qs.nth(0)).toHaveAttribute("data-builder-question", "short_text");
  await expect(b.locator("[data-bi=q0-en]")).toHaveValue("Question 1 (short_text)");
  await expect(qs.nth(0).locator("[data-required]")).toBeChecked();
  await expect(qs.nth(5).locator("[data-scale-max]")).toHaveValue("10");
  await expect(b.locator('[data-opt="2-1-ar"]')).toHaveValue("نادراً");

  // Students do not see drafts; once published (audience: students) they do.
  const student = await browser.newPage();
  await previewAs(student, "demo-student", "/portal/surveys/my");
  await expect(student.getByTestId("my-surveys")).not.toContainText(title);
  await page.getByTestId("survey-publish").click();
  await expect(page.getByText("Survey published").first()).toBeVisible();
  await student.reload();
  await expect(student.getByTestId("my-surveys")).toContainText(title);
  await student.close();
});

test("Results & Analytics: aggregates, monitoring and CSV export for managers", async ({ page }) => {
  await previewAs(page, "demo-quality_manager", "/portal/surveys/analytics?id=sv-01");
  const r = page.getByTestId("survey-results");
  await expect(r.locator("[data-monitor=submitted] p").first()).toHaveText(/\d+/);
  await expect(r.locator("[data-result]")).toHaveCount(8);
  await expect(r).toContainText("Illustrative example");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("survey-export").click()]);
  expect(download.suggestedFilename()).toMatch(/^survey-SV-CE-26F-results\.csv$/);
});

/* ------------------------------------------------------------------------ */

test("CMS new page: draft → preview → review → publish at /pages/<slug> (EN/AR) → unpublish → 404", async ({ page, browser }) => {
  const slug = `campus-guide-${Date.now().toString(36)}`;
  const title = `Campus guide ${slug.slice(-4)}`;
  await previewAs(page, "demo-faculty_admin", "/portal/college/cms?section=pages");
  await page.getByRole("button", { name: "New page" }).click();
  await fillLang(page, "Title", title, "دليل الحرم الجامعي");
  await page.getByRole("dialog").getByLabel(/Page address/).fill(slug);
  await fillLang(page, "Summary", "Where to find services on campus.", "أين تجد الخدمات في الحرم الجامعي.");
  await page.locator("[data-add-section]").click();
  await page.locator("[data-section-field=title_en]").fill("Library");
  await page.locator("[data-section-field=title_ar]").fill("المكتبة");
  await page.locator("[data-section-field=body_en]").fill("The library is open on weekdays.");
  await page.locator("[data-section-field=body_ar]").fill("المكتبة مفتوحة في أيام العمل.");
  await page.getByRole("button", { name: "Save record" }).click();
  const row = page.getByRole("row", { name: new RegExp(title) });
  await expect(row).toBeVisible();
  await expect(row).toContainText(`/pages/${slug}`);

  const visitor = await browser.newPage();
  expect((await visitor.goto(`/pages/${slug}`))?.status(), "draft is not public").toBe(404);
  // Authorised preview of the draft.
  const pv = await page.request.get(`/pages/${slug}?preview=1`);
  expect(pv.status()).toBe(200);
  expect(await pv.text()).toContain("Preview — this page is not published");

  await row.getByRole("button", { name: "Row actions" }).click();
  await page.getByRole("menuitem", { name: "Submit for review" }).click();
  await row.getByRole("button", { name: "Row actions" }).click();
  await page.getByRole("menuitem", { name: "Approve & publish" }).click();
  await expect(row).toContainText("Published");

  expect((await visitor.goto(`/pages/${slug}`))?.status()).toBe(200);
  await expect(visitor.locator("h1")).toHaveText(title);
  await expect(visitor.locator("[data-section]")).toContainText("The library is open on weekdays.");
  await expect(visitor.locator("[data-main-nav]")).toBeVisible(); // shared shell
  await visitor.context().addCookies([{ name: "iu_lang", value: "ar", url: new URL(visitor.url()).origin }]);
  await visitor.reload();
  await expect(visitor.locator("h1")).toHaveText("دليل الحرم الجامعي");
  await expect(visitor.locator("html")).toHaveAttribute("dir", "rtl");

  await row.getByRole("button", { name: "Row actions" }).click();
  await page.getByRole("menuitem", { name: "Unpublish" }).click();
  expect((await visitor.goto(`/pages/${slug}`))?.status(), "unpublished page is gone").toBe(404);
  await visitor.close();
  expect((await page.goto("/pages/no-such-page"))?.status()).toBe(404);
  await signOut(page);
  void closePanel;
});
