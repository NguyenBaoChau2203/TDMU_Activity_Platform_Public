import { spawn, spawnSync } from "node:child_process";

const port = process.env.E2E_PORT ?? "3102";
const baseUrl = `http://localhost:${port}`;

const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "--hostname", "localhost", "--port", port],
  {
    // NEXT_PUBLIC_ENABLE_DEMO_MODE keeps the demo prototype reachable for the
    // local e2e suite even though `next start` runs as NODE_ENV=production.
    // Real production deployments must not set this flag.
    env: {
      ...process.env,
      PORT: port,
      NEXT_PUBLIC_ENABLE_DEMO_MODE: "true",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: ""
    },
    stdio: "inherit",
  },
);

let exitCode = 1;

try {
  await waitForServer(baseUrl);

  const result = spawnSync(
    process.execPath,
    ["node_modules/@playwright/test/cli.js", "test", "--reporter=line"],
    {
      env: { ...process.env, PLAYWRIGHT_BASE_URL: baseUrl },
      stdio: "inherit",
    },
  );

  exitCode = result.status ?? 1;
} finally {
  stopServer(server.pid);
}

process.exit(exitCode);

async function waitForServer(url) {
  const deadline = Date.now() + 120_000;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return;
      }
    } catch {
      // Server is still booting.
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error(`Timed out waiting for ${url}`);
}

function stopServer(pid) {
  if (!pid) {
    return;
  }

  if (process.platform === "win32") {
    spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
    return;
  }

  try {
    process.kill(pid, "SIGTERM");
  } catch {
    // Process already exited.
  }
}
