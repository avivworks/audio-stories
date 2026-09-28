import type { Job, JobKind, JobQueue } from "@/interfaces/repositories";
import { RetryableJobError } from "./errors";

export interface JobHandler {
  run(job: Job): Promise<void>;
  // Called once when a job fails for good, so the handler can record it on the story.
  giveUp(job: Job, message: string): Promise<void>;
}

export interface RunnerDeps {
  queue: JobQueue;
  handlers: Record<JobKind, JobHandler>;
  now?: () => number;
}

// Long enough for the slowest normal job: a generation with one automatic regeneration is up to
// four model calls.
const LEASE_SECONDS = 600;

// Retry delay grows with each attempt: 30s, 60s, 120s, ...
export const retryDelaySeconds = (attempt: number) => 30 * 2 ** Math.max(0, attempt - 1);

// Runs one job if one is ready. Returns false when the queue had nothing ready.
export async function runNextJob(deps: RunnerDeps): Promise<boolean> {
  const job = await deps.queue.claim(LEASE_SECONDS);
  if (!job) return false;
  const handler = deps.handlers[job.kind];
  try {
    await handler.run(job);
    await deps.queue.succeed(job.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (error instanceof RetryableJobError && job.attempts < job.maxAttempts) {
      await deps.queue.retryLater(job.id, message, retryDelaySeconds(job.attempts));
    } else {
      await handler.giveUp(job, message);
      await deps.queue.fail(job.id, message);
    }
  }
  return true;
}

// Runs ready jobs until the queue is idle or the time budget is spent.
export async function runJobs(deps: RunnerDeps, budgetMs: number): Promise<number> {
  const now = deps.now ?? Date.now;
  const deadline = now() + budgetMs;
  let processed = 0;
  while (now() < deadline && (await runNextJob(deps))) processed++;
  return processed;
}
