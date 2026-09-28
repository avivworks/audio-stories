import { after } from "next/server";
import { headers } from "next/headers";
import { createParentServices } from "@/infrastructure/composition";
import type { Db } from "@/infrastructure/supabase/client";

// Pokes the job runner once the response is sent, so new work starts without waiting for the sweep.
async function runnerWaker() {
  const origin = (await headers()).get("origin") ?? `http://${(await headers()).get("host")}`;
  const secret = process.env.JOB_RUNNER_SECRET;
  return () => {
    if (!secret) return;
    after(async () => {
      try {
        await fetch(`${origin}/api/jobs/run`, {
          method: "POST",
          headers: { Authorization: `Bearer ${secret}` },
        });
      } catch (error) {
        console.error("Could not wake the job runner", error);
      }
    });
  };
}

export async function parentServices(db: Db) {
  return createParentServices(db, await runnerWaker());
}
