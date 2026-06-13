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

const pngPixel = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

test.beforeEach(async ({ page }) => {
  await seedDemoActivities(page);
  await page.goto("/");
});

test("anon does not see the personal evidence panel", async ({ page }) => {
  await page.goto(`/activities/${TALKSHOW_SLUG}`);

  await expect(page.getByRole("heading", { name: "Minh chứng cá nhân" })).toHaveCount(0);
});

test("demo student uploads, views in list, and deletes personal evidence", async ({ page }) => {
  await setDemoStudentSession(page);
  await page.goto(`/activities/${TALKSHOW_SLUG}`);

  await expect(page.getByRole("heading", { name: "Minh chứng cá nhân" })).toBeVisible();
  await expect(page.getByText("Chưa có minh chứng cá nhân.")).toBeVisible();

  await page.setInputFiles('input[type="file"]', {
    name: "proof.png",
    mimeType: "image/png",
    buffer: pngPixel,
  });

  await expect(page.getByText("proof.png")).toBeVisible();
  await expect(page.getByText("0/1")).toHaveCount(0);
  await expect(page.getByText("1/1")).toBeVisible();

  await expect(page.getByText("Đang chờ review")).toHaveCount(0);
  await expect(page.getByText("Đã chấp nhận để đối chiếu")).toHaveCount(0);
  await expect(page.getByText("Bị từ chối khi đối chiếu")).toHaveCount(0);
  await expect(page.getByText("Điểm tham khảo")).toHaveCount(0);
  await expect(page.getByText("Note noi bo khong hien cho student")).toHaveCount(0);

  await page.getByRole("button", { name: "Xóa minh chứng" }).click();
  await expect(page.getByText("Chưa có minh chứng cá nhân.")).toBeVisible();
});

test("demo student cannot upload an unsupported file type", async ({ page }) => {
  await setDemoStudentSession(page);
  await page.goto(`/activities/${TALKSHOW_SLUG}`);

  await expect(page.getByRole("heading", { name: "Minh chứng cá nhân" })).toBeVisible();
  await page.setInputFiles('input[type="file"]', {
    name: "clip.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.from([0, 0, 0, 1]),
  });

  await expect(page.getByText(/Không hỗ trợ video|JPEG, PNG, WebP/)).toBeVisible();
});
