// Contract every StoryGenerator / ContentReviewer adapter must pass (plan KTD3).
// An adapter test supplies a harness that scripts the provider's responses.
import { describe, expect, it } from "vitest";
import type { ContentReviewer, ReviewVerdict } from "@/interfaces/content-reviewer";
import type { StoryGenerator, StoryRequest } from "@/interfaces/story-generator";
import type { StoryDocument } from "@/schemas/story/v1/story";

export type ProviderOutage = "server_error" | "timeout" | "rate_limit" | "bad_request" | "refusal";

export interface AiAdapterHarness {
  generator(): StoryGenerator;
  reviewer(): ContentReviewer;
  // The provider returns this story.
  succeedWith(story: StoryDocument): void;
  // The provider returns this story with one slot missing.
  succeedWithout(story: StoryDocument, slot: string): void;
  // The provider returns this review verdict.
  reviewWith(verdict: ReviewVerdict): void;
  fail(outage: ProviderOutage): void;
}

export function describeAiAdapterContract(
  name: string,
  setup: () => AiAdapterHarness,
  fixtures: { stories: StoryDocument[]; request: (story: StoryDocument) => StoryRequest },
) {
  describe(`${name} satisfies the AI adapter contract`, () => {
    it.each(fixtures.stories.map((story) => [`${story.shape}/${story.language}`, story] as const))(
      "returns a schema-valid %s story",
      async (_label, story) => {
        const harness = setup();
        harness.succeedWith(story);
        const result = await harness.generator().generate(fixtures.request(story));
        expect(result).toEqual({ ok: true, value: story });
      },
    );

    it("returns a validation failure, not a partial story, when a slot is missing", async () => {
      const story = fixtures.stories.find((s) => s.shape === "shape3")!;
      const harness = setup();
      harness.succeedWithout(story, "pickB2");
      const result = await harness.generator().generate(fixtures.request(story));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.kind).toBe("validation");
    });

    it.each([
      ["server_error", true],
      ["timeout", true],
      ["rate_limit", true],
      ["bad_request", false],
      ["refusal", false],
    ] as const)("maps a %s to a provider failure (retryable: %s)", async (outage, retryable) => {
      const story = fixtures.stories[0]!;
      const harness = setup();
      harness.fail(outage);
      const result = await harness.generator().generate(fixtures.request(story));
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.kind).toBe("provider");
        if (result.error.kind === "provider") expect(result.error.retryable).toBe(retryable);
      }
    });

    it("returns the reviewer's rejection with its reasons", async () => {
      const harness = setup();
      harness.reviewWith({ approved: false, reasons: ["The dragon is too scary for a 3-year-old."] });
      const result = await harness.reviewer().review(fixtures.stories[0]!, { ageYears: 3, contentRules: "" });
      expect(result).toEqual({
        ok: true,
        value: { approved: false, reasons: ["The dragon is too scary for a 3-year-old."] },
      });
    });

    it("maps reviewer outages to retryable provider failures", async () => {
      const harness = setup();
      harness.fail("server_error");
      const result = await harness.reviewer().review(fixtures.stories[0]!, { ageYears: 4, contentRules: "" });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.retryable).toBe(true);
    });
  });
}
