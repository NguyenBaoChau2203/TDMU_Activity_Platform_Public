// Production deploy env guard.
//
// Run before/at deploy to ensure a real production runtime is wired to Supabase
// (the source of truth) and that the demo/localStorage prototype is NOT enabled.
//
// Rules enforced:
// - NEXT_PUBLIC_SUPABASE_URL must be present and non-empty.
// - NEXT_PUBLIC_SUPABASE_ANON_KEY must be present and non-empty.
// - NEXT_PUBLIC_ENABLE_DEMO_MODE must NOT be "true".
//
// This script never prints secret values; it only reports presence/validity by
// variable name. Plain ESM JavaScript so it runs on any Node version the deploy
// target provides (no native TypeScript stripping required).

/**
 * Pure validation of a production-like env object.
 * @param {Record<string, string | undefined>} env
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateProductionEnv(env) {
  const errors = [];

  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const demoMode = env.NEXT_PUBLIC_ENABLE_DEMO_MODE;

  if (!url) {
    errors.push("NEXT_PUBLIC_SUPABASE_URL is missing or empty.");
  }

  if (!anonKey) {
    errors.push("NEXT_PUBLIC_SUPABASE_ANON_KEY is missing or empty.");
  }

  if (demoMode === "true") {
    errors.push(
      'NEXT_PUBLIC_ENABLE_DEMO_MODE must not be "true" in production (demo/localStorage fallback would be reachable).',
    );
  }

  return { ok: errors.length === 0, errors };
}

function isMain() {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return import.meta.url === new URL(`file://${entry}`).href;
  } catch {
    return import.meta.url.endsWith(entry.replace(/\\/g, "/"));
  }
}

if (isMain()) {
  const { ok, errors } = validateProductionEnv(process.env);

  if (ok) {
    console.log("Production env guard: OK (Supabase configured, demo mode disabled).");
    process.exit(0);
  }

  console.error("Production env guard: FAILED");
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  console.error(
    "\nFix: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, and do not set NEXT_PUBLIC_ENABLE_DEMO_MODE in production.",
  );
  process.exit(1);
}
