import { expect, test } from "@playwright/test";
import { seedDemoActivities } from "./demo-helpers";

test.beforeEach(async ({ page }) => {
  await seedDemoActivities(page);
  await page.goto("/");
});

test("public feed filters and opens detail page", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("link", { name: /Ngày hội Sinh viên TDMU 2026/ })).toBeVisible();

  const isDesktop = await page.evaluate(() => window.innerWidth >= 1024);

  if (isDesktop) {
    await expect(page.getByRole("button", { name: "Tình nguyện", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Nghiên cứu" })).toHaveCount(0);
    await expect(page.getByLabel("Đơn vị tổ chức")).toBeVisible();
    await expect(page.getByLabel("Khoa / Viện liên quan")).toHaveCount(0);

    await page.getByLabel("Đơn vị tổ chức").selectOption("org-it-faculty");
    await expect(page.getByRole("link", { name: /Workshop AI cho sinh viên IT/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Ngày hội Sinh viên TDMU 2026/ })).toHaveCount(0);
    await page.getByLabel("Đơn vị tổ chức").selectOption("all");

    await page.getByRole("button", { name: "Tình nguyện", exact: true }).click();
    await expect(page.getByRole("link", { name: /Chiến dịch Chủ nhật xanh/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Ngày hội Sinh viên TDMU 2026/ })).toHaveCount(0);

    await page.getByRole("button", { name: "Tất cả hoạt động" }).click();
  } else {
    await expect(page.getByRole("button", { name: "Nghiên cứu" })).toHaveCount(0);
  }

  if (isDesktop) {
    await expect(page.getByRole("link", { name: /Workshop AI cho sinh viên IT/ })).toBeVisible();
    await page.goto("/activities/workshop-ai-cho-sinh-vien-it");
  } else {
    await page.goto("/activities/workshop-ai-cho-sinh-vien-it");
  }

  await expect(page.getByRole("heading", { name: "Workshop AI cho sinh viên IT" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Mở link đăng ký/ })).toBeVisible();
  await expect(page.getByText(/Workshop dành cho sinh viên/)).toBeVisible();
});

test("public feed shows empty state and can clear filters", async ({ page }) => {
  await page.goto("/");

  const isDesktop = await page.evaluate(() => window.innerWidth >= 1024);

  if (isDesktop) {
    await page.getByLabel("Tìm kiếm").fill("khong co hoat dong nay");
    await expect(page.getByRole("heading", { name: "Không tìm thấy hoạt động phù hợp" })).toBeVisible();

    await page.getByRole("button", { name: "Xóa bộ lọc" }).first().click();
    await expect(page.getByRole("link", { name: /Ngày hội Sinh viên TDMU 2026/ })).toBeVisible();
  } else {
    await page.getByRole("button", { name: "Bộ lọc" }).click();
    const drawerSearch = page.locator(".fixed input#activity-search");
    await expect(drawerSearch).toBeVisible();
    await drawerSearch.fill("khong co hoat dong nay");
    await page.getByRole("button", { name: "Đóng bộ lọc" }).click();
    await expect(page.getByRole("heading", { name: "Không tìm thấy hoạt động phù hợp" })).toBeVisible();

    await page.getByRole("button", { name: "Xóa bộ lọc" }).first().click();
    await expect(page.getByRole("link", { name: /Ngày hội Sinh viên TDMU 2026/ })).toBeVisible();
  }
});

test("public user cannot save activities", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Lưu hoạt động" }).first().click();

  await expect(page).toHaveURL(/\/login\?next=/);
  await expect(page.locator("h1", { hasText: "Đăng nhập" })).toBeVisible();
});

test("mock student session can save and view local demo saved activities", async ({ page }) => {
  await page.evaluate(() => {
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
  await page.reload();

  await expect(page.getByRole("link", { name: "Đã lưu" })).toBeVisible();
  await page.getByRole("button", { name: "Lưu hoạt động" }).first().click();
  await expect(page.getByRole("button", { name: "Bỏ lưu hoạt động" }).first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.getByRole("link", { name: "Đã lưu" }).click();
  await expect(page.getByRole("heading", { name: "Hoạt động đã lưu" })).toBeVisible();
  await expect(page.getByText("Danh sách hoạt động bạn đã lưu để xem lại sau.", { exact: true })).toBeVisible();
  await expect(page.locator("article")).toHaveCount(1);
});

test("student auth is Google-only and environment-aware", async ({ page }) => {
  await page.goto("/register");

  await expect(page.locator("h1", { hasText: "Đăng nhập sinh viên bằng Google" })).toBeVisible();
  await expect(page.getByText("@student.tdmu.edu.vn", { exact: true })).toBeVisible();

  const googleLoginButton = page.getByRole("button", { name: "Đăng nhập với Google" });
  await expect(googleLoginButton).toBeVisible();

  if (await googleLoginButton.isEnabled()) {
    await expect(googleLoginButton).toBeEnabled();
    await expect(page.getByText(/Đăng nhập đang tạm thời không khả dụng/)).toHaveCount(0);
  } else {
    await expect(googleLoginButton).toBeDisabled();
    await expect(page.getByText(/Đăng nhập đang tạm thời không khả dụng/)).toBeVisible();
  }

  await expect(page.getByLabel("Email sinh vien")).toHaveCount(0);
  await expect(page.getByLabel("Mật khẩu demo")).toHaveCount(0);

  await page.goto("/login?auth_error=invalid_student_email");
  await expect(
    page.getByText("Chỉ Google account có email kết thúc bằng @student.tdmu.edu.vn được đăng nhập sinh viên.", {
      exact: true,
    }),
  ).toBeVisible();
});

test("admin page blocks public and student sessions from CRUD controls", async ({ page }) => {
  await page.goto("/admin");

  await expect(page.getByRole("heading", { name: "Cần đăng nhập admin/organizer" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Tạo hoạt động/ })).toHaveCount(0);

  await page.evaluate(() => {
    window.localStorage.setItem(
      "tdmu.session.v1",
      JSON.stringify({
        id: "student-demo",
        email: "2250001@student.tdmu.edu.vn",
        name: "Student Demo",
        role: "student",
      }),
    );
  });
  await page.goto("/admin");

  await expect(page.getByRole("heading", { name: "Cần đăng nhập admin/organizer" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Tạo hoạt động/ })).toHaveCount(0);
});

test("local admin dashboard labels the demo fallback path", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /admin demo/i }).click();

  await expect(page.getByRole("heading", { name: "Quản trị hoạt động" })).toBeVisible();
  await expect(page.getByText("Bản dùng thử").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cần xử lý hạn đăng ký" })).toBeVisible();
  await expect(page.getByText(/Gỡ khỏi bảng tin/).first()).toBeVisible();
});

test("admin can delete a local demo draft activity", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /admin demo/i }).click();

  await expect(page.getByRole("heading", { name: "Quản trị hoạt động" })).toBeVisible();
  await expect(page.getByText("Bản nháp hội thảo doanh nghiệp")).toBeVisible();
  await expect(page.getByRole("button", { name: /Xóa bản nháp Ngày hội Sinh viên TDMU 2026/ })).toHaveCount(0);

  page.once("dialog", async (dialog) => {
    expect(dialog.message()).toContain("Bản nháp hội thảo doanh nghiệp");
    await dialog.accept();
  });

  await page.getByRole("button", { name: "Xóa bản nháp Bản nháp hội thảo doanh nghiệp" }).click();

  await expect(page.getByText("Đã xóa bản nháp.")).toBeVisible();
  await expect(page.getByText("Bản nháp hội thảo doanh nghiệp")).toHaveCount(0);
});

test("admin can hide a demo category from the public filter", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /admin demo/i }).click();

  await page.getByRole("link", { name: /Bộ lọc/ }).click();
  await expect(page.getByRole("heading", { name: "Quản lý bộ lọc" })).toBeVisible();

  const categoryRow = page.locator('input[value="Tình nguyện"]').locator("xpath=ancestor::article[1]");
  await categoryRow.getByRole("button", { name: "Ẩn khỏi bộ lọc" }).click();
  await categoryRow.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(categoryRow.getByText("Đã cập nhật chủ đề demo local.")).toBeVisible();

  await page.goto("/");

  const isDesktop = await page.evaluate(() => window.innerWidth >= 1024);

  if (!isDesktop) {
    await page.getByRole("button", { name: "Bộ lọc" }).click();
  }

  await expect(page.getByRole("button", { name: "Tất cả hoạt động" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Tình nguyện", exact: true })).toHaveCount(0);
});

test("admin can add a fanpage link and students can find it", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /admin demo/i }).click();

  await page.getByRole("main").getByRole("link", { name: /^Fanpage chính thức$/ }).click();
  await expect(page.getByRole("heading", { name: "Quản lý fanpage" })).toBeVisible();

  const createPanel = page.getByRole("heading", { name: "Thêm fanpage mới" }).locator("xpath=ancestor::section[1]");
  await createPanel.getByLabel("Tên fanpage").fill("Tuổi trẻ Viện Kỹ thuật Công nghệ");
  await createPanel.getByLabel("Slug").fill("tuoi-tre-vien-ky-thuat-cong-nghe");
  await createPanel.getByLabel("Loại").selectOption("youth_union");
  await createPanel.getByLabel("Liên kết đơn vị trong bộ lọc").selectOption("org-it-faculty");
  await createPanel.getByLabel("Link fanpage").fill("https://www.facebook.com/tdmu.it.demo");
  await createPanel.getByLabel("Avatar fanpage").fill("/tdmu-logo.svg");
  await createPanel.getByRole("button", { name: "Tạo fanpage" }).click();
  await expect(page.getByText("Đã tạo fanpage demo local.")).toBeVisible();

  await page.goto("/fanpages");
  await expect(page.getByRole("heading", { name: "Danh sách fanpage TDMU" })).toBeVisible();
  await expect(page.getByText("Tuổi trẻ Viện Kỹ thuật Công nghệ")).toBeVisible();

  await page.getByLabel("Tìm fanpage").fill("tuoi tre vien ky thuat");
  await page.getByLabel("Lọc loại fanpage").selectOption("youth_union");
  await expect(page.getByText("Tuổi trẻ Viện Kỹ thuật Công nghệ")).toBeVisible();
  await expect(page.getByRole("link", { name: "Mở fanpage" })).toHaveAttribute(
    "href",
    "https://www.facebook.com/tdmu.it.demo",
  );
});

test("admin can create a published activity that appears in public feed", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /admin demo/i }).click();

  await expect(page.getByRole("heading", { name: "Quản trị hoạt động" })).toBeVisible();
  await page.getByRole("link", { name: /Tạo hoạt động/ }).click();

  await page.getByLabel("Tiêu đề").fill("Ngày hội Phase 2 từ admin");
  await page.getByLabel("Bắt đầu").fill("2026-06-30T08:00");
  await page.getByLabel("Mô tả").fill("Hoạt động được tạo thủ công từ admin dashboard local.");
  await page.getByLabel("Source URL").fill("https://tdmu.edu.vn/phase-2-demo");
  await page.getByLabel("Trạng thái").selectOption("published");
  await page.getByRole("button", { name: /Lưu hoạt động/ }).click();

  await expect(page.getByRole("heading", { name: "Quản trị hoạt động" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Ngày hội Phase 2 từ admin/ })).toBeVisible();
});

test("admin activity form has Ngày đăng nguồn field and can be left blank", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /admin demo/i }).click();

  await page.getByRole("link", { name: /Tạo hoạt động/ }).click();

  // Field phải tồn tại trong form
  await expect(page.locator("#activity-source-published-at")).toBeVisible();

  // Để trống và lưu thành công
  await page.getByLabel("Tiêu đề").fill("Hoạt động không có ngày nguồn");
  await page.getByLabel("Bắt đầu").fill("2026-07-01T08:00");
  await page.getByLabel("Mô tả").fill("Test ngày đăng nguồn trống.");
  await page.getByLabel("Trạng thái").selectOption("published");
  await page.getByRole("button", { name: /Lưu hoạt động/ }).click();

  await expect(page.getByRole("heading", { name: "Quản trị hoạt động" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Hoạt động không có ngày nguồn/ })).toBeVisible();
});
