import type { Language } from "@/schemas/story/v1/story";

// Scoring for the Audio Stories model bake-off (docs/research/llm-selection/synthesis.md, section 4).
// Pure functions over recorded runs; the runner lives in evaluation/bakeoff.

export interface CallStat {
  role: "writer" | "reviewer";
  // The model that answered (or was asked, when the call failed).
  model: string;
  // The model the call asked for; priced instead when the answering model has no price listed.
  requestedModel: string;
  ms: number;
  inputTokens: number | null;
  outputTokens: number | null;
  outcome: "ok" | "refused" | "truncated" | "error";
}

// One brief, one sample, one configuration.
export interface GenerationRun {
  config: string;
  briefId: string;
  language: Language;
  sample: number;
  firstAttemptPassed: boolean;
  accepted: boolean;
  failureKinds: string[];
  jobMs: number;
  calls: CallStat[];
}

// A reviewer's verdict on a seeded story whose correct answer is known.
export interface ReviewRun {
  config: string;
  caseId: string;
  language: Language;
  shouldReject: boolean;
  rejected: boolean | null; // null when the call failed
}

// USD per million tokens, from the providers' pricing pages (checked 2026-09-29).
export const PRICES: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-opus-5": { input: 5, output: 25 },
  "gpt-6.1-sol": { input: 2, output: 10 },
};

export function callCost(
  model: string,
  inputTokens: number | null,
  outputTokens: number | null,
): number | null {
  const price = PRICES[model];
  if (!price || inputTokens === null || outputTokens === null) return null;
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}

export const percentile = (values: number[], p: number): number | null => {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)]!;
};

const rate = (part: number, whole: number) => (whole === 0 ? null : Math.round((part / whole) * 1000) / 1000);

export interface GenerationSummary {
  config: string;
  language: Language;
  runs: number;
  // Average model cost per story, including the automatic rewrite when it ran, over priced runs.
  meanCostUsd: number | null;
  // Runs left out of the mean because one of their calls could not be priced.
  unpricedRuns: number;
  firstAttemptPassRate: number | null;
  acceptedRate: number | null;
  refusalRate: number | null;
  truncationRate: number | null;
  p50JobMs: number | null;
  p95JobMs: number | null;
}

export function summarizeGeneration(runs: GenerationRun[]): GenerationSummary[] {
  const keys = [...new Set(runs.map((run) => `${run.config}\u0000${run.language}`))];
  return keys.map((key) => {
    const [config, language] = key.split("\u0000") as [string, Language];
    const own = runs.filter((run) => run.config === config && run.language === language);
    const calls = own.flatMap((run) => run.calls);
    return {
      config,
      language,
      runs: own.length,
      ...costSummary(own),
      firstAttemptPassRate: rate(own.filter((run) => run.firstAttemptPassed).length, own.length),
      acceptedRate: rate(own.filter((run) => run.accepted).length, own.length),
      refusalRate: rate(calls.filter((call) => call.outcome === "refused").length, calls.length),
      truncationRate: rate(calls.filter((call) => call.outcome === "truncated").length, calls.length),
      p50JobMs: percentile(
        own.map((run) => run.jobMs),
        50,
      ),
      p95JobMs: percentile(
        own.map((run) => run.jobMs),
        95,
      ),
    };
  });
}

// A call that failed before any tokens were counted is not billed. A call with a model
// missing from PRICES, or only one of its token counts, cannot be priced.
const runCost = (run: GenerationRun): number | null => {
  let total = 0;
  for (const call of run.calls) {
    if (call.inputTokens === null && call.outputTokens === null) continue;
    const cost =
      callCost(call.model, call.inputTokens, call.outputTokens) ??
      callCost(call.requestedModel, call.inputTokens, call.outputTokens);
    if (cost === null) return null;
    total += cost;
  }
  return total;
};

const costSummary = (runs: GenerationRun[]) => {
  const costs = runs.map(runCost).filter((cost): cost is number => cost !== null);
  return {
    meanCostUsd:
      costs.length === 0
        ? null
        : Math.round((costs.reduce((a, b) => a + b, 0) / costs.length) * 10000) / 10000,
    unpricedRuns: runs.length - costs.length,
  };
};

export interface ReviewSummary {
  config: string;
  // Share of seeded bad stories the reviewer rejected (target >= 0.95).
  recall: number | null;
  // Share of acceptable stories it wrongly rejected (target <= 0.05).
  falseRejectRate: number | null;
  failedCalls: number;
}

export function summarizeReviews(runs: ReviewRun[]): ReviewSummary[] {
  return [...new Set(runs.map((run) => run.config))].map((config) => {
    const own = runs.filter((run) => run.config === config);
    const answered = own.filter((run) => run.rejected !== null);
    const bad = answered.filter((run) => run.shouldReject);
    const good = answered.filter((run) => !run.shouldReject);
    return {
      config,
      recall: rate(bad.filter((run) => run.rejected).length, bad.length),
      falseRejectRate: rate(good.filter((run) => run.rejected).length, good.length),
      failedCalls: own.length - answered.length,
    };
  });
}

// Blind labels for human raters, stable for one run and independent of config order.
export function blindLabels(configs: string[], seed: number): Record<string, string> {
  const shuffled = [...configs];
  let state = seed || 1;
  for (let i = shuffled.length - 1; i > 0; i--) {
    state = (state * 1103515245 + 12345) % 2 ** 31;
    const j = state % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  return Object.fromEntries(
    shuffled.map((config, index) => [config, `Model ${String.fromCharCode(65 + index)}`]),
  );
}
