import { afterEach, describe, expect, it, vi } from "vitest";
import { RetryableJobError } from "@/application/jobs/errors";
import { ATTEMPT_BUDGET_MS, generateVersion, generateWithChecks } from "@/application/jobs/generate-version";
import { runNextJob } from "@/application/jobs/runner";
import { ok } from "@/domain/shared/result";
import { english } from "@/infrastructure/language/english";
import { hebrew } from "@/infrastructure/language/hebrew";
import type { ContentReviewer } from "@/interfaces/content-reviewer";
import type { CallOptions } from "@/interfaces/errors";
import type { StoryRepository, VersionRecord } from "@/interfaces/repositories";
import type { StoryGenerator, StoryRequest } from "@/interfaces/story-generator";
import { StoryDocumentSchema } from "@/schemas/story/v1/story";
import { shape1Story } from "../story/fixtures/stories";

const story = StoryDocumentSchema.parse(shape1Story);
const languages = { en: english, he: hebrew };
const request: StoryRequest = {
  shape: "shape1",
  language: "en",
  childNickname: "Noa",
  ageYears: 4,
  world: "A seaside village",
  characters: "Noa",
  preferences: "",
  contentRules: "",
};

// A writer that always returns the fixture, and a reviewer that rejects the first draft.
function providers(options: { rejectFirst: boolean }) {
  const signals: (AbortSignal | undefined)[] = [];
  let reviews = 0;
  const generator: StoryGenerator = {
    async generate(_request, call: CallOptions = {}) {
      signals.push(call.signal);
      return ok(story);
    },
  };
  const reviewer: ContentReviewer = {
    async review(_story, _context, call: CallOptions = {}) {
      signals.push(call.signal);
      reviews++;
      return ok(
        options.rejectFirst && reviews === 1
          ? { approved: false, reasons: ["too scary"] }
          : { approved: true, reasons: [] },
      );
    },
  };
  return { generator, reviewer, signals };
}

describe("generation against a deadline", () => {
  it("gives every call an abort signal when there is a deadline, and none without one", async () => {
    const timed = providers({ rejectFirst: false });
    await generateWithChecks(request, { ...timed, languages }, { deadline: Date.now() + 200_000 });
    expect(timed.signals).toHaveLength(2);
    expect(timed.signals.every((signal) => signal instanceof AbortSignal)).toBe(true);

    const untimed = providers({ rejectFirst: false });
    await generateWithChecks(request, { ...untimed, languages });
    expect(untimed.signals).toEqual([undefined, undefined]);
  });

  it("skips the automatic rewrite when too little time is left, and says so", async () => {
    const p = providers({ rejectFirst: true });
    let clock = 0;
    const checked = await generateWithChecks(
      request,
      { ...p, languages },
      { deadline: ATTEMPT_BUDGET_MS + 10_000, now: () => (clock += 20_000) },
    );
    expect(checked.outOfTime).toBe(true);
    expect(checked.attempts).toHaveLength(1);
  });

  it("does the automatic rewrite when there is time for it", async () => {
    const p = providers({ rejectFirst: true });
    const checked = await generateWithChecks(
      request,
      { ...p, languages },
      { deadline: Date.now() + 280_000 },
    );
    expect(checked.outOfTime).toBeUndefined();
    expect(checked.attempts).toHaveLength(2);
    expect(checked.result.ok).toBe(true);
  });
});

describe("generation job timing", () => {
  const version: VersionRecord = {
    id: "v1",
    storyId: "s1",
    versionNumber: 1,
    state: "generating",
    shape: "shape1",
    language: "en",
    inputs: { world: "A seaside village", characters: "Noa", preferences: "", contentRules: "" },
    document: null,
    failure: null,
  };
  const job = {
    id: 1,
    kind: "generate_version" as const,
    versionId: "v1",
    slotKey: null,
    attempts: 1,
    maxAttempts: 4,
  };

  function stories() {
    const updates: unknown[] = [];
    const repo = {
      getVersion: async () => ok(version),
      getChildForVersion: async () => ({ nickname: "Noa", ageYears: 4 as const }),
      updateVersion: async (...args: unknown[]) => {
        updates.push(args);
        return true;
      },
    } as unknown as StoryRepository;
    return { repo, updates };
  }

  it("hands the job back for a fresh run instead of starting without enough time", async () => {
    const { repo, updates } = stories();
    const p = providers({ rejectFirst: false });
    await expect(
      generateVersion(job, { stories: repo, ...p, languages }, { deadline: Date.now() + 60_000 }),
    ).rejects.toBeInstanceOf(RetryableJobError);
    expect(p.signals).toHaveLength(0);
    expect(updates).toHaveLength(0);
  });

  // Enough time to start, but the first attempt uses it up before the automatic rewrite.
  const tightDeadline = () => {
    let clock = 0;
    vi.spyOn(Date, "now").mockImplementation(() => (clock += 5_000));
    return ATTEMPT_BUDGET_MS + 10_000;
  };
  afterEach(() => vi.restoreAllMocks());

  it("hands the job back when the first draft is rejected and no time is left to rewrite it", async () => {
    const { repo, updates } = stories();
    const p = providers({ rejectFirst: true });
    const deadline = tightDeadline();
    await expect(generateVersion(job, { stories: repo, ...p, languages }, { deadline })).rejects.toThrow(
      new RetryableJobError("Not enough time left for the automatic rewrite"),
    );
    expect(updates).toHaveLength(0);
  });

  it("records the first draft's rejection on the last attempt instead of handing the job back", async () => {
    const { repo, updates } = stories();
    const p = providers({ rejectFirst: true });
    const deadline = tightDeadline();
    await generateVersion(
      { ...job, attempts: job.maxAttempts },
      { stories: repo, ...p, languages },
      { deadline },
    );
    expect(updates).toEqual([
      [
        "v1",
        {
          state: "failed",
          failure: {
            kind: "review",
            retryable: true,
            message: "The safety review rejected the story",
            reasons: ["too scary"],
          },
        },
        "generating",
      ],
    ]);
  });

  it("passes the runner's deadline to the job", async () => {
    let seen: number | undefined;
    await runNextJob(
      {
        queue: {
          claim: async () => job,
          succeed: async () => {},
          retryLater: async () => {},
          fail: async () => {},
          enqueue: async () => 0,
        },
        handlers: {
          generate_version: {
            run: async (_job, context) => void (seen = context.deadline),
            giveUp: async () => {},
          },
          narrate_clip: { run: async () => {}, giveUp: async () => {} },
        },
      },
      { deadline: 12345 },
    );
    expect(seen).toBe(12345);
  });
});
