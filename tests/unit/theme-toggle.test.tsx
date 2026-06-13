import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ThemeToggle } from "@/components/ui/theme-toggle";

// Minimal wrapper to provide theme context
function Wrapper({ children }: { children: React.ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

describe("ThemeToggle", () => {
  beforeEach(() => {
    // Reset the data-theme attribute and localStorage before each test
    document.documentElement.removeAttribute("data-theme");
    localStorage.clear();
  });

  it("renders with Moon icon when theme is light (default)", () => {
    render(<ThemeToggle />, { wrapper: Wrapper });
    const button = screen.getByRole("button", { name: /chuyển sang giao diện tối/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute("aria-pressed", "false");
  });

  it("toggles to dark and updates aria-label and aria-pressed", () => {
    render(<ThemeToggle />, { wrapper: Wrapper });
    const button = screen.getByRole("button", { name: /chuyển sang giao diện tối/i });

    fireEvent.click(button);

    // After click the button should reflect dark state
    const darkButton = screen.getByRole("button", { name: /chuyển sang giao diện sáng/i });
    expect(darkButton).toHaveAttribute("aria-pressed", "true");
  });

  it("sets data-theme='dark' on <html> after toggling to dark", () => {
    render(<ThemeToggle />, { wrapper: Wrapper });
    const button = screen.getByRole("button", { name: /chuyển sang giao diện tối/i });

    fireEvent.click(button);

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });

  it("persists theme choice to localStorage", () => {
    render(<ThemeToggle />, { wrapper: Wrapper });
    const button = screen.getByRole("button", { name: /chuyển sang giao diện tối/i });

    fireEvent.click(button);

    expect(localStorage.getItem("tdmu.theme.v1")).toBe("dark");
  });

  it("toggles back to light from dark", () => {
    // Simulate saved dark preference
    localStorage.setItem("tdmu.theme.v1", "dark");
    document.documentElement.setAttribute("data-theme", "dark");

    render(<ThemeToggle />, { wrapper: Wrapper });
    const button = screen.getByRole("button", { name: /chuyển sang giao diện sáng/i });

    fireEvent.click(button);

    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(localStorage.getItem("tdmu.theme.v1")).toBe("light");
  });

  it("has id='theme-toggle' for browser test targeting", () => {
    render(<ThemeToggle />, { wrapper: Wrapper });
    expect(document.getElementById("theme-toggle")).toBeInTheDocument();
  });
});
