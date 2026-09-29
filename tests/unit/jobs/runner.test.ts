import { describe, expect, it, vi } from "vitest";
import { retryDelaySeconds, runJobs, runNextJob } from "@/application/jobs/runner";

describe("retryDelaySeconds", () => {
  it("doubles from 30 seconds", () => {
    expect([1, 2, 3, 4].map(retryDelaySeconds)).toEqual([30, 60, 120, 240]);
  });
});

describe("runJobs", () => {
  it("stops claiming once the time budget is spent", async () => {
    let clock = 0;
    let claims = 0;
    const processed = await runJobs(
      {
        now: () => clock,
        queue: {
          claim: async () => {
            claims++;
            clock += 400;
            return {
              id: claims,
              kind: "generate_version",
              versionId: "v",
              slotKey: null,
              attempts: 1,
              maxAttempts: 4,
            };
          },
          succeed: async () => {},
          retryLater: async () => {},
          fail: async () => {},
          enqueue: async () => 0,
        },
        handlers: {
          generate_version: { run: async () => {}, giveUp: async () => {} },
          narrate_clip: { run: async () => {}, giveUp: async () => {} },
        },
      },
      1000,
    );
    expect(processed).toBe(3);
  });
});

describe("runNextJob", () => {
  // A queue holding one job, recording what the runner did with it.
  function oneJob(attempts: number, giveUp: () => Promise<void> = async () => {}) {
    const calls: string[] = [];
    const deps = {
      queue: {
        claim: async () => ({
          id: 7,
          kind: "generate_version" as const,
          versionId: "v",
          slotKey: null,
          attempts,
          maxAttempts: 4,
        }),
        succeed: async () => void calls.push("succeed"),
        retryLater: async () => void calls.push("retryLater"),
        fail: async () => void calls.push("fail"),
        enqueue: async () => 0,
      },
      handlers: {
        generate_version: {
          run: async () => {
            calls.push("run");
            throw new Error("boom");
          },
          giveUp: async () => {
            calls.push("giveUp");
            await giveUp();
          },
        },
        narrate_clip: { run: async () => {}, giveUp: async () => {} },
      },
    };
    return { deps, calls };
  }

  it("gives up without running a job re-claimed past its attempt limit (lease expired mid-run)", async () => {
    const { deps, calls } = oneJob(5);
    await runNextJob(deps);
    expect(calls).toEqual(["giveUp", "fail"]);
  });

  it("still fails the job when recording the failure throws, so it is not claimed again", async () => {
    const { deps, calls } = oneJob(1, async () => {
      throw new Error("database down");
    });
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    await runNextJob(deps);
    quiet.mockRestore();
    expect(calls).toEqual(["run", "giveUp", "fail"]);
  });
});
