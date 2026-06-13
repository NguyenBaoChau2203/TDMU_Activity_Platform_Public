/**
 * Demo / localStorage fallback gating.
 *
 * Production source of truth is Supabase. The localStorage demo prototype
 * (dev-admin login, demo student session, local activity store, seed fallback)
 * must NEVER be reachable in a real production runtime, even when Supabase env
 * vars are missing or misconfigured. A missing Supabase config in production is
 * a hard error state, not a reason to silently fall back to demo data.
 *
 * Rules:
 * - Explicit opt-in flag NEXT_PUBLIC_ENABLE_DEMO_MODE="true": demo mode allowed.
 *   This is used by local e2e and deliberate demo runs only. Real production
 *   deployments must not set this flag.
 * - Development / test without Supabase env vars: demo mode allowed, so the UI
 *   can still be exercised before a project is configured.
 * - Development / test with Supabase env vars: demo mode disabled by default.
 *   This prevents real local admin work from silently going into localStorage.
 * - Otherwise (real production): demo mode is disabled.
 *
 * NEXT_PUBLIC_* and NODE_ENV are inlined at build time for client bundles and
 * read at runtime on the server, so this helper is safe on both sides.
 */
export function isDemoModeAllowed(): boolean {
  if (process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE === "true") {
    return true;
  }

  if (process.env.NODE_ENV === "production") {
    return false;
  }

  return !hasSupabasePublicEnv();
}

/**
 * True when the runtime is a real production build with demo mode disabled.
 * Use this to decide when to surface a clear "service unavailable" state
 * instead of seed/local fallback data.
 */
export function isProductionWithoutDemo(): boolean {
  return process.env.NODE_ENV === "production" && !isDemoModeAllowed();
}

function hasSupabasePublicEnv() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim(),
  );
}
