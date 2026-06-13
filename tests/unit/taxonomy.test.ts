import { describe, expect, it } from "vitest";
import {
  buildSlugFromName,
  getOrganizationTypeLabel,
  normalizeSlug,
  normalizeSlugInput,
} from "@/lib/taxonomy";
import {
  listOrganizations,
  validateActivityCategoryInput,
  validateOrganizationInput,
} from "@/lib/server/taxonomy-repository";

describe("organization taxonomy helpers", () => {
  it("builds stable Vietnamese slugs for editable organization names", () => {
    expect(buildSlugFromName("CLB Truyền thông TDMU")).toBe("clb-truyen-thong-tdmu");
    expect(normalizeSlug("  Đoàn - Viện Kỹ thuật Công nghệ  ")).toBe("doan-vien-ky-thuat-cong-nghe");
  });

  it("labels all first-class organization types used by the public filter", () => {
    expect(getOrganizationTypeLabel("youth_union")).toBe("Đoàn");
    expect(getOrganizationTypeLabel("association")).toBe("Hội / Liên chi hội");
    expect(getOrganizationTypeLabel("club")).toBe("Câu lạc bộ");
  });

  it("validates editable activity category filter names and slugs", () => {
    expect(
      validateActivityCategoryInput({
        name: "Học thuật & Nghiên cứu",
        slug: "hoc-thuat-nghien-cuu",
        isActive: true,
      }),
    ).toEqual([]);
    expect(
      validateActivityCategoryInput({
        name: "",
        slug: "",
        isActive: true,
      }),
    ).toEqual(["Tên chủ đề là bắt buộc.", "Slug chủ đề là bắt buộc."]);
  });

  it("validates optional fanpage and avatar URLs for organizations", () => {
    expect(
      validateOrganizationInput({
        name: "CLB Truyen thong",
        slug: "clb-truyen-thong",
        type: "club",
        fanpageUrl: "https://www.facebook.com/clb",
        avatarUrl: "/avatars/clb.png",
        isActive: true,
      }),
    ).toEqual([]);
    expect(
      validateOrganizationInput({
        name: "CLB Truyen thong",
        slug: "clb-truyen-thong",
        type: "club",
        fanpageUrl: "facebook.com/clb",
        avatarUrl: "avatar.png",
        isActive: true,
      }),
    ).toEqual([
      "Link fanpage phai la URL http/https hop le.",
      "Avatar fanpage phai la URL http/https hoac duong dan bat dau bang /.",
    ]);
  });

  it("still loads organizations when fanpage columns are not migrated yet", async () => {
    const client = createOrganizationClientMock([
      {
        data: [
          {
            id: "org-1",
            slug: "real-unit",
            name: "Don vi that",
            type: "club",
            faculty_id: null,
            is_active: true,
          },
        ],
        error: null,
      },
      {
        data: null,
        error: {
          message: "Could not find the 'fanpage_url' column of 'organizations' in the schema cache",
        },
      },
    ]);

    await expect(listOrganizations(client, { activeOnly: true })).resolves.toEqual([
      {
        id: "org-1",
        slug: "real-unit",
        name: "Don vi that",
        type: "club",
        facultyId: undefined,
        fanpageUrl: undefined,
        avatarUrl: undefined,
        isActive: true,
      },
    ]);
  });
});

type QueryResponse = {
  data: unknown;
  error: { message: string } | null;
};

function createOrganizationClientMock(responses: QueryResponse[]) {
  const nextResponse = () => {
    const response = responses.shift();

    if (!response) {
      throw new Error("Unexpected Supabase query");
    }

    return response;
  };

  return {
    from() {
      const query = {
        select() {
          return query;
        },
        order() {
          return query;
        },
        eq() {
          return query;
        },
        in() {
          return query;
        },
        then(resolve: (response: QueryResponse) => void) {
          resolve(nextResponse());
        },
      };

      return query;
    },
  } as never;
}

describe("normalizeSlugInput (form input handler)", () => {
  it("preserves hyphen mid-input so kebab-case can be typed character-by-character", () => {
    // User is partway through typing "vien-ky-thuat-cong-nghe"
    expect(normalizeSlugInput("vien-")).toBe("vien-");
    expect(normalizeSlugInput("vien-ky-")).toBe("vien-ky-");
    expect(normalizeSlugInput("vien-ky-thuat-cong-nghe")).toBe("vien-ky-thuat-cong-nghe");
  });

  it("strips Vietnamese diacritics and uppercasing just like buildSlugFromName", () => {
    expect(normalizeSlugInput("Viện Kỹ thuật")).toBe("vien-ky-thuat");
    expect(normalizeSlugInput("CLB-Tình-Nguyện")).toBe("clb-tinh-nguyen");
  });

  it("collapses consecutive non-slug chars into a single hyphen", () => {
    expect(normalizeSlugInput("hoc  thuat")).toBe("hoc-thuat");
    expect(normalizeSlugInput("hoi---sinh-vien")).toBe("hoi---sinh-vien"); // user mid-typing; trailing/extra hyphens allowed live
  });

  it("strips leading hyphens but not trailing (allows mid-type state)", () => {
    expect(normalizeSlugInput("-clb-truyen-thong")).toBe("clb-truyen-thong");
    expect(normalizeSlugInput("clb-truyen-thong-")).toBe("clb-truyen-thong-");
  });

  it("result from completed input matches buildSlugFromName after trim", () => {
    const name = "Viện Kỹ thuật Công nghệ";
    const finalSlug = normalizeSlugInput(name);
    expect(finalSlug).toBe(buildSlugFromName(name));
  });
});
