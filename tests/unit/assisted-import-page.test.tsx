import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AssistedImportPage } from "@/components/admin/assisted-import-page";
import type { AdminActivityFormProductionData } from "@/lib/server/admin-activity-loader";
import type { TaxonomyData } from "@/lib/server/taxonomy-repository";

const mocks = vi.hoisted(() => ({
  createImportedAdminActivityAction: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  saveActivity: vi.fn(),
  saveSourceImport: vi.fn(),
  isDemoModeAllowed: vi.fn(),
}));

vi.mock("@/app/admin/actions", () => ({
  createImportedAdminActivityAction: mocks.createImportedAdminActivityAction,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
  usePathname: () => "/admin/imports/new",
}));

vi.mock("@/lib/demo-mode", () => ({
  isDemoModeAllowed: mocks.isDemoModeAllowed,
}));

vi.mock("@/lib/activity-store", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    validateActivityInput: () => [],
  };
});

vi.mock("@/components/providers/app-data-provider", () => ({
  useAppData: () => ({
    categories: [{ id: "cat-demo", name: "Demo Cat" }],
    organizations: [{ id: "org-demo", name: "Demo Org" }],
    saveActivity: mocks.saveActivity.mockReturnValue({ id: "local-1" }),
    saveSourceImport: mocks.saveSourceImport,
    session: { role: "admin" },
  }),
}));

const taxonomy: TaxonomyData = {
  categories: [{ id: "cat-prod", slug: "cat-prod", name: "Production Cat" }],
  faculties: [],
  organizations: [{ id: "org-prod", slug: "org-prod", name: "Production Org", type: "other" }],
};

describe("AssistedImportPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isDemoModeAllowed.mockReturnValue(true);
  });

  it("calls createImportedAdminActivityAction in production mode", async () => {
    mocks.createImportedAdminActivityAction.mockResolvedValue({ ok: true, message: "ok" });

    const productionData: AdminActivityFormProductionData = {
      status: {
        mode: "production",
        allowed: true,
        actor: { id: "1", role: "admin", email: "a@b.c" },
        message: "",
      },
      activity: null,
      taxonomy,
    };

    render(<AssistedImportPage productionData={productionData} />);

    fireEvent.change(screen.getByLabelText(/Nội dung bài đăng/i), {
      target: {
        value: `
          Sự kiện production
          Thời gian: 05/06/2026 08:00
          Địa điểm: Sân trường
          Nội dung production đã được admin review.
        `,
      },
    });
    fireEvent.click(screen.getByTestId("analyze-import"));

    await waitFor(() => expect(screen.getByDisplayValue("Sự kiện production")).toBeInTheDocument());

    fireEvent.click(screen.getByTestId("save-import-draft"));

    await waitFor(() => expect(mocks.createImportedAdminActivityAction).toHaveBeenCalled());
    expect(mocks.saveActivity).not.toHaveBeenCalled();
    expect(mocks.saveSourceImport).not.toHaveBeenCalled();
  });

  it("calls saveActivity and saveSourceImport in demo mode", async () => {
    const demoData: AdminActivityFormProductionData = {
      status: {
        mode: "demo",
        allowed: false,
        reason: "supabase_not_configured",
        message: "Demo fallback",
        demoFallbackAvailable: true,
      },
      activity: null,
      taxonomy,
    };

    render(<AssistedImportPage productionData={demoData} />);

    fireEvent.change(screen.getByLabelText(/Nội dung bài đăng/i), {
      target: {
        value: `
          Sự kiện demo
          Thời gian: 05/06/2026 08:00
          Địa điểm: Sân trường
          Nội dung demo đã được admin review.
        `,
      },
    });
    fireEvent.click(screen.getByTestId("analyze-import"));

    await waitFor(() => expect(screen.getByDisplayValue("Sự kiện demo")).toBeInTheDocument());

    fireEvent.click(screen.getByTestId("save-import-draft"));

    await waitFor(() => expect(mocks.saveActivity).toHaveBeenCalled());
    expect(mocks.saveSourceImport).toHaveBeenCalled();
    expect(mocks.createImportedAdminActivityAction).not.toHaveBeenCalled();
  });

  it("screens multiple pasted posts and limits conversion to draft or pending", async () => {
    const demoData: AdminActivityFormProductionData = {
      status: {
        mode: "demo",
        allowed: false,
        reason: "supabase_not_configured",
        message: "Demo fallback",
        demoFallbackAvailable: true,
      },
      activity: null,
      taxonomy,
    };

    render(<AssistedImportPage productionData={demoData} />);

    fireEvent.change(screen.getByLabelText(/Nội dung bài đăng/i), {
      target: {
        value: `
          Source: https://www.facebook.com/tdmu.demo/posts/relevant
          Hội thảo batch import
          Thời gian: 10/07/2026 08:00
          Địa điểm: Hội trường 1
          Link đăng ký: https://forms.gle/batch
          Nội dung batch đã được admin review.
          ---
          Chúc mừng sinh viên đạt giải. Album ảnh cập nhật sau.
        `,
      },
    });
    fireEvent.click(screen.getByTestId("analyze-import"));

    await waitFor(() => expect(screen.getByText("2 ứng viên")).toBeInTheDocument());
    expect(screen.getByText("Hội thảo batch import")).toBeInTheDocument();
    expect(screen.getByText(/Không giống hoạt động/i)).toBeInTheDocument();
    expect(screen.queryByTestId("save-import-published")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("save-import-pending"));

    await waitFor(() => expect(mocks.saveActivity).toHaveBeenCalled());
    expect(mocks.saveActivity.mock.calls[0]?.[0]).toMatchObject({ status: "pending" });
  });
});
