import { expect, test } from "@playwright/test";

const STORAGE_KEY = "tdmu.theme.v1";

test.describe("Theme toggle", () => {
  test.beforeEach(async ({ page }) => {
    // Start from a clean slate — no stored preference.
    await page.goto("/");
    await page.evaluate((key) => localStorage.removeItem(key), STORAGE_KEY);
  });

  test("theme toggle button is visible in the header", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: /chuyển sang giao diện/i });
    await expect(toggle).toBeVisible();
  });

  test("clicking toggle switches to dark theme and persists across reload", async ({ page }) => {
    const consoleMessages: string[] = [];
    const recordConsoleMessage = (message: { type: () => string; text: () => string }) => {
      consoleMessages.push(`${message.type()}: ${message.text()}`);
    };
    page.on("console", recordConsoleMessage);
    page.on("pageerror", (error) => {
      consoleMessages.push(`pageerror: ${error.message}`);
    });

    await page.evaluate((key) => localStorage.removeItem(key), STORAGE_KEY);
    await page.goto("/");

    const initialHydrationWarnings = consoleMessages.filter((message) =>
      /hydration|did not match|text content (?:did not )?match|a tree hydrated/i.test(message),
    );
    expect(initialHydrationWarnings).toHaveLength(0);
    consoleMessages.length = 0;

    // Initial state is light — button says "tối"
    const toggle = page.getByRole("button", { name: /chuyển sang giao diện tối/i });
    await expect(toggle).toBeVisible();

    await toggle.click();

    // After click: html should have data-theme="dark"
    const themeDark = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme"),
    );
    expect(themeDark).toBe("dark");

    // localStorage should be updated
    const stored = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
    expect(stored).toBe("dark");

    // Reload — the inline script should restore dark immediately
    consoleMessages.length = 0;
    await page.reload();

    const themeAfterReload = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme"),
    );
    expect(themeAfterReload).toBe("dark");

    const hydrationWarnings = consoleMessages.filter((message) =>
      /hydration|did not match|text content (?:did not )?match|a tree hydrated/i.test(message),
    );
    expect(hydrationWarnings).toHaveLength(0);

    // Button now shows "sáng" (switch to light)
    await expect(page.getByRole("button", { name: /chuyển sang giao diện sáng/i })).toBeVisible();
  });

  test("clicking toggle again switches back to light", async ({ page }) => {
    await page.goto("/");

    // Switch to dark
    await page.getByRole("button", { name: /chuyển sang giao diện tối/i }).click();
    // Switch back to light
    await page.getByRole("button", { name: /chuyển sang giao diện sáng/i }).click();

    const theme = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme"),
    );
    expect(theme).toBe("light");

    const stored = await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY);
    expect(stored).toBe("light");
  });

  test("theme persists across navigation to another route", async ({ page }) => {
    // Set dark theme before the next navigation so the inline script picks it up immediately.
    await page.addInitScript((key) => localStorage.setItem(key, "dark"), STORAGE_KEY);
    await page.goto("/fanpages");

    const theme = await page.evaluate(() =>
      document.documentElement.getAttribute("data-theme"),
    );
    expect(theme).toBe("dark");

    await expect(page.getByRole("button", { name: /chuyển sang giao diện sáng/i })).toBeVisible();
  });

  test("no visible layout shift when toggling theme", async ({ page }) => {
    await page.goto("/");

    const headerBox = await page.locator("header").boundingBox();
    expect(headerBox).not.toBeNull();

    await page.getByRole("button", { name: /chuyển sang giao diện tối/i }).click();

    const headerBoxAfter = await page.locator("header").boundingBox();
    expect(headerBoxAfter).not.toBeNull();

    // Header height should be the same (no layout shift)
    // biome-ignore lint: null check above
    expect(headerBoxAfter!.height).toBeCloseTo(headerBox!.height, 0);
    // biome-ignore lint: null check above
    expect(headerBoxAfter!.y).toBeCloseTo(headerBox!.y, 0);
  });
});
