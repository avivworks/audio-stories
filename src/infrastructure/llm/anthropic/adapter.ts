import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { err, ok, type Result } from "@/domain/shared/result";
import type { ContentReviewer, ReviewContext, ReviewVerdict } from "@/interfaces/content-reviewer";
import type { CallOptions, ProviderFailure, ValidationFailure } from "@/interfaces/errors";
import type { StoryGenerator, StoryRequest } from "@/interfaces/story-generator";
import type { StoryDocument } from "@/schemas/story/v1/story";
import type { ModelChoice } from "../config";
import {
  CLIENT_TIMEOUT_MS,
  MAX_OUTPUT_TOKENS,
  VerdictSchema,
  asProviderFailure,
  fromProviderStory,
  outOfTime,
  providerStorySchema,
  refused,
  truncated,
  unreadableVerdict,
} from "../provider-schema";
import {
  REVIEW_SYSTEM_PROMPT,
  STORY_SYSTEM_PROMPT,
  reviewUserPrompt,
  storyUserPrompt,
} from "../prompts/story";
import { logCall, type CallObserver, type LlmCallRecord } from "../telemetry";

export type ParseMessages = Anthropic["beta"]["messages"]["parse"];

// Server-side refusal fallbacks: a declined request is retried on a fallback model within the same call.
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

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
    const sent = await send(
      this.parse,
      { role: "writer", choice: this.choice, observe: this.observe, signal: options.signal },
      {
        system: STORY_SYSTEM_PROMPT,
        messages: [{ role: "user", content: storyUserPrompt(request) }],
        format: betaZodOutputFormat(providerStorySchema(request.shape)),
      },
    );
    if (!sent.ok) return sent;
    return fromProviderStory(request, sent.value.parsed_output);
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
    return verdict.success ? ok(verdict.data) : err(unreadableVerdict);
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
        max_tokens: MAX_OUTPUT_TOKENS,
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

  const outcome =
    message.stop_reason === "refusal" ? "refused" : message.stop_reason === "max_tokens" ? "truncated" : "ok";
  record({
    servedModel: message.model ?? null,
    outcome,
    refusalCategory:
      (message as { stop_details?: { category?: string | null } | null }).stop_details?.category ?? null,
    inputTokens: message.usage?.input_tokens ?? null,
    outputTokens: message.usage?.output_tokens ?? null,
  });
  if (outcome === "refused") return err(refused);
  if (outcome === "truncated") return err(truncated);
  return ok(message);
}

// Most specific first, so retryable and non-retryable failures stay distinct (plan R31).
function toFailure(error: unknown): ProviderFailure | ValidationFailure {
  if (error instanceof Anthropic.APIUserAbortError) return outOfTime;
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
