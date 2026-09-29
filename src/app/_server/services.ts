import { after } from "next/server";
import { createParentServices } from "@/infrastructure/composition";
import type { Db } from "@/infrastructure/supabase/client";

// The app's own address comes from configuration, never from request headers: the wake-up carries
// JOB_RUNNER_SECRET, and a spoofed Host or Origin header would send it elsewhere.
export function runnerUrl(env: NodeJS.ProcessEnv = process.env): string | null {
  const base =
    env.APP_URL ||
    (env.VERCEL_URL && `https://${env.VERCEL_URL}`) ||
    (env.NODE_ENV === "development" ? `http://localhost:${env.PORT || 3000}` : undefined);
  return base ? new URL("/api/jobs/run", base).toString() : null;
}

// Pokes the job runner once the response is sent, so new work starts without waiting for the sweep.
function runnerWaker() {
  const url = runnerUrl();
  const secret = process.env.JOB_RUNNER_SECRET;
  return () => {
    if (!url || !secret) return;
    after(async () => {
      try {
        await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${secret}` } });
      } catch (error) {
        console.error("Could not wake the job runner", error);
      }
    });
  };
}

export async function parentServices(db: Db) {
  return createParentServices(db, runnerWaker());
}
