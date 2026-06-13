import { describe, expect, it } from "vitest";
import { validateProductionEnv } from "../../scripts/validate-production-env.mjs";

const validEnv = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
};

describe("validateProductionEnv", () => {
  it("passes when Supabase is configured and demo mode is unset", () => {
    expect(validateProductionEnv(validEnv)).toEqual({ ok: true, errors: [] });
  });

  it("passes when demo mode is explicitly not 'true'", () => {
    expect(
      validateProductionEnv({ ...validEnv, NEXT_PUBLIC_ENABLE_DEMO_MODE: "false" }),
    ).toEqual({ ok: true, errors: [] });
  });

  it("fails when NEXT_PUBLIC_SUPABASE_URL is missing", () => {
    const result = validateProductionEnv({
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
    });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("NEXT_PUBLIC_SUPABASE_URL is missing or empty.");
  });

  it("fails when NEXT_PUBLIC_SUPABASE_URL is blank whitespace", () => {
    const result = validateProductionEnv({ ...validEnv, NEXT_PUBLIC_SUPABASE_URL: "   " });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("NEXT_PUBLIC_SUPABASE_URL is missing or empty.");
  });

  it("fails when NEXT_PUBLIC_SUPABASE_ANON_KEY is missing", () => {
    const result = validateProductionEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    });

    expect(result.ok).toBe(false);
    expect(result.errors).toContain("NEXT_PUBLIC_SUPABASE_ANON_KEY is missing or empty.");
  });

  it("fails when demo mode is 'true' in production", () => {
    const result = validateProductionEnv({
      ...validEnv,
      NEXT_PUBLIC_ENABLE_DEMO_MODE: "true",
    });

    expect(result.ok).toBe(false);
    expect(result.errors.some((e) => e.includes("NEXT_PUBLIC_ENABLE_DEMO_MODE"))).toBe(true);
  });

  it("reports every problem at once", () => {
    const result = validateProductionEnv({ NEXT_PUBLIC_ENABLE_DEMO_MODE: "true" });

    expect(result.ok).toBe(false);
    expect(result.errors).toHaveLength(3);
  });

  it("never echoes secret values in error messages", () => {
    const secret = "super-secret-anon-key-value-1234567890";
    const result = validateProductionEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "   ",
      // a present-but-blank key still must not leak any provided secret text
      LEAK_PROBE: secret,
    });

    expect(result.errors.join("\n")).not.toContain(secret);
  });
});
