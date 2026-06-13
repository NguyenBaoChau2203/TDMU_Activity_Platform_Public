import { spawnSync } from "node:child_process";

// Build the app for e2e with the demo prototype explicitly enabled.
// `next start` runs with NODE_ENV=production, but the local e2e suite still
// exercises the demo/localStorage prototype (admin demo login, mock student
// saved list). NEXT_PUBLIC_ENABLE_DEMO_MODE is inlined into the client bundle
// at build time, so it must be set here, not only at runtime.
//
// Real production deployments must NOT set NEXT_PUBLIC_ENABLE_DEMO_MODE.
const result = spawnSync(
  process.execPath,
  ["node_modules/next/dist/bin/next", "build"],
  {
    env: {
      ...process.env,
      NEXT_PUBLIC_ENABLE_DEMO_MODE: "true",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: ""
    },
    stdio: "inherit",
  },
);

process.exit(result.status ?? 1);
