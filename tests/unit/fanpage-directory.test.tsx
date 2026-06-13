import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FanpageDirectory } from "@/components/fanpage/fanpage-directory";
import type { OfficialFanpage, OrganizationType } from "@/lib/types";

const mocks = vi.hoisted(() => ({
  useAppData: vi.fn(),
}));

vi.mock("@/components/providers/app-data-provider", () => ({
  useAppData: mocks.useAppData,
}));

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

function makeFanpages(count: number, type: OrganizationType = "faculty"): OfficialFanpage[] {
  return Array.from({ length: count }, (_, index) => {
    const sequence = String(index + 1).padStart(2, "0");
    return {
      id: `fanpage-${sequence}`,
      slug: `fanpage-${sequence}`,
      name: `Fanpage số ${sequence} công khai`,
      type,
      organizationId: `org-${sequence}`,
      fanpageUrl: `https://www.facebook.com/fanpage-${sequence}`,
      isActive: true,
    };
  });
}

function renderDirectory(fanpages: OfficialFanpage[]) {
  return render(<FanpageDirectory initialFanpages={fanpages} />);
}

function expectCardCount(expected: number) {
  expect(screen.getAllByRole("article")).toHaveLength(expected);
}

function expectCountText(matcher: RegExp) {
  const target = screen
    .getAllByText((_, element) => {
      if (!element) return false;
      const tag = element.tagName.toLowerCase();
      if (tag !== "p" && tag !== "span") return false;
      const text = element.textContent ?? "";
      return matcher.test(text.replace(/\s+/g, " ").trim());
    })
    .find((element) => {
      const text = element.textContent ?? "";
      return matcher.test(text.replace(/\s+/g, " ").trim());
    });
  expect(target).toBeDefined();
}

describe("FanpageDirectory pagination", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAppData.mockReturnValue({ organizations: [] });
  });

  it("shows at most 9 fanpages per page with numbered page buttons", () => {
    renderDirectory(makeFanpages(20));

    expectCardCount(9);
    expectCountText(/1-9 \/ 20 fanpage/);

    const nav = screen.getByRole("navigation", { name: "Phân trang fanpage" });
    const pageButtons = within(nav).getAllByRole("button", { name: /^Trang \d+$/ });
    expect(pageButtons.map((button) => button.textContent)).toEqual(["1", "2", "3"]);

    const pageTwo = within(nav).getByRole("button", { name: "Trang 2" });
    fireEvent.click(pageTwo);

    expectCardCount(9);
    expectCountText(/10-18 \/ 20 fanpage/);

    const pageThree = within(nav).getByRole("button", { name: "Trang 3" });
    fireEvent.click(pageThree);

    expectCardCount(2);
    expectCountText(/19-20 \/ 20 fanpage/);
  });

  it("resets to page 1 when the search query changes", () => {
    renderDirectory(makeFanpages(20));

    const nav = screen.getByRole("navigation", { name: "Phân trang fanpage" });
    fireEvent.click(within(nav).getByRole("button", { name: "Trang 2" }));
    expectCountText(/10-18 \/ 20 fanpage/);

    const search = screen.getByLabelText("Tìm fanpage");
    fireEvent.change(search, { target: { value: "so 19" } });

    expectCountText(/1-1 \/ 1 fanpage/);
    expectCardCount(1);
  });

  it("resets to page 1 when the type filter changes", () => {
    const fanpages: OfficialFanpage[] = [
      ...makeFanpages(12, "faculty"),
      ...makeFanpages(12, "club").map((fanpage, index) => ({
        ...fanpage,
        id: `club-${index + 1}`,
        slug: `club-${index + 1}`,
        name: `Câu lạc bộ ${String(index + 1).padStart(2, "0")}`,
        type: "club" as OrganizationType,
      })),
    ];
    renderDirectory(fanpages);

    const nav = screen.getByRole("navigation", { name: "Phân trang fanpage" });
    fireEvent.click(within(nav).getByRole("button", { name: "Trang 2" }));
    expectCountText(/10-18 \/ 24 fanpage/);

    fireEvent.change(screen.getByLabelText("Lọc loại fanpage"), { target: { value: "club" } });

    expectCountText(/1-9 \/ 12 fanpage/);
    expectCardCount(9);
  });

  it("hides pagination when there is only one page and shows empty state when filters match nothing", () => {
    renderDirectory(makeFanpages(5));

    expectCardCount(5);
    expect(screen.queryByRole("navigation", { name: "Phân trang fanpage" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Tìm fanpage"), { target: { value: "khong-ton-tai" } });

    expect(screen.getByText("Chưa có fanpage phù hợp")).toBeInTheDocument();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });
});
