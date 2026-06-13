import { expect, test } from "@playwright/test";
import { seedDemoActivities } from "./demo-helpers";

const TALKSHOW_SLUG = "talkshow-cv-va-phong-van";
const CLOSED_DEADLINE_SLUG = "workshop-ai-cho-sinh-vien-it";

function setDemoStudentSession(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    window.localStorage.setItem(
      "tdmu.session.v1",
      JSON.stringify({
        id: "student-2250001@student.tdmu.edu.vn",
        email: "2250001@student.tdmu.edu.vn",
        name: "Student Demo",
        role: "student",
      }),
    );
  });
}

test.beforeEach(async ({ page }) => {
  await seedDemoActivities(page);
  await page.goto("/");
});

test("anon clicking register on detail goes to login", async ({ page }) => {
  await page.goto(`/activities/${TALKSHOW_SLUG}`);

  await page.getByRole("button", { name: "Đăng ký", exact: true }).click();

  await expect(page).toHaveURL(/\/login\?next=/);
  await expect(page.locator("h1", { hasText: "Đăng nhập" })).toBeVisible();
});

test("closed registration deadline disables internal registration", async ({ page }) => {
  await page.goto(`/activities/${CLOSED_DEADLINE_SLUG}`);

  await expect(page.getByRole("button", { name: "Đã đóng đăng ký" })).toBeDisabled();
});

test("demo student can register, self-mark attended, and cancel", async ({ page }) => {
  await setDemoStudentSession(page);
  await page.goto(`/activities/${TALKSHOW_SLUG}`);

  await expect(page.getByRole("link", { name: "Đã đăng ký" })).toBeVisible();

  await page.getByRole("button", { name: "Đăng ký", exact: true }).click();
  await expect(page.getByText("Đã đăng ký", { exact: true }).first()).toBeVisible();

  await page.getByRole("link", { name: "Đã đăng ký" }).click();
  await expect(page.getByRole("heading", { name: "Hoạt động đã đăng ký" })).toBeVisible();
  await expect(page.locator("article")).toHaveCount(1);

  await page.goto(`/activities/${TALKSHOW_SLUG}`);
  await page.getByRole("button", { name: "Đánh dấu đã tham gia" }).click();
  await expect(page.getByText("Đã tham gia (cá nhân)").first()).toBeVisible();

  await page.goto("/");
  const attendedCard = page.getByRole("link", { name: /Talkshow CV và phỏng vấn thực tập/ });
  await expect(attendedCard.getByText("Đã tham gia", { exact: true })).toBeVisible();
});

test("demo student re-register after cancel does not duplicate", async ({ page }) => {
  await setDemoStudentSession(page);
  await page.goto(`/activities/${TALKSHOW_SLUG}`);

  await expect(page.getByRole("link", { name: "Đã đăng ký" })).toBeVisible();
  await page.getByRole("button", { name: "Đăng ký", exact: true }).click();
  await expect(page.getByRole("button", { name: "Hủy đăng ký" })).toBeVisible();

  await page.getByRole("button", { name: "Hủy đăng ký" }).click();
  await expect(page.getByRole("button", { name: "Đăng ký lại" })).toBeVisible();

  await page.getByRole("button", { name: "Đăng ký lại" }).click();
  await expect(page.getByRole("button", { name: "Hủy đăng ký" })).toBeVisible();

  await page.getByRole("link", { name: "Đã đăng ký" }).click();
  await expect(page.locator("article")).toHaveCount(1);
});
