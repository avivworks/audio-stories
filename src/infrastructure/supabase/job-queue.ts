import type { Job, JobKind, JobQueue } from "@/interfaces/repositories";
import type { Db } from "./client";
import type { TablesUpdate } from "./database.types";

// Backed by the jobs table and the claim_job function; needs the service client.
export class SupabaseJobQueue implements JobQueue {
  constructor(
    private readonly db: Db,
    private readonly leaseSeconds = 300,
  ) {}

  async enqueue(job: { kind: JobKind; versionId: string; slotKey?: string }) {
    const { data, error } = await this.db
      .from("jobs")
      .insert({ kind: job.kind, version_id: job.versionId, slot_key: job.slotKey ?? null })
      .select("id")
      .single();
    if (error) throw new Error(`Could not enqueue job: ${error.message}`);
    return data.id;
  }

  async claim(): Promise<Job | null> {
    const { data, error } = await this.db.rpc("claim_job", { lease_seconds: this.leaseSeconds });
    if (error) throw new Error(`Could not claim job: ${error.message}`);
    const row = data?.[0];
    if (!row) return null;
    return {
      id: row.id,
      kind: row.kind as JobKind,
      versionId: row.version_id,
      slotKey: row.slot_key,
      attempts: row.attempts,
      maxAttempts: row.max_attempts,
    };
  }

  async succeed(jobId: number) {
    await this.update(jobId, { state: "succeeded", locked_until: null });
  }

  async retryLater(jobId: number, error: string, delaySeconds: number) {
    await this.update(jobId, {
      state: "queued",
      locked_until: null,
      last_error: error,
      run_after: new Date(Date.now() + delaySeconds * 1000).toISOString(),
    });
  }

  async fail(jobId: number, error: string) {
    await this.update(jobId, { state: "failed", locked_until: null, last_error: error });
  }

  private async update(jobId: number, fields: TablesUpdate<"jobs">) {
    const { error } = await this.db.from("jobs").update(fields).eq("id", jobId);
    if (error) throw new Error(`Could not update job ${jobId}: ${error.message}`);
  }
}
