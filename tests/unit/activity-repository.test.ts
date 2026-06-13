import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { validateActivityInput } from "@/lib/activity-validation";
import { isAdminActivityRole } from "@/lib/server/admin-activity-auth";
import {
  activityFromActivityRow,
  activityInsertFromInput,
  activityUpdateFromInput,
  buildActivitySlug,
  deleteDraftAdminActivity,
  type ActivityRow,
} from "@/lib/server/activity-repository";

const validInput = {
  title: "Hội thảo Supabase CRUD",
  description: "Hoạt động được lưu bằng Server Actions.",
  organizationId: "org-youth-union",
  categoryId: "cat-community",
  startTime: "2026-07-01T08:00",
  mode: "offline" as const,
  status: "draft" as const,
  sourceUrl: "https://tdmu.edu.vn/source",
};

describe("activity input validation", () => {
  it("validates required fields, URLs, enums, and time order", () => {
    expect(validateActivityInput(validInput)).toEqual([]);

    expect(
      validateActivityInput({
        ...validInput,
        title: "",
        mode: "invalid" as typeof validInput.mode,
        sourceUrl: "not-a-url",
        endTime: "2026-06-30T08:00",
      }),
    ).toEqual([
      "Tiêu đề là bắt buộc.",
      "Hình thức hoạt động không hợp lệ.",
      "Source URL phải là liên kết http/https hợp lệ.",
      "Thời gian kết thúc phải sau thời gian bắt đầu.",
    ]);
  });
});

describe("activity repository mapping", () => {
  it("maps form input to insert/update rows without audit fields", () => {
    const insert = activityInsertFromInput(
      {
        ...validInput,
        summary: "  Tóm tắt  ",
        posterUrl: "",
        registrationUrl: "",
        status: "published",
      },
      "fixed",
    );

    expect(insert).toMatchObject({
      slug: "hoi-thao-supabase-crud-fixed",
      title: "Hội thảo Supabase CRUD",
      summary: "Tóm tắt",
      source_type: "manual",
      status: "published",
      poster_url: null,
      registration_url: null,
    });
    expect(insert).not.toHaveProperty("created_by");
    expect(insert).not.toHaveProperty("approved_by");

    const update = activityUpdateFromInput(validInput);

    expect(update).toMatchObject({
      start_time: "2026-07-01T08:00:00+07:00",
      end_time: null,
      registration_deadline: null,
    });
    expect(update).not.toHaveProperty("slug");
  });

  it("maps database rows back to the local activity contract", () => {
    expect(
      activityFromActivityRow({
        id: "activity-1",
        slug: "hoi-thao",
        title: "Hội thảo",
        summary: null,
        description: "Mô tả",
        organization_id: "org-1",
        category_id: "cat-1",
        faculty_id: null,
        start_time: "2026-07-01T01:00:00Z",
        end_time: null,
        registration_deadline: null,
        location: null,
        mode: "offline",
        registration_url: null,
        source_url: null,
        source_type: "manual",
        source_published_at: null,
        poster_url: null,
        status: "draft",
      }),
    ).toEqual({
      id: "activity-1",
      slug: "hoi-thao",
      title: "Hội thảo",
      summary: undefined,
      description: "Mô tả",
      organizationId: "org-1",
      categoryId: "cat-1",
      facultyId: undefined,
      tagIds: [],
      startTime: "2026-07-01T01:00:00Z",
      endTime: undefined,
      registrationDeadline: undefined,
      location: undefined,
      mode: "offline",
      registrationUrl: undefined,
      sourceUrl: undefined,
      sourceType: "manual",
      sourcePublishedAt: undefined,
      posterUrl: undefined,
      status: "draft",
    });
  });

  it("deletes production activities only when they are still draft rows", async () => {
    const row = makeActivityRow({ id: "activity-1", title: "Bản nháp có thể xóa" });
    const { builder, client } = makeDeleteClient({ data: row, error: null });

    const activity = await deleteDraftAdminActivity(client, "activity-1");

    expect(activity.id).toBe("activity-1");
    expect(builder.delete).toHaveBeenCalled();
    expect(builder.eq).toHaveBeenCalledWith("id", "activity-1");
    expect(builder.eq).toHaveBeenCalledWith("status", "draft");
    expect(builder.select).toHaveBeenCalled();
    expect(builder.maybeSingle).toHaveBeenCalled();
  });

  it("rejects delete when no safe draft row is returned", async () => {
    const { client } = makeDeleteClient({ data: null, error: null });

    await expect(deleteDraftAdminActivity(client, "activity-1")).rejects.toThrow(
      "Chỉ có thể xóa bản nháp",
    );
  });

  it("builds stable slugs and keeps student out of admin mutation roles", () => {
    expect(buildActivitySlug("Tập huấn kỹ năng số", "abc")).toBe("tap-huan-ky-nang-so-abc");
    expect(isAdminActivityRole("admin")).toBe(true);
    expect(isAdminActivityRole("organizer")).toBe(true);
    expect(isAdminActivityRole("student")).toBe(false);
  });
});

function makeActivityRow(overrides: Partial<ActivityRow> = {}): ActivityRow {
  return {
    id: "activity-1",
    slug: "ban-nhap",
    title: "Bản nháp",
    summary: null,
    description: "Mô tả",
    organization_id: "org-1",
    category_id: "cat-1",
    faculty_id: null,
    start_time: "2026-07-01T01:00:00Z",
    end_time: null,
    registration_deadline: null,
    location: null,
    mode: "offline",
    registration_url: null,
    source_url: null,
    source_type: "manual",
    source_published_at: null,
    poster_url: null,
    status: "draft",
    ...overrides,
  };
}

function makeDeleteClient(result: { data: ActivityRow | null; error: { message: string } | null }) {
  const builder = {
    delete: vi.fn(),
    eq: vi.fn(),
    select: vi.fn(),
    maybeSingle: vi.fn(async () => result),
  };

  builder.delete.mockReturnValue(builder);
  builder.eq.mockReturnValue(builder);
  builder.select.mockReturnValue(builder);

  const client = {
    from: vi.fn(() => builder),
  } as unknown as SupabaseClient;

  return { builder, client };
}
