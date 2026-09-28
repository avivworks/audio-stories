import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { err, ok, type Result } from "@/domain/shared/result";
import { SHAPES, promptKeys, segmentKeys } from "@/domain/story/shapes";
import type { ContentReviewer, ReviewContext, ReviewVerdict } from "@/interfaces/content-reviewer";
import type { ProviderFailure, ValidationFailure } from "@/interfaces/errors";
import type { StoryGenerator, StoryRequest } from "@/interfaces/story-generator";
import { ICON_KEYS } from "@/schemas/story/v1/icons";
import { StoryDocumentSchema, type ShapeId, type StoryDocument } from "@/schemas/story/v1/story";
import {
  REVIEW_SYSTEM_PROMPT,
  STORY_SYSTEM_PROMPT,
  reviewUserPrompt,
  storyUserPrompt,
} from "../prompts/story";

export type ParseMessages = Anthropic["beta"]["messages"]["parse"];

// Server-side refusal fallbacks: a declined request is retried on a fallback model within the same call.
const FALLBACK_BETA = "server-side-fallback-2026-07-01";
const MAX_TOKENS = 16000;

// Structured outputs need fixed object keys, so the provider format has one property per slot and
// two named options per prompt. It is converted to the story document afterwards.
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

const VerdictSchema = z.object({ approved: z.boolean(), reasons: z.array(z.string()) });

export class AnthropicStoryGenerator implements StoryGenerator {
  constructor(
    private readonly parse: ParseMessages,
    private readonly model: string,
  ) {}

  async generate(request: StoryRequest): Promise<Result<StoryDocument, ProviderFailure | ValidationFailure>> {
    const schema = providerStorySchema(request.shape);
    let message;
    try {
      message = await this.parse({
        model: this.model,
        max_tokens: MAX_TOKENS,
        betas: [FALLBACK_BETA],
        fallbacks: "default",
        system: STORY_SYSTEM_PROMPT,
        messages: [{ role: "user", content: storyUserPrompt(request) }],
        output_config: { format: betaZodOutputFormat(schema) },
      });
    } catch (error) {
      return err(toFailure(error));
    }

    const stop = stopFailure(message.stop_reason);
    if (stop) return err(stop);
    const output = schema.safeParse(message.parsed_output);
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
}

export class AnthropicContentReviewer implements ContentReviewer {
  constructor(
    private readonly parse: ParseMessages,
    private readonly model: string,
  ) {}

  async review(
    story: StoryDocument,
    context: ReviewContext,
  ): Promise<Result<ReviewVerdict, ProviderFailure>> {
    let message;
    try {
      message = await this.parse({
        model: this.model,
        max_tokens: MAX_TOKENS,
        betas: [FALLBACK_BETA],
        fallbacks: "default",
        system: REVIEW_SYSTEM_PROMPT,
        messages: [{ role: "user", content: reviewUserPrompt(story, context) }],
        output_config: { format: betaZodOutputFormat(VerdictSchema) },
      });
    } catch (error) {
      return err(asProviderFailure(toFailure(error)));
    }
    const stop = stopFailure(message.stop_reason);
    if (stop) return err(asProviderFailure(stop));
    const verdict = VerdictSchema.safeParse(message.parsed_output);
    if (!verdict.success) {
      return err({
        kind: "provider",
        code: "unavailable",
        retryable: true,
        message: "Unreadable review verdict",
      });
    }
    return ok(verdict.data);
  }
}

// Builds both adapters on one SDK client. The key comes from ANTHROPIC_API_KEY unless given.
export function createAnthropicAdapters(options: { model: string; apiKey?: string }) {
  const client = new Anthropic(options.apiKey ? { apiKey: options.apiKey } : {});
  const parse = client.beta.messages.parse.bind(client.beta.messages) as ParseMessages;
  return {
    generator: new AnthropicStoryGenerator(parse, options.model),
    reviewer: new AnthropicContentReviewer(parse, options.model),
  };
}

function stopFailure(stopReason: string | null): ProviderFailure | ValidationFailure | null {
  if (stopReason === "refusal") {
    return {
      kind: "provider",
      code: "refused",
      retryable: false,
      message: "The model declined this request",
    };
  }
  if (stopReason === "max_tokens") {
    return { kind: "validation", message: "The response was cut off before it was complete", details: [] };
  }
  return null;
}

// Most specific first, so retryable and non-retryable failures stay distinct (plan R31).
function toFailure(error: unknown): ProviderFailure | ValidationFailure {
  if (error instanceof Anthropic.APIConnectionError) {
    return { kind: "provider", code: "unavailable", retryable: true, message: error.message };
  }
  if (error instanceof Anthropic.RateLimitError) {
    return { kind: "provider", code: "rate_limited", retryable: true, message: error.message };
  }
  if (error instanceof Anthropic.APIError) {
    const retryable = error.status === 408 || error.status === 409 || (error.status ?? 0) >= 500;
    return {
      kind: "provider",
      code: retryable ? "unavailable" : "rejected",
      retryable,
      message: error.message,
    };
  }
  if (error instanceof Anthropic.AnthropicError) {
    // Raised by the SDK when the response does not parse against the requested format.
    return { kind: "validation", message: error.message, details: [] };
  }
  throw error;
}

const asProviderFailure = (failure: ProviderFailure | ValidationFailure): ProviderFailure =>
  failure.kind === "provider"
    ? failure
    : { kind: "provider", code: "unavailable", retryable: true, message: failure.message };

const validation = (message: string, error: z.ZodError): ValidationFailure => ({
  kind: "validation",
  message,
  details: error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
});
