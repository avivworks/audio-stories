import { transition } from "@/domain/story/lifecycle";
import type { LanguageProfile } from "@/domain/story/language";
import { validateStory, type RuleFailure } from "@/domain/story/rules";
import type { ContentReviewer } from "@/interfaces/content-reviewer";
import type { CallOptions, ProviderFailure, ValidationFailure } from "@/interfaces/errors";
import type { Job, StoryRepository, VersionRecord } from "@/interfaces/repositories";
import type { StoryGenerator, StoryRequest } from "@/interfaces/story-generator";
import type { AgeYears } from "@/schemas/profile";
import type { Language, StoryDocument } from "@/schemas/story/v1/story";
import { RetryableJobError } from "./errors";
import type { RunContext } from "./runner";

export interface GenerateDeps {
  stories: StoryRepository;
  generator: StoryGenerator;
  reviewer: ContentReviewer;
  languages: Record<Language, LanguageProfile>;
}

// Baseline stories are not personalized; they are written for a generic young listener.
const BASELINE_LISTENER = { nickname: "our little listener", ageYears: 4 as AgeYears };

// What the parent sees when generation fails (plan R18, R31).
export interface GenerationFailure {
  kind: "provider" | "validation" | "rules" | "review";
  retryable: boolean;
  message: string;
  reasons: string[];
}

type Attempt = { ok: true; story: StoryDocument } | { ok: false; failure: GenerationFailure };

export interface CheckedGeneration {
  result: Attempt;
  // Every attempt in order; the second exists only when the first failed the rules or the review.
  attempts: Attempt[];
  // The automatic rewrite was due but skipped, because the invocation was about to end.
  outOfTime?: boolean;
}

// When the calls must be done by; without a deadline (evaluation runs) calls are not time-limited.
export interface GenerationTiming {
  deadline?: number;
  now?: () => number;
}

// Time one attempt (a writer call and a review call) needs to be worth starting.
export const ATTEMPT_BUDGET_MS = 150_000;

const remainingMs = (timing: GenerationTiming) =>
  timing.deadline === undefined ? Infinity : timing.deadline - (timing.now ?? Date.now)();

// Each call is aborted when the deadline passes.
const callOptions = (timing: GenerationTiming): CallOptions =>
  timing.deadline === undefined ? {} : { signal: AbortSignal.timeout(Math.max(1, remainingMs(timing))) };

// generate → rule checks → safety review, regenerating once with the reasons as a note (plan KTD4).
// Shared by the generation job and the evaluation suite, so both measure the same pipeline.
export async function generateWithChecks(
  request: StoryRequest,
  deps: Omit<GenerateDeps, "stories">,
  timing: GenerationTiming = {},
): Promise<CheckedGeneration> {
  const first = await attemptOnce(request, deps, timing);
  if (first.ok || (first.failure.kind !== "rules" && first.failure.kind !== "review")) {
    return { result: first, attempts: [first] };
  }
  if (remainingMs(timing) < ATTEMPT_BUDGET_MS) return { result: first, attempts: [first], outOfTime: true };
  const note = [request.note, `The previous draft was rejected: ${first.failure.reasons.join("; ")}`]
    .filter(Boolean)
    .join("\n");
  const second = await attemptOnce({ ...request, note }, deps, timing);
  return { result: second, attempts: [first, second] };
}

export async function generateVersion(job: Job, deps: GenerateDeps, context: RunContext = {}): Promise<void> {
  const read = await deps.stories.getVersion(job.versionId);
  if (!read.ok) throw new Error(read.error.message);
  const version = read.value;
  // A retried or duplicated job for a version that already moved on has nothing left to do.
  if (version.state !== "generating") return;

  const timing: GenerationTiming = { deadline: context.deadline };
  // Too little of this invocation is left for even one attempt: run it in the next one instead.
  if (remainingMs(timing) < ATTEMPT_BUDGET_MS) throw new RetryableJobError("Not enough time left to start");

  const child = (await deps.stories.getChildForVersion(version.id)) ?? BASELINE_LISTENER;
  const request: StoryRequest = {
    shape: version.shape,
    language: version.language,
    childNickname: child.nickname,
    ageYears: child.ageYears,
    world: version.inputs.world,
    characters: version.inputs.characters,
    preferences: version.inputs.preferences,
    contentRules: version.inputs.contentRules,
    note: version.inputs.note,
  };

  const { result: attempt, outOfTime } = await generateWithChecks(request, deps, timing);

  // A fresh invocation has time for a full generation, with its own automatic rewrite. On the last
  // attempt there is none, so the first draft's rules or review failure is recorded below instead.
  if (outOfTime && job.attempts < job.maxAttempts) {
    throw new RetryableJobError("Not enough time left for the automatic rewrite");
  }
  if (attempt.ok) {
    await moveTo(deps, version, "generation_succeeded", { document: attempt.story, failure: null });
  } else if (attempt.failure.kind === "provider" && attempt.failure.retryable) {
    throw new RetryableJobError(attempt.failure.message);
  } else {
    await moveTo(deps, version, "generation_failed", { failure: attempt.failure });
  }
}

// Called when a retryable generation failure runs out of attempts.
export async function giveUpGeneration(job: Job, message: string, deps: Pick<GenerateDeps, "stories">) {
  const read = await deps.stories.getVersion(job.versionId);
  if (!read.ok || read.value.state !== "generating") return;
  const failure: GenerationFailure = { kind: "provider", retryable: true, message, reasons: [] };
  await moveTo(deps, read.value, "generation_failed", { failure });
}

async function attemptOnce(
  request: StoryRequest,
  deps: Omit<GenerateDeps, "stories">,
  timing: GenerationTiming,
): Promise<Attempt> {
  const generated = await deps.generator.generate(request, callOptions(timing));
  if (!generated.ok) return { ok: false, failure: fromPortFailure(generated.error) };

  const rules = validateStory(generated.value, deps.languages);
  if (!rules.ok) {
    return {
      ok: false,
      failure: {
        kind: "rules",
        retryable: true,
        message: "The story did not follow the story rules",
        reasons: rules.failures.map(describeRule),
      },
    };
  }

  const review = await deps.reviewer.review(
    rules.story,
    { ageYears: request.ageYears, contentRules: request.contentRules },
    callOptions(timing),
  );
  if (!review.ok) return { ok: false, failure: fromPortFailure(review.error) };
  if (!review.value.approved) {
    return {
      ok: false,
      failure: {
        kind: "review",
        retryable: true,
        message: "The safety review rejected the story",
        reasons: review.value.reasons,
      },
    };
  }
  return { ok: true, story: rules.story };
}

async function moveTo(
  deps: Pick<GenerateDeps, "stories">,
  version: VersionRecord,
  event: "generation_succeeded" | "generation_failed",
  changes: { document?: StoryDocument; failure: GenerationFailure | null },
) {
  const next = transition(version.state, event);
  if (!next.ok) throw new Error(next.error.message);
  // A no-op if the version moved on meanwhile (the parent regenerated it, or a duplicate run finished).
  await deps.stories.updateVersion(version.id, { state: next.value, ...changes }, version.state);
}

const describeRule = (failure: RuleFailure) =>
  failure.slot ? `${failure.slot}: ${failure.message}` : failure.message;

const fromPortFailure = (failure: ProviderFailure | ValidationFailure): GenerationFailure =>
  failure.kind === "provider"
    ? { kind: "provider", retryable: failure.retryable, message: failure.message, reasons: [] }
    : { kind: "validation", retryable: true, message: failure.message, reasons: failure.details };
