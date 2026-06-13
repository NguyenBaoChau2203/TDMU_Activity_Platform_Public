import { afterEach, describe, expect, it, vi } from "vitest";
import { isDemoModeAllowed, isProductionWithoutDemo } from "@/lib/demo-mode";

describe("isDemoModeAllowed", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("allows demo mode outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEMO_MODE", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    expect(isDemoModeAllowed()).toBe(true);
    expect(isProductionWithoutDemo()).toBe(false);
  });

  it("allows demo mode in test", () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEMO_MODE", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    expect(isDemoModeAllowed()).toBe(true);
  });

  it("disables implicit demo mode when Supabase is configured locally", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEMO_MODE", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");

    expect(isDemoModeAllowed()).toBe(false);
  });

  it("disables demo mode in a real production runtime", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEMO_MODE", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");

    expect(isDemoModeAllowed()).toBe(false);
    expect(isProductionWithoutDemo()).toBe(true);
  });

  it("re-enables demo mode in production only with the explicit opt-in flag", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEMO_MODE", "true");

    expect(isDemoModeAllowed()).toBe(true);
    expect(isProductionWithoutDemo()).toBe(false);
  });

  it("ignores non-true values for the opt-in flag in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEMO_MODE", "1");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    expect(isDemoModeAllowed()).toBe(false);
  });
});
