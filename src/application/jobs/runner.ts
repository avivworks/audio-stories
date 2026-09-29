import type { Job, JobKind, JobQueue } from "@/interfaces/repositories";
import { RetryableJobError } from "./errors";

// When the current invocation must be done by (epoch ms), if the runner knows it.
export interface RunContext {
  deadline?: number;
}

export interface JobHandler {
  run(job: Job, context: RunContext): Promise<void>;
  // Called once when a job fails for good, so the handler can record it on the story.
  giveUp(job: Job, message: string): Promise<void>;
}

export interface RunnerDeps {
  queue: JobQueue;
  handlers: Record<JobKind, JobHandler>;
  now?: () => number;
}

// A job can run no longer than the runner route's maxDuration (300s), so after that its worker is
// gone and the job can be claimed again.
const LEASE_SECONDS = 300;

// Retry delay grows with each attempt: 30s, 60s, 120s, ...
export const retryDelaySeconds = (attempt: number) => 30 * 2 ** Math.max(0, attempt - 1);

// Runs one job if one is ready. Returns false when the queue had nothing ready.
export async function runNextJob(deps: RunnerDeps, context: RunContext = {}): Promise<boolean> {
  const job = await deps.queue.claim(LEASE_SECONDS);
  if (!job) return false;
  const handler = deps.handlers[job.kind];
  // Every claim counts as an attempt, including re-claims after a worker was killed mid-run (its
  // lease expired). Past the limit, stop instead of re-running it forever.
  if (job.attempts > job.maxAttempts) {
    await giveUp(deps, handler, job, "Stopped after running out of time on every attempt");
    return true;
  }
  try {
    await handler.run(job, context);
    await deps.queue.succeed(job.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (error instanceof RetryableJobError && job.attempts < job.maxAttempts) {
      await deps.queue.retryLater(job.id, message, retryDelaySeconds(job.attempts));
    } else {
      await giveUp(deps, handler, job, message);
    }
  }
  return true;
}

// Records the failure on the story, then fails the job even if that recording throws, so the job
// is never claimed again.
async function giveUp(deps: RunnerDeps, handler: JobHandler, job: Job, message: string) {
  try {
    await handler.giveUp(job, message);
  } catch (error) {
    console.error(`Could not record the failure of job ${job.id}`, error);
  }
  await deps.queue.fail(job.id, message);
}

// Runs ready jobs until the queue is idle or the claim budget is spent. Each job gets the
// invocation's hard deadline so it can stop cleanly instead of being killed.
export async function runJobs(deps: RunnerDeps, budgetMs: number, context: RunContext = {}): Promise<number> {
  const now = deps.now ?? Date.now;
  const stopClaiming = now() + budgetMs;
  let processed = 0;
  while (now() < stopClaiming && (await runNextJob(deps, context))) processed++;
  return processed;
}
