import { expect, test } from "@playwright/test";
import { seedDemoActivities } from "./demo-helpers";

const TALKSHOW_SLUG = "talkshow-cv-va-phong-van";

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

function setDemoAdminSession(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    window.localStorage.setItem(
      "tdmu.session.v1",
      JSON.stringify({
        id: "dev-admin",
        email: "admin.dev@tdmu.local",
        name: "Admin Dev",
        role: "admin",
      }),
    );
  });
}

const pngPixel = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

test.beforeEach(async ({ page }) => {
  await seedDemoActivities(page);
  await page.goto("/");
});

test("demo admin reviews evidence and student sees safe status only", async ({ page }) => {
  test.setTimeout(45_000);

  await setDemoStudentSession(page);
  await page.goto(`/activities/${TALKSHOW_SLUG}`);

  await page.setInputFiles('input[type="file"]', {
    name: "review-proof.png",
    mimeType: "image/png",
    buffer: pngPixel,
  });

  await expect(page.getByText("review-proof.png")).toBeVisible();

  await setDemoAdminSession(page);
  await page.goto("/admin/evidence");

  await expect(page.getByRole("heading", { name: "Review minh chứng tham gia" })).toBeVisible();
  await expect(page.getByText("review-proof.png")).toBeVisible();

  const reviewCard = page.getByRole("article").filter({ hasText: "review-proof.png" });
  await reviewCard.getByLabel("Trạng thái review").selectOption("accepted");
  await reviewCard.getByPlaceholder("Chỉ reviewer thấy ghi chú này").fill("Note noi bo khong hien cho student");
  await reviewCard.getByRole("button", { name: "Lưu review" }).click();

  await expect(reviewCard.getByText("Đã chấp nhận để đối chiếu").first()).toBeVisible();
  expect(await page.getByText("Điểm tham khảo").count()).toBe(0);

  await setDemoStudentSession(page);
  await page.goto(`/activities/${TALKSHOW_SLUG}`);

  await expect(page.getByText("review-proof.png")).toBeVisible();
  expect(await page.getByText("Đang chờ review").count()).toBe(0);
  expect(await page.getByText("Đã chấp nhận để đối chiếu").count()).toBe(0);
  expect(await page.getByText("Bị từ chối khi đối chiếu").count()).toBe(0);
  expect(await page.getByText("Điểm tham khảo").count()).toBe(0);
  expect(await page.getByText("Note noi bo khong hien cho student").count()).toBe(0);
});

test("demo student cannot access reviewer page", async ({ page }) => {
  await setDemoStudentSession(page);
  await page.goto("/admin/evidence");

  await expect(page.getByRole("heading", { name: /admin\/organizer/i })).toBeVisible();
  await expect(page.getByText("Review minh chứng tham gia")).toHaveCount(0);
});
