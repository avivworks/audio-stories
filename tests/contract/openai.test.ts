import OpenAI from "openai";
import { describe, expect, it } from "vitest";
import {
  OpenAIContentReviewer,
  OpenAIStoryGenerator,
  type ResponsesParse,
} from "@/infrastructure/llm/openai/adapter";
import { toProviderStory } from "@/infrastructure/llm/provider-schema";
import type { LlmCallRecord } from "@/infrastructure/llm/telemetry";
import type { StoryRequest } from "@/interfaces/story-generator";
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
      return new OpenAI.InternalServerError(500, undefined, "server error", new Headers());
    case "timeout":
      return new OpenAI.APIConnectionTimeoutError();
    case "rate_limit":
      return new OpenAI.RateLimitError(429, undefined, "rate limited", new Headers());
    default:
      return new OpenAI.BadRequestError(400, undefined, "bad request", new Headers());
  }
};

// A Responses API answer as the SDK's parse() returns it.
const answer = (parsed: unknown, extra: Record<string, unknown> = {}) => ({
  status: "completed",
  incomplete_details: null,
  model: "gpt-6.1-sol",
  usage: { input_tokens: 1500, output_tokens: 2500 },
  output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(parsed), parsed }] }],
  output_parsed: parsed,
  ...extra,
});

const refusalAnswer = answer(null, {
  output: [{ type: "message", content: [{ type: "refusal", refusal: "I can't help with that." }] }],
});

// Scripts the SDK's responses.parse call and records what the adapter sent.
function fakeClient() {
  let next: () => Promise<unknown> = async () => {
    throw new Error("no response scripted");
  };
  const calls: { params: Record<string, unknown>; options: { signal?: AbortSignal } }[] = [];
  const parse = (async (params: Record<string, unknown>, options: { signal?: AbortSignal }) => {
    calls.push({ params, options });
    return next();
  }) as unknown as ResponsesParse;
  return {
    parse,
    calls,
    respond: (response: unknown) => (next = async () => response),
    reject: (error: Error) => (next = async () => Promise.reject(error)),
  };
}

function harness(): AiAdapterHarness & { client: ReturnType<typeof fakeClient> } {
  const client = fakeClient();
  return {
    client,
    generator: () =>
      new OpenAIStoryGenerator(client.parse, { model: "gpt-6.1-sol", effort: "medium" }, () => {}),
    reviewer: () =>
      new OpenAIContentReviewer(client.parse, { model: "gpt-6.1-sol", effort: "low" }, () => {}),
    succeedWith: (story) => client.respond(answer(toProviderStory(story))),
    succeedWithout: (story, slot) => {
      const output = toProviderStory(story);
      delete output.segments[slot];
      client.respond(answer(output));
    },
    reviewWith: (verdict) => client.respond(answer(verdict)),
    fail: (outage) =>
      outage === "refusal" ? client.respond(refusalAnswer) : client.reject(outageError(outage)),
  };
}

describeAiAdapterContract("OpenAIStoryGenerator", harness, { stories, request });

describe("OpenAI request", () => {
  it("asks for a strict schema with exactly the slots of the shape, and keeps nothing stored", async () => {
    const h = harness();
    h.succeedWith(shape3Story);
    await h.generator().generate(request(shape3Story));
    const params = h.client.calls[0]!.params as {
      model: string;
      store: boolean;
      reasoning: { effort: string };
      text: { format: { strict: boolean; schema: { properties: { segments: { required: string[] } } } } };
    };
    expect(params.model).toBe("gpt-6.1-sol");
    expect(params.store).toBe(false);
    expect(params.reasoning.effort).toBe("medium");
    expect(params.text.format.strict).toBe(true);
    expect(params.text.format.schema.properties.segments.required.sort()).toEqual(
      ["opening", "pickA1", "pickA2", "pickB1", "pickB2", "middle", "ending1", "ending2"].sort(),
    );
  });

  it("passes the caller's abort signal and reports a deadline abort as retryable", async () => {
    const h = harness();
    h.client.reject(new OpenAI.APIUserAbortError());
    const signal = new AbortController().signal;
    const result = await h.generator().generate(request(shape1Story), { signal });
    expect(h.client.calls[0]!.options.signal).toBe(signal);
    expect(result).toMatchObject({ ok: false, error: { kind: "provider", retryable: true } });
  });

  it("reports a response cut off by the output limit as a validation failure", async () => {
    const h = harness();
    h.client.respond(
      answer(null, { status: "incomplete", incomplete_details: { reason: "max_output_tokens" } }),
    );
    const result = await h.generator().generate(request(shape1Story));
    expect(result).toMatchObject({ ok: false, error: { kind: "validation" } });
  });

  it("records each call's served model, outcome and tokens", async () => {
    const records: LlmCallRecord[] = [];
    const client = fakeClient();
    client.respond(refusalAnswer);
    await new OpenAIContentReviewer(
      client.parse,
      { model: "gpt-6.1-sol" },
      (r) => void records.push(r),
    ).review(shape1Story, { ageYears: 4, contentRules: "" });
    expect(records[0]).toMatchObject({
      role: "reviewer",
      provider: "openai",
      servedModel: "gpt-6.1-sol",
      outcome: "refused",
      inputTokens: 1500,
    });
  });
});
