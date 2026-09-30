import { z } from "zod";
import { err, ok, type Result } from "@/domain/shared/result";
import { SHAPES, promptKeys, segmentKeys } from "@/domain/story/shapes";
import type { ProviderFailure, ValidationFailure } from "@/interfaces/errors";
import type { StoryRequest } from "@/interfaces/story-generator";
import { ICON_KEYS } from "@/schemas/story/v1/icons";
import { StoryDocumentSchema, type ShapeId, type StoryDocument } from "@/schemas/story/v1/story";
import type { ModelChoice } from "./config";
import type { CallObserver, LlmCallRecord } from "./telemetry";

// What every LLM adapter shares: the structured-output format sent to the provider and the
// conversion back to our story document (plan KTD3).

// What an adapter's request helper needs to know about one call.
export interface CallContext {
  role: LlmCallRecord["role"];
  choice: Pick<ModelChoice, "model" | "effort">;
  observe: CallObserver;
  signal: AbortSignal | undefined;
}

// Room for the story plus the model's thinking.
export const MAX_OUTPUT_TOKENS = 16000;
// Stops one call from outliving the job: calls normally carry a deadline-based signal as well.
export const CLIENT_TIMEOUT_MS = 120_000;

// Structured outputs need fixed object keys, so the provider format has one property per slot and
// two named options per prompt. Every field is required, which also satisfies strict schema modes.
const ProviderOption = z.object({ label: z.string(), icon: z.enum(ICON_KEYS) });
const ProviderText = z.object({ text: z.string() });
const ProviderPrompt = z.object({ text: z.string(), first: ProviderOption, second: ProviderOption });

export function providerStorySchema(shapeId: ShapeId) {
  const shape = SHAPES[shapeId];
  return z.object({
    title: z.string(),
    segments: z.object(Object.fromEntries(segmentKeys(shape).map((key) => [key, ProviderText]))),
    prompts: z.object(Object.fromEntries(promptKeys(shape).map((key) => [key, ProviderPrompt]))),
  });
}

export interface ProviderStory {
  title: string;
  segments: Record<string, { text: string }>;
  prompts: Record<string, z.infer<typeof ProviderPrompt>>;
}

export const toProviderStory = (story: StoryDocument): ProviderStory => ({
  title: story.title,
  segments: structuredClone(story.segments),
  prompts: Object.fromEntries(
    Object.entries(story.prompts).map(([key, prompt]) => [
      key,
      { text: prompt.text, first: prompt.options[0], second: prompt.options[1] },
    ]),
  ),
});

// Turns the provider's parsed output into a story document, validating both steps.
export function fromProviderStory(
  request: Pick<StoryRequest, "shape" | "language">,
  parsed: unknown,
): Result<StoryDocument, ValidationFailure> {
  const output = providerStorySchema(request.shape).safeParse(parsed);
  if (!output.success)
    return err(validation("The story did not match the requested structure", output.error));
  const candidate = {
    schemaVersion: 1,
    shape: request.shape,
    language: request.language,
    title: output.data.title,
    segments: output.data.segments,
    prompts: Object.fromEntries(
      Object.entries(output.data.prompts as Record<string, z.infer<typeof ProviderPrompt>>).map(
        ([key, prompt]) => [key, { text: prompt.text, options: [prompt.first, prompt.second] }],
      ),
    ),
  };
  const story = StoryDocumentSchema.safeParse(candidate);
  if (!story.success) return err(validation("The story failed the story schema", story.error));
  return ok(story.data);
}

export const VerdictSchema = z.object({ approved: z.boolean(), reasons: z.array(z.string()) });

export const unreadableVerdict: ProviderFailure = {
  kind: "provider",
  code: "unavailable",
  retryable: true,
  message: "Unreadable review verdict",
};

// A reviewer has no validation failures of its own: an unusable answer is a retryable provider problem.
export const asProviderFailure = (failure: ProviderFailure | ValidationFailure): ProviderFailure =>
  failure.kind === "provider"
    ? failure
    : { kind: "provider", code: "unavailable", retryable: true, message: failure.message };

export const truncated: ValidationFailure = {
  kind: "validation",
  message: "The response was cut off before it was complete",
  details: [],
};

export const refused: ProviderFailure = {
  kind: "provider",
  code: "refused",
  retryable: false,
  message: "The model declined this request",
};

// Our own deadline signal aborted the call; the job is retried later with a fresh time budget.
export const outOfTime: ProviderFailure = {
  kind: "provider",
  code: "unavailable",
  retryable: true,
  message: "The call ran out of time",
};

const validation = (message: string, error: z.ZodError): ValidationFailure => ({
  kind: "validation",
  message,
  details: error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
});
