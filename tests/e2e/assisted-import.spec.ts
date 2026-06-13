import { expect, test } from "@playwright/test";
import { seedDemoActivities } from "./demo-helpers";

test.beforeEach(async ({ page }) => {
  await seedDemoActivities(page);
  await page.goto("/");
  await page.evaluate(() => window.localStorage.clear());
  await seedDemoActivities(page);
  await page.reload({ waitUntil: "domcontentloaded" });
});

test("admin can assisted-import pasted content as draft before publishing", async ({ page }) => {
  const importedTitle = "Hội thảo Demo Assisted Import";

  await page.goto("/login");
  await page.getByRole("button", { name: /admin demo/i }).click();

  await expect(page).toHaveURL(/\/admin$/);
  await page.locator('a[href="/admin/imports/new"]').click();

  await page.locator("#import-raw-text").fill(`
    ${importedTitle}
    Thời gian: ngày 05/08/2026, 08:00 - 11:30
    Địa điểm: Hội trường 3
    Hạn đăng ký: 04/08/2026 20:00
    Link đăng ký: https://forms.gle/phase3import
    Nội dung được ban tổ chức đăng tải trên fanpage.
  `);
  await page.locator("#import-source-url").fill("https://www.facebook.com/tdmu.demo/posts/phase-3-import");
  await page.getByTestId("analyze-import").click();

  await expect(page.locator("#import-title")).toHaveValue(importedTitle);
  await expect(page.locator("#import-start")).toHaveValue("2026-08-05T08:00");
  await expect(page.locator("#import-end")).toHaveValue("2026-08-05T11:30");
  await expect(page.locator("#import-reviewed-source-url")).toHaveValue(
    "https://www.facebook.com/tdmu.demo/posts/phase-3-import",
  );
  await expect(page.locator("#import-registration-url")).toHaveValue("https://forms.gle/phase3import");
  await expect(page.locator("#import-summary")).not.toHaveValue(/Link đăng ký/);
  await expect(page.locator("#import-description")).not.toContainText("Link đăng ký");

  await page.locator("#import-summary").fill("Ban nhap assisted import da duoc admin review.");
  await page.getByTestId("save-import-draft").click();

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText(/Demo Assisted Import/)).toBeVisible();
  const importedRow = page
    .getByText(/Demo Assisted Import/)
    .locator("xpath=ancestor::div[contains(@class, 'md:grid-cols')][1]");
  await expect(importedRow.getByText("Nháp")).toBeVisible();
  await importedRow.getByRole("button", { name: "Publish" }).click();
  await expect(importedRow.getByText("Đã xuất bản")).toBeVisible();

  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("link", { name: /Demo Assisted Import/ })).toBeVisible();
});

test("admin can screen a pasted batch and must publish later from dashboard", async ({ page }) => {
  const importedTitle = "Hội thảo Batch Screening";
  const rawOnlyText = "RAW_PRIVATE_BATCH_TEXT_SHOULD_NOT_BE_PUBLIC";

  await page.goto("/login");
  await page.getByRole("button", { name: /admin demo/i }).click();
  await page.locator('a[href="/admin/imports/new"]').click();

  await page.locator("#import-raw-text").fill(`
    Source: https://www.facebook.com/tdmu.demo/posts/batch-screening
    ${importedTitle}
    Thời gian: ngày 20/07/2026, 08:00 - 10:00
    Địa điểm: Hội trường 1
    Link đăng ký: https://forms.gle/importpublish
    Nội dung đã được admin kiểm tra và có thể lưu chờ duyệt.
    ${rawOnlyText}
    ---
    Chúc mừng sinh viên đạt giải. Album ảnh cập nhật sau.
  `);
  await page.getByTestId("analyze-import").click();
  await expect(page.getByText("2 ứng viên")).toBeVisible();
  await expect(page.getByTestId("save-import-published")).toHaveCount(0);

  await page.locator("#import-summary").fill("Nội dung import batch đã được review.");
  await page.locator("#import-description").fill("Mô tả public đã được admin review, không dùng raw text.");
  await page.getByTestId("save-import-pending").click();

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText(importedTitle)).toBeVisible();
  const importedRow = page
    .getByText(importedTitle)
    .locator("xpath=ancestor::div[contains(@class, 'md:grid-cols')][1]");
  await expect(importedRow.getByText("Chờ duyệt")).toBeVisible();

  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("link", { name: new RegExp(importedTitle) })).toHaveCount(0);
  await expect(page.getByText(rawOnlyText)).toHaveCount(0);

  await page.goto("/admin");
  await importedRow.getByRole("button", { name: "Publish" }).click();
  await expect(importedRow.getByText("Đã xuất bản")).toBeVisible();

  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("link", { name: new RegExp(importedTitle) })).toBeVisible();
  await expect(page.getByText(rawOnlyText)).toHaveCount(0);
});
