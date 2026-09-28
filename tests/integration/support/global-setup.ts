import { execFileSync } from "node:child_process";

// Reads the local Supabase URL and keys so integration tests run against `supabase start`.
export default function setup() {
  let status: Record<string, string>;
  try {
    status = JSON.parse(execFileSync("supabase", ["status", "-o", "json"], { encoding: "utf8" }));
  } catch {
    throw new Error("Local Supabase is not running. Start it with `supabase start` (needs Docker).");
  }
  process.env.TEST_SUPABASE_URL = status.API_URL;
  process.env.TEST_SUPABASE_ANON_KEY = status.ANON_KEY;
  process.env.TEST_SUPABASE_SERVICE_ROLE_KEY = status.SERVICE_ROLE_KEY;
}
