import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateStory } from "@/domain/story/rules";
import { fixtureStory } from "@/infrastructure/fixtures/providers";
import { english } from "@/infrastructure/language/english";
import { hebrew } from "@/infrastructure/language/hebrew";
import { ICON_KEYS } from "@/schemas/story/v1/icons";
import { LANGUAGES, SHAPE_IDS } from "@/schemas/story/v1/story";

describe("fixture stories", () => {
  for (const shape of SHAPE_IDS) {
    for (const language of LANGUAGES) {
      it(`${shape}/${language} passes every story rule`, () => {
        const story = fixtureStory({
          shape,
          language,
          childNickname: "Noa",
          ageYears: 4,
          world: "",
          characters: "",
          preferences: "",
          contentRules: "",
        });
        const result = validateStory(story, { en: english, he: hebrew });
        expect(result.ok, JSON.stringify(result)).toBe(true);
      });
    }
  }
});

describe("icon set", () => {
  it("has an SVG for every icon key", () => {
    for (const key of ICON_KEYS) expect(existsSync(`public/icons/${key}.svg`), key).toBe(true);
  });
});
