import { describe, expect, it } from "vitest";
import { activities } from "@/data/activities";
import { activityFromForm, mergeActivities, validateActivityInput } from "@/lib/activity-store";
import { validateImportedActivitySaveInput } from "@/lib/import-activity-guard";
import {
  STUDENT_EMAIL_DOMAIN,
  canRegisterStudent,
  createStudentUser,
  getStudentEmailValidationMessage,
} from "@/lib/auth";
import { filterActivities, DEFAULT_FILTERS } from "@/lib/activity-filters";

describe("auth foundation", () => {
  it("allows only TDMU student email registration", () => {
    expect(canRegisterStudent("2250001@student.tdmu.edu.vn")).toBe(true);
    expect(canRegisterStudent("student@gmail.com")).toBe(false);
    expect(canRegisterStudent("admin@tdmu.edu.vn")).toBe(false);
    expect(getStudentEmailValidationMessage("student@gmail.com")).toBe(
      `Chỉ email sinh viên dạng ${STUDENT_EMAIL_DOMAIN} được đăng ký tài khoản sinh viên.`,
    );
  });

  it("creates only student users from public registration", () => {
    const user = createStudentUser("2250001@student.tdmu.edu.vn", "secret1", "Sinh viên");

    expect(user.role).toBe("student");
    expect(() => createStudentUser("admin@tdmu.edu.vn", "secret1")).toThrow();
  });
});

describe("admin manual posting", () => {
  const validInput = {
    title: "Ngày hội thử nghiệm Phase 2",
    description: "Hoạt động tạo từ form admin local.",
    organizationId: "org-youth-union",
    categoryId: "cat-community",
    startTime: "2026-06-30T08:00",
    mode: "offline" as const,
    status: "published" as const,
    sourceUrl: "https://tdmu.edu.vn/demo",
  };

  it("validates required admin form fields and urls", () => {
    expect(validateActivityInput(validInput)).toEqual([]);
    expect(
      validateActivityInput({
        ...validInput,
        title: "",
        sourceUrl: "not-a-url",
      }),
    ).toEqual(["Tiêu đề là bắt buộc.", "Source URL phải là liên kết http/https hợp lệ."]);
  });

  it("shows only published local admin activities in the public feed", () => {
    const published = activityFromForm(validInput);
    const draft = activityFromForm({
      ...validInput,
      title: "Bản nháp Phase 2",
      status: "draft",
    });

    const merged = mergeActivities(activities, [published, draft]);
    const publicActivities = filterActivities(merged, DEFAULT_FILTERS);

    expect(publicActivities.map((activity) => activity.title)).toContain("Ngày hội thử nghiệm Phase 2");
    expect(publicActivities.map((activity) => activity.title)).not.toContain("Bản nháp Phase 2");
  });

  it("allows imported activities to be converted only as draft or pending", () => {
    expect(validateImportedActivitySaveInput({ ...validInput, status: "draft" })).toEqual([]);
    expect(validateImportedActivitySaveInput({ ...validInput, status: "pending" })).toEqual([]);
    expect(validateImportedActivitySaveInput({ ...validInput, status: "published" })).toEqual([
      "Import chỉ được lưu thành bản nháp hoặc chờ duyệt; hãy publish thủ công từ dashboard sau khi review.",
    ]);
    expect(validateImportedActivitySaveInput({ ...validInput, status: "expired" })).toEqual([
      "Import chỉ được lưu thành bản nháp hoặc chờ duyệt; hãy publish thủ công từ dashboard sau khi review.",
    ]);
  });
});
