import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { err, ok, type Result } from "@/domain/shared/result";
import { SHAPES, promptKeys, segmentKeys } from "@/domain/story/shapes";
import type { ContentReviewer, ReviewContext, ReviewVerdict } from "@/interfaces/content-reviewer";
import type { CallOptions, ProviderFailure, ValidationFailure } from "@/interfaces/errors";
import type { StoryGenerator, StoryRequest } from "@/interfaces/story-generator";
import { ICON_KEYS } from "@/schemas/story/v1/icons";
import { StoryDocumentSchema, type ShapeId, type StoryDocument } from "@/schemas/story/v1/story";
import {
  REVIEW_SYSTEM_PROMPT,
  STORY_SYSTEM_PROMPT,
  reviewUserPrompt,
  storyUserPrompt,
} from "../prompts/story";
import type { ModelChoice } from "../config";
import { logCall, type CallObserver, type LlmCallRecord } from "../telemetry";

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

// Stops one call from outliving the job: calls normally carry a deadline-based signal as well.
const CLIENT_TIMEOUT_MS = 120_000;

type Choice = Pick<ModelChoice, "model" | "effort">;

export class AnthropicStoryGenerator implements StoryGenerator {
  constructor(
    private readonly parse: ParseMessages,
    private readonly choice: Choice,
    private readonly observe: CallObserver = logCall,
  ) {}

  async generate(
    request: StoryRequest,
    options: CallOptions = {},
  ): Promise<Result<StoryDocument, ProviderFailure | ValidationFailure>> {
    const schema = providerStorySchema(request.shape);
    const sent = await send(
      this.parse,
      { role: "writer", choice: this.choice, observe: this.observe, signal: options.signal },
      {
        system: STORY_SYSTEM_PROMPT,
        messages: [{ role: "user", content: storyUserPrompt(request) }],
        format: betaZodOutputFormat(schema),
      },
    );
    if (!sent.ok) return sent;
    const output = schema.safeParse(sent.value.parsed_output);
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
    private readonly choice: Choice,
    private readonly observe: CallObserver = logCall,
  ) {}

  async review(
    story: StoryDocument,
    context: ReviewContext,
    options: CallOptions = {},
  ): Promise<Result<ReviewVerdict, ProviderFailure>> {
    const sent = await send(
      this.parse,
      { role: "reviewer", choice: this.choice, observe: this.observe, signal: options.signal },
      {
        system: REVIEW_SYSTEM_PROMPT,
        messages: [{ role: "user", content: reviewUserPrompt(story, context) }],
        format: betaZodOutputFormat(VerdictSchema),
      },
    );
    if (!sent.ok) return err(asProviderFailure(sent.error));
    const verdict = VerdictSchema.safeParse(sent.value.parsed_output);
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

// One SDK client for every Anthropic role. The key comes from ANTHROPIC_API_KEY unless given.
// One quick SDK retry covers brief overloads; longer outages are retried by the job queue.
export function anthropicParse(apiKey?: string): ParseMessages {
  const client = new Anthropic({ ...(apiKey && { apiKey }), timeout: CLIENT_TIMEOUT_MS, maxRetries: 1 });
  return client.beta.messages.parse.bind(client.beta.messages) as ParseMessages;
}

type ParsedMessage = Awaited<ReturnType<ParseMessages>>;

// Sends one structured request, records the call, and turns stop reasons and SDK errors into failures.
async function send(
  parse: ParseMessages,
  call: {
    role: LlmCallRecord["role"];
    choice: Choice;
    observe: CallObserver;
    signal: AbortSignal | undefined;
  },
  body: {
    system: string;
    messages: { role: "user"; content: string }[];
    format: ReturnType<typeof betaZodOutputFormat>;
  },
): Promise<Result<ParsedMessage, ProviderFailure | ValidationFailure>> {
  const started = Date.now();
  const record = (fields: Partial<LlmCallRecord>) =>
    call.observe({
      role: call.role,
      provider: "anthropic",
      requestedModel: call.choice.model,
      servedModel: null,
      outcome: "error",
      refusalCategory: null,
      inputTokens: null,
      outputTokens: null,
      ms: Date.now() - started,
      ...fields,
    });

  let message: ParsedMessage;
  try {
    message = await parse(
      {
        model: call.choice.model,
        max_tokens: MAX_TOKENS,
        betas: [FALLBACK_BETA],
        fallbacks: "default",
        system: body.system,
        messages: body.messages,
        output_config: { ...(call.choice.effort && { effort: call.choice.effort }), format: body.format },
      },
      { signal: call.signal },
    );
  } catch (error) {
    const failure = toFailure(error);
    record({ error: failure.message });
    return err(failure);
  }

  const stop = stopFailure(message.stop_reason);
  record({
    servedModel: message.model ?? null,
    outcome:
      message.stop_reason === "refusal"
        ? "refused"
        : message.stop_reason === "max_tokens"
          ? "truncated"
          : "ok",
    refusalCategory:
      (message as { stop_details?: { category?: string | null } | null }).stop_details?.category ?? null,
    inputTokens: message.usage?.input_tokens ?? null,
    outputTokens: message.usage?.output_tokens ?? null,
  });
  return stop ? err(stop) : ok(message);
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
  // Our own deadline signal aborted the call; the job is retried later with a fresh time budget.
  if (error instanceof Anthropic.APIUserAbortError) {
    return { kind: "provider", code: "unavailable", retryable: true, message: "The call ran out of time" };
  }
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
