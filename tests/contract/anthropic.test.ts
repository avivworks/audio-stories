import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import {
  AnthropicContentReviewer,
  AnthropicStoryGenerator,
  toProviderStory,
  type ParseMessages,
} from "@/infrastructure/llm/anthropic/adapter";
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
    generator: () => new AnthropicStoryGenerator(client.parse, "claude-opus-5"),
    reviewer: () => new AnthropicContentReviewer(client.parse, "claude-opus-5"),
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
    expect(params.model).toBe("claude-opus-5");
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
