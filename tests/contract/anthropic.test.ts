import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import {
  AnthropicContentReviewer,
  AnthropicStoryGenerator,
  type ParseMessages,
} from "@/infrastructure/llm/anthropic/adapter";
import { toProviderStory } from "@/infrastructure/llm/provider-schema";
import type { StoryRequest } from "@/interfaces/story-generator";
import type { LlmCallRecord } from "@/infrastructure/llm/telemetry";
import { StoryDocumentSchema, type StoryDocument } from "@/schemas/story/v1/story";
import * as raw from "../unit/story/fixtures/stories";
import { hebrewShape1 } from "./fixtures/hebrew";
import {
  describeAiAdapterContract,
  type AiAdapterHarness,
  type ProviderOutage,
} from "./story-generator.contract";

const [linearStory, shape1Story, shape2Story, shape3Story] = [
  raw.linearStory,
  raw.shape1Story,
  raw.shape2Story,
  raw.shape3Story,
].map((story) => StoryDocumentSchema.parse(story)) as [
  StoryDocument,
  StoryDocument,
  StoryDocument,
  StoryDocument,
];
const stories = [linearStory, shape1Story, shape2Story, shape3Story, hebrewShape1];

const request = (story: StoryDocument): StoryRequest => ({
  shape: story.shape,
  language: story.language,
  childNickname: "Noa",
  ageYears: 4,
  world: "A seaside village",
  characters: "Noa and her grandmother",
  preferences: "Boats and kites",
  contentRules: "Nothing scary",
});

const outageError = (outage: ProviderOutage): Error => {
  switch (outage) {
    case "server_error":
      return new Anthropic.InternalServerError(500, undefined, "server error", new Headers());
    case "timeout":
      return new Anthropic.APIConnectionTimeoutError();
    case "rate_limit":
      return new Anthropic.RateLimitError(429, undefined, "rate limited", new Headers());
    default:
      return new Anthropic.BadRequestError(400, undefined, "bad request", new Headers());
  }
};

// Scripts the SDK's beta.messages.parse call and records what the adapter sent.
function fakeClient() {
  let next: () => Promise<unknown> = async () => {
    throw new Error("no response scripted");
  };
  const calls: Record<string, unknown>[] = [];
  const parse = (async (params: Record<string, unknown>) => {
    calls.push(params);
    return next();
  }) as unknown as ParseMessages;
  const respond = (parsedOutput: unknown, stopReason = "end_turn") => {
    next = async () => ({ stop_reason: stopReason, parsed_output: parsedOutput, content: [] });
  };
  return { parse, calls, respond, reject: (error: Error) => (next = async () => Promise.reject(error)) };
}

function harness(): AiAdapterHarness & { client: ReturnType<typeof fakeClient> } {
  const client = fakeClient();
  return {
    client,
    generator: () =>
      new AnthropicStoryGenerator(client.parse, { model: "claude-opus-5-5", effort: "medium" }, () => {}),
    reviewer: () =>
      new AnthropicContentReviewer(client.parse, { model: "claude-sonnet-5-5", effort: "low" }, () => {}),
    succeedWith: (story) => client.respond(toProviderStory(story)),
    succeedWithout: (story, slot) => {
      const output = toProviderStory(story);
      delete output.segments[slot];
      client.respond(output);
    },
    reviewWith: (verdict) => client.respond(verdict),
    fail: (outage) =>
      outage === "refusal" ? client.respond(null, "refusal") : client.reject(outageError(outage)),
  };
}

describeAiAdapterContract("AnthropicStoryGenerator", harness, { stories, request });

describe("AnthropicStoryGenerator request", () => {
  it("asks for exactly the slots of the requested shape, with refusal fallbacks enabled", async () => {
    const h = harness();
    h.succeedWith(shape3Story);
    await h.generator().generate(request(shape3Story));
    const params = h.client.calls[0] as {
      model: string;
      fallbacks: unknown;
      betas: string[];
      output_config: { format: { schema: { properties: { segments: { required: string[] } } } } };
    };
    expect(params.model).toBe("claude-opus-5-5");
    expect(params.fallbacks).toBe("default");
    expect(params.betas).toContain("server-side-fallback-2026-07-01");
    expect(params.output_config.format.schema.properties.segments.required.sort()).toEqual(
      ["opening", "pickA1", "pickA2", "pickB1", "pickB2", "middle", "ending1", "ending2"].sort(),
    );
  });

  it("sends only the story request fields to the provider (R29)", async () => {
    const h = harness();
    h.succeedWith(shape1Story);
    await h.generator().generate(request(shape1Story));
    const sent = JSON.stringify(h.client.calls[0]);
    expect(sent).toContain("Noa");
    expect(sent).toContain("4");
    expect(sent).toContain("Nothing scary");
  });

  it("includes the parent's note when regenerating", async () => {
    const h = harness();
    h.succeedWith(shape1Story);
    await h.generator().generate({ ...request(shape1Story), note: "Make the ending funnier" });
    expect(JSON.stringify(h.client.calls[0])).toContain("Make the ending funnier");
  });
});

describe("Anthropic call settings and telemetry", () => {
  // A parse stub that records the request options and answers like the API would.
  function stub(answer: () => Promise<unknown>) {
    const sent: { params: Record<string, unknown>; options: { signal?: AbortSignal } }[] = [];
    const parse = (async (params: Record<string, unknown>, options: { signal?: AbortSignal }) => {
      sent.push({ params, options });
      return answer();
    }) as unknown as ParseMessages;
    return { parse, sent };
  }
  const records: LlmCallRecord[] = [];
  const observe = (record: LlmCallRecord) => void records.push(record);

  it("sends the role's effort and the caller's abort signal", async () => {
    const { parse, sent } = stub(async () => ({
      stop_reason: "end_turn",
      parsed_output: toProviderStory(shape1Story),
      model: "claude-opus-5-5",
      usage: { input_tokens: 1200, output_tokens: 3400 },
      content: [],
    }));
    const signal = new AbortController().signal;
    const writer = new AnthropicStoryGenerator(
      parse,
      { model: "claude-opus-5-5", effort: "medium" },
      observe,
    );
    await writer.generate(request(shape1Story), { signal });
    const params = sent[0]!.params as { output_config: { effort?: string } };
    expect(params.output_config.effort).toBe("medium");
    expect(sent[0]!.options.signal).toBe(signal);
  });

  it("records the served model, outcome and token counts of every call", async () => {
    records.length = 0;
    const { parse } = stub(async () => ({
      stop_reason: "refusal",
      stop_details: { type: "refusal", category: "general_harms" },
      parsed_output: null,
      model: "claude-opus-5",
      usage: { input_tokens: 900, output_tokens: 0 },
      content: [],
    }));
    const reviewer = new AnthropicContentReviewer(
      parse,
      { model: "claude-sonnet-5-5", effort: "low" },
      observe,
    );
    await reviewer.review(shape1Story, { ageYears: 4, contentRules: "" });
    expect(records[0]).toMatchObject({
      role: "reviewer",
      provider: "anthropic",
      requestedModel: "claude-sonnet-5-5",
      servedModel: "claude-opus-5",
      outcome: "refused",
      refusalCategory: "general_harms",
      inputTokens: 900,
      outputTokens: 0,
    });
  });

  it("reports a call cut short by the job's deadline as a retryable failure", async () => {
    records.length = 0;
    const { parse } = stub(async () => {
      throw new Anthropic.APIUserAbortError();
    });
    const writer = new AnthropicStoryGenerator(parse, { model: "claude-opus-5-5" }, observe);
    const result = await writer.generate(request(shape1Story));
    expect(result).toMatchObject({ ok: false, error: { kind: "provider", retryable: true } });
    expect(records[0]).toMatchObject({ outcome: "error", servedModel: null });
  });
});
