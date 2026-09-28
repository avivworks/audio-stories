import { describe, expect, it } from "vitest";
import { retryDelaySeconds, runJobs } from "@/application/jobs/runner";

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
