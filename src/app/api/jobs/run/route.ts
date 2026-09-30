import { runJobs } from "@/application/jobs/runner";
import { createRunnerDeps } from "@/infrastructure/composition";
import { isAuthorizedRunnerCall } from "@/infrastructure/jobs/runner-auth";

// Called right after a job is enqueued and once a minute by the database sweep (plan KTD5).
export const maxDuration = 300;

// Stop claiming new jobs early, so a job claimed last still has most of maxDuration left.
const CLAIM_BUDGET_MS = 30_000;
// Jobs finish or give way this long before the platform would stop the function.
const SAFETY_MARGIN_MS = 15_000;

export async function POST(request: Request) {
  const startedAt = Date.now();
  if (!isAuthorizedRunnerCall(request.headers.get("authorization"), process.env.JOB_RUNNER_SECRET)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const deadline = startedAt + maxDuration * 1000 - SAFETY_MARGIN_MS;
  const processed = await runJobs(createRunnerDeps(), CLAIM_BUDGET_MS, { deadline });
  return Response.json({ processed });
}
