import { runJobs } from "@/application/jobs/runner";
import { createRunnerDeps } from "@/infrastructure/composition";
import { isAuthorizedRunnerCall } from "@/infrastructure/jobs/runner-auth";

// Called right after a job is enqueued and once a minute by the database sweep (plan KTD5).
export const maxDuration = 300;

// Stop claiming new jobs early enough for the last one to finish inside maxDuration.
const CLAIM_BUDGET_MS = 60_000;

export async function POST(request: Request) {
  if (!isAuthorizedRunnerCall(request.headers.get("authorization"), process.env.JOB_RUNNER_SECRET)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const processed = await runJobs(createRunnerDeps(), CLAIM_BUDGET_MS);
  return Response.json({ processed });
}
