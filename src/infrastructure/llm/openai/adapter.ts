import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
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

// OpenAI Responses API adapter: the bake-off challenger and a failover for the Anthropic adapter
// (decision T-18). Same prompts, same provider schema, same failure mapping.

export type ResponsesParse = OpenAI["responses"]["parse"];

type Choice = Pick<ModelChoice, "model" | "effort">;

export class OpenAIStoryGenerator implements StoryGenerator {
  constructor(
    private readonly parse: ResponsesParse,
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
        instructions: STORY_SYSTEM_PROMPT,
        input: storyUserPrompt(request),
        format: zodTextFormat(providerStorySchema(request.shape), "story"),
      },
    );
    if (!sent.ok) return sent;
    return fromProviderStory(request, sent.value);
  }
}

export class OpenAIContentReviewer implements ContentReviewer {
  constructor(
    private readonly parse: ResponsesParse,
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
        instructions: REVIEW_SYSTEM_PROMPT,
        input: reviewUserPrompt(story, context),
        format: zodTextFormat(VerdictSchema, "verdict"),
      },
    );
    if (!sent.ok) return err(asProviderFailure(sent.error));
    const verdict = VerdictSchema.safeParse(sent.value);
    return verdict.success ? ok(verdict.data) : err(unreadableVerdict);
  }
}

// One SDK client for every OpenAI role. The key comes from OPENAI_API_KEY unless given.
export function openaiParse(apiKey?: string): ResponsesParse {
  const client = new OpenAI({ ...(apiKey && { apiKey }), timeout: CLIENT_TIMEOUT_MS, maxRetries: 1 });
  return client.responses.parse.bind(client.responses) as ResponsesParse;
}

// Sends one structured request, records the call, and returns the parsed output or a failure.
async function send(
  parse: ResponsesParse,
  call: {
    role: LlmCallRecord["role"];
    choice: Choice;
    observe: CallObserver;
    signal: AbortSignal | undefined;
  },
  body: { instructions: string; input: string; format: ReturnType<typeof zodTextFormat> },
): Promise<Result<unknown, ProviderFailure | ValidationFailure>> {
  const started = Date.now();
  const record = (fields: Partial<LlmCallRecord>) =>
    call.observe({
      role: call.role,
      provider: "openai",
      requestedModel: call.choice.model,
      servedModel: null,
      outcome: "error",
      refusalCategory: null,
      inputTokens: null,
      outputTokens: null,
      ms: Date.now() - started,
      ...fields,
    });

  let response: Awaited<ReturnType<ResponsesParse>>;
  try {
    response = await parse(
      {
        model: call.choice.model,
        instructions: body.instructions,
        input: body.input,
        text: { format: body.format },
        max_output_tokens: MAX_OUTPUT_TOKENS,
        ...(call.choice.effort && { reasoning: { effort: call.choice.effort } }),
        // Parent-supplied details about a child are not kept on the provider side.
        store: false,
      },
      { signal: call.signal },
    );
  } catch (error) {
    const failure = toFailure(error);
    record({ error: failure.message });
    return err(failure);
  }

  const refusal = response.output
    .flatMap((item) => (item.type === "message" ? item.content : []))
    .find((content) => content.type === "refusal");
  const outcome = refusal
    ? "refused"
    : response.status === "incomplete" && response.incomplete_details?.reason === "max_output_tokens"
      ? "truncated"
      : "ok";
  record({
    servedModel: response.model ?? null,
    outcome,
    inputTokens: response.usage?.input_tokens ?? null,
    outputTokens: response.usage?.output_tokens ?? null,
  });
  if (outcome === "refused") return err(refused);
  if (outcome === "truncated") return err(truncated);
  return ok(response.output_parsed);
}

// Most specific first, so retryable and non-retryable failures stay distinct (plan R31).
function toFailure(error: unknown): ProviderFailure | ValidationFailure {
  if (error instanceof OpenAI.APIUserAbortError) return outOfTime;
  if (error instanceof OpenAI.APIConnectionError) {
    return { kind: "provider", code: "unavailable", retryable: true, message: error.message };
  }
  if (error instanceof OpenAI.RateLimitError) {
    return { kind: "provider", code: "rate_limited", retryable: true, message: error.message };
  }
  if (error instanceof OpenAI.APIError) {
    const retryable = error.status === 408 || error.status === 409 || (error.status ?? 0) >= 500;
    return {
      kind: "provider",
      code: retryable ? "unavailable" : "rejected",
      retryable,
      message: error.message,
    };
  }
  if (error instanceof OpenAI.OpenAIError) {
    // Raised by the SDK when the output does not parse against the requested format.
    return { kind: "validation", message: error.message, details: [] };
  }
  throw error;
}
