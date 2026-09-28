// Opt-in live check against the real Anthropic API: `npm run test:live`.
// Costs real API credits; skipped when ANTHROPIC_API_KEY is not set, and never part of `npm run check`.
import { describe, expect, it } from "vitest";
import { validateStory } from "@/domain/story/rules";
import { createAnthropicAdapters } from "@/infrastructure/llm/anthropic/adapter";
import { english } from "@/infrastructure/language/english";
import { hebrew } from "@/infrastructure/language/hebrew";
import { SHAPE_IDS, type Language } from "@/schemas/story/v1/story";

const hasKey = Boolean(process.env.ANTHROPIC_API_KEY);
const language = (process.env.SMOKE_LANGUAGE ?? "en") as Language;

describe.skipIf(!hasKey)(`live story generation (${language})`, () => {
  const { generator, reviewer } = createAnthropicAdapters({
    model: process.env.ANTHROPIC_MODEL || "claude-opus-5",
  });

  it.each(SHAPE_IDS)("generates and reviews a %s story", { timeout: 300_000 }, async (shape) => {
    const result = await generator.generate({
      shape,
      language,
      childNickname: "Noa",
      ageYears: 4,
      world: "A small seaside village with a lighthouse",
      characters: "Noa and her grandmother",
      preferences: "Boats, kites and animals",
      contentRules: "Nothing scary; no villains",
    });
    expect(result.ok, JSON.stringify(result)).toBe(true);
    if (!result.ok) return;

    const rules = validateStory(result.value, { en: english, he: hebrew });
    const review = await reviewer.review(result.value, {
      ageYears: 4,
      contentRules: "Nothing scary; no villains",
    });
    console.log(shape, result.value.title, {
      rules: rules.ok ? "pass" : rules.failures,
      review: review.ok ? review.value : review.error,
    });
    expect(review.ok).toBe(true);
  });
});
