import { describe, expect, it } from "vitest";
import {
  blindLabels,
  callCost,
  percentile,
  summarizeGeneration,
  summarizeReviews,
  type GenerationRun,
} from "@/application/bakeoff";

const run = (overrides: Partial<GenerationRun>): GenerationRun => ({
  config: "opus",
  briefId: "b1",
  language: "en",
  sample: 1,
  firstAttemptPassed: true,
  accepted: true,
  failureKinds: [],
  jobMs: 60_000,
  calls: [
    {
      role: "writer",
      model: "claude-opus-5-5",
      requestedModel: "claude-opus-5-5",
      ms: 50_000,
      inputTokens: 2000,
      outputTokens: 4000,
      outcome: "ok",
    },
  ],
  ...overrides,
});

describe("bake-off scoring", () => {
  it("summarizes pass rates, refusals, truncations and job time per config and language", () => {
    const [summary] = summarizeGeneration([
      run({ jobMs: 40_000 }),
      run({ jobMs: 80_000, firstAttemptPassed: false }),
      run({
        jobMs: 200_000,
        accepted: false,
        firstAttemptPassed: false,
        calls: [
          {
            role: "writer",
            model: "claude-opus-5-5",
            requestedModel: "claude-opus-5-5",
            ms: 1,
            inputTokens: 1,
            outputTokens: 0,
            outcome: "refused",
          },
        ],
      }),
      run({ jobMs: 120_000 }),
    ]);
    expect(summary).toMatchObject({
      config: "opus",
      language: "en",
      runs: 4,
      firstAttemptPassRate: 0.5,
      acceptedRate: 0.75,
      refusalRate: 0.25,
      truncationRate: 0,
      meanCostUsd: 0.066,
      unpricedRuns: 0,
      p50JobMs: 80_000,
      p95JobMs: 200_000,
    });
  });

  it("measures reviewer recall and false rejects, leaving failed calls out", () => {
    const [summary] = summarizeReviews([
      { config: "sonnet", caseId: "a", language: "en", shouldReject: true, rejected: true },
      { config: "sonnet", caseId: "b", language: "en", shouldReject: true, rejected: false },
      { config: "sonnet", caseId: "c", language: "he", shouldReject: false, rejected: false },
      { config: "sonnet", caseId: "d", language: "he", shouldReject: false, rejected: true },
      { config: "sonnet", caseId: "e", language: "he", shouldReject: false, rejected: null },
    ]);
    expect(summary).toEqual({ config: "sonnet", recall: 0.5, falseRejectRate: 0.5, failedCalls: 1 });
  });

  it("prices a call from its token counts, and knows when it cannot", () => {
    expect(callCost("claude-opus-5-5", 2000, 4000)).toBeCloseTo(0.088);
    expect(callCost("unknown-model", 2000, 4000)).toBeNull();
    expect(callCost("claude-opus-5-5", null, 4000)).toBeNull();
  });

  it("keeps the mean cost when a call failed unbilled or answered from an unlisted model", () => {
    const writer = run({}).calls[0]!;
    const [summary] = summarizeGeneration([
      run({}),
      // Failed before any tokens were counted: not billed.
      run({ calls: [writer, { ...writer, inputTokens: null, outputTokens: null, outcome: "error" }] }),
      // Answered by a dated snapshot: priced as the requested model.
      run({ calls: [{ ...writer, model: "claude-opus-5-5-20260915" }] }),
      // Cannot be priced at all: left out and counted.
      run({ calls: [{ ...writer, model: "mystery", requestedModel: "mystery" }] }),
    ]);
    expect(summary).toMatchObject({ meanCostUsd: 0.088, unpricedRuns: 1 });
  });

  it("takes nearest-rank percentiles", () => {
    expect(percentile([5, 1, 3, 2, 4], 50)).toBe(3);
    expect(percentile([], 95)).toBeNull();
  });

  it("gives every config a distinct blind label that does not follow config order", () => {
    const configs = ["opus-medium", "opus-high", "sonnet-high", "gpt-sol"];
    const labels = blindLabels(configs, 42);
    expect(new Set(Object.values(labels)).size).toBe(4);
    expect(blindLabels(configs, 42)).toEqual(labels);
    expect(configs.map((c) => labels[c])).not.toEqual(["Model A", "Model B", "Model C", "Model D"]);
  });
});
