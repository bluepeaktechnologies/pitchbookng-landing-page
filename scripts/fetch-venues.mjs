// Fetches public venue data from the Supabase `public-venues` edge function
// and writes it to src/content/venues.generated.json for prerendering.
//
// Env (Vercel project settings, or .env.local for local builds):
//   SUPABASE_FUNCTIONS_URL  e.g. https://<ref>.supabase.co/functions/v1
//   LANDING_API_KEY         shared secret checked by the edge function
//
// Without env vars (local dev) an empty dataset is written so the site still
// builds. On Vercel (VERCEL=1) or with REQUIRE_VENUES=1 a failed fetch fails
// the build, so a broken API can never deploy an empty /venues and de-index
// every venue page.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const outFile = path.join(root, "src", "content", "venues.generated.json");

function loadDotEnv(file) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) return;
  for (const line of fs.readFileSync(full, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || process.env[m[1]] !== undefined) continue;
    process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

loadDotEnv(".env.local");
loadDotEnv(".env");

const base = process.env.SUPABASE_FUNCTIONS_URL?.replace(/\/$/, "");
const key = process.env.LANDING_API_KEY;
const strict = process.env.VERCEL === "1" || process.env.REQUIRE_VENUES === "1";

const empty = { generatedAt: null, venues: [], details: {} };

function write(data) {
  fs.writeFileSync(outFile, `${JSON.stringify(data, null, 2)}\n`);
}

function fail(message) {
  if (strict) {
    console.error(`fetch-venues: ${message}`);
    process.exit(1);
  }
  console.warn(`fetch-venues: ${message} — writing empty venue list.`);
  write(empty);
  process.exit(0);
}

if (!base || !key) {
  fail("SUPABASE_FUNCTIONS_URL / LANDING_API_KEY not set");
}

try {
  const res = await fetch(`${base}/public-venues?include=details`, {
    headers: { "x-landing-key": key },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    fail(`edge function returned ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  if (!Array.isArray(data.venues) || typeof data.details !== "object") {
    fail("unexpected response shape");
  }
  if (strict && data.venues.length === 0) {
    fail("edge function returned zero venues; refusing to deploy an empty list");
  }
  write({
    generatedAt: data.generatedAt ?? new Date().toISOString(),
    venues: data.venues,
    details: data.details,
  });
  console.log(`fetch-venues: wrote ${data.venues.length} venues`);
} catch (err) {
  fail(`request failed: ${err instanceof Error ? err.message : String(err)}`);
}
