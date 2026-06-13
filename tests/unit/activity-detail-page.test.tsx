import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ActivityDetailPage } from "@/components/activity/activity-detail-page";
import type { Activity } from "@/lib/types";

const mocks = vi.hoisted(() => ({
  useAppData: vi.fn(),
}));

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    <span aria-label={alt} data-src={src} role="img" />
  ),
}));

vi.mock("@/components/providers/app-data-provider", () => ({
  useAppData: mocks.useAppData,
}));

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/activity/registration-controls", () => ({
  RegistrationControls: () => <div data-testid="registration-controls" />,
}));

vi.mock("@/components/activity/evidence-panel", () => ({
  EvidencePanel: () => <div data-testid="evidence-panel" />,
}));

vi.mock("@/components/activity/save-activity-button", () => ({
  SaveActivityButton: () => <button type="button">Lưu hoạt động</button>,
}));

const activity: Activity = {
  id: "activity-1",
  slug: "activity-1",
  title: "Hoạt động demo",
  description: "Mô tả hoạt động demo",
  organizationId: "org-1",
  categoryId: "cat-1",
  tagIds: [],
  startTime: "2026-07-12T14:00:00+07:00",
  registrationDeadline: "2026-07-10T23:59:00+07:00",
  location: "Hội trường 2",
  mode: "offline",
  status: "published",
};

describe("ActivityDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAppData.mockReturnValue({
      activities: [],
      categories: [{ id: "cat-1", slug: "demo", name: "Demo", isActive: true }],
      faculties: [],
      getRegistrationForActivity: () => null,
      organizations: [{ id: "org-1", slug: "org-1", name: "Đơn vị demo", type: "club" }],
      session: null,
    });
  });

  it("does not render the student card reminder alert", () => {
    render(<ActivityDetailPage initialActivity={activity} slug={activity.slug} />);

    expect(screen.queryByText(/thẻ sinh viên/i)).not.toBeInTheDocument();
    expect(screen.getByTestId("registration-controls")).toBeInTheDocument();
  });

  it("renders the sourcePublishedAt date when provided", () => {
    const activityWithSourceDate: Activity = {
      ...activity,
      sourceType: "facebook",
      sourcePublishedAt: "2026-06-12T10:00:00+07:00",
    };

    render(<ActivityDetailPage initialActivity={activityWithSourceDate} slug={activityWithSourceDate.slug} />);

    // We can check if "Ngày đăng nguồn" label exists
    expect(screen.getByText("Ngày đăng nguồn")).toBeInTheDocument();
    // Assuming formatDateTime returns "12/06/2026" or similar
    expect(screen.getByText(/12\/06\/2026/)).toBeInTheDocument();
  });

  it("renders a placeholder for missing sourcePublishedAt when sourceType is facebook", () => {
    const activityWithMissingSourceDate: Activity = {
      ...activity,
      sourceType: "facebook",
      // No sourcePublishedAt
    };

    const { unmount } = render(<ActivityDetailPage initialActivity={activityWithMissingSourceDate} slug={activityWithMissingSourceDate.slug} />);

    expect(screen.getByText("Ngày đăng nguồn")).toBeInTheDocument();
    expect(screen.getByText("Chưa bổ sung ngày đăng nguồn")).toBeInTheDocument();

    unmount();
  });

  it("renders a placeholder for missing sourcePublishedAt when sourceUrl is present", () => {
    const activityWithSourceUrl: Activity = {
      ...activity,
      sourceType: "manual", // Even if manual
      sourceUrl: "https://example.com/source",
      // No sourcePublishedAt
    };

    render(<ActivityDetailPage initialActivity={activityWithSourceUrl} slug={activityWithSourceUrl.slug} />);

    expect(screen.getByText("Ngày đăng nguồn")).toBeInTheDocument();
    expect(screen.getByText("Chưa bổ sung ngày đăng nguồn")).toBeInTheDocument();
  });
});
