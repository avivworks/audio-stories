import { describe, expect, it } from "vitest";
import { validateStory } from "@/domain/story/rules";
import { english } from "@/infrastructure/language/english";
import { hebrew } from "@/infrastructure/language/hebrew";
import { clone, linearStory, shape1Story, shape2Story, shape3Story } from "./fixtures/stories";

const profiles = { en: english, he: hebrew };

// Raw, deliberately mutable view of a fixture for building invalid documents.
interface RawStory {
  language: string;
  segments: Record<string, { text: string }>;
  prompts: Record<string, { text: string; options: { label: string; icon: string }[] }>;
}
const raw = (story: object) => clone(story) as unknown as RawStory;
const codes = (raw: unknown) => {
  const result = validateStory(raw, profiles);
  return result.ok ? [] : result.failures.map((f) => f.code);
};

describe("validateStory", () => {
  it.each([
    ["linear", linearStory],
    ["shape1", shape1Story],
    ["shape2", shape2Story],
    ["shape3", shape3Story],
  ])("accepts the valid %s fixture", (_name, story) => {
    const result = validateStory(clone(story), profiles);
    expect(result.ok, JSON.stringify(result)).toBe(true);
  });

  it("rejects a Shape 1 story with three endings (AE3)", () => {
    const story = raw(shape1Story);
    story.segments.ending3 = { text: "An extra ending." };
    expect(codes(story)).toContain("unexpected_segment");
  });

  it("rejects a story missing a slot its shape needs", () => {
    const story = raw(shape3Story);
    delete story.segments.pickB2;
    expect(codes(story)).toContain("missing_segment");
  });

  it("rejects a prompt the shape does not have", () => {
    const story = raw(shape1Story);
    story.prompts.pickA = raw(shape3Story).prompts.pickA!;
    expect(codes(story)).toContain("unexpected_prompt");
  });

  it("rejects a prompt with three options", () => {
    const story = raw(shape1Story);
    story.prompts.choice!.options.push({ label: "sing", icon: "music" });
    expect(codes(story)).toContain("schema");
  });

  it("rejects an icon outside the built-in set", () => {
    const story = raw(shape1Story);
    story.prompts.choice!.options[0]!.icon = "spaceship-3000";
    expect(codes(story)).toContain("schema");
  });

  it("rejects a shared middle that mentions an upfront pick", () => {
    const story = clone(shape3Story);
    story.segments.middle.text = "Back from the forest, they found a shiny box.";
    expect(codes(story)).toContain("pick_mention_in_shared");
  });

  it("rejects an ending that mentions an upfront pick", () => {
    const story = clone(shape3Story);
    story.segments.ending1.text = "The rabbit smiled. " + story.segments.ending1.text;
    expect(codes(story)).toContain("pick_mention_in_shared");
  });

  it("rejects a pick-bound scene that mentions another pick, and allows its own", () => {
    const story = clone(shape3Story);
    story.segments.pickB1.text = "In the forest, a friendly dragon came along.";
    expect(codes(story)).toContain("other_pick_mention");

    const own = clone(shape3Story);
    own.segments.pickB1.text = "A friendly dragon came along, the best dragon ever.";
    expect(codes(own)).toEqual([]);
  });

  it("does not treat a label inside a longer word as a mention", () => {
    const story = clone(shape3Story);
    story.segments.middle.text = "It was the season of kites. " + story.segments.middle.text;
    expect(codes(story)).toEqual([]);
  });

  it("rejects a path longer than the language's maximum", () => {
    const story = clone(linearStory);
    story.segments.part1.text = Array.from({ length: 900 }, () => "long").join(" ");
    expect(codes(story)).toContain("path_too_long");
  });

  it("rejects a path shorter than the language's minimum", () => {
    const story = clone(linearStory);
    story.segments.part1.text = "Short.";
    story.segments.part2.text = "Short.";
    story.segments.part3.text = "Short.";
    expect(codes(story)).toContain("path_too_short");
  });

  it("uses per-language budgets: a word count valid in English is too long in Hebrew", () => {
    const words = Array.from({ length: 200 }, () => "שקט").join(" ");
    const he = clone(linearStory);
    he.language = "he";
    he.segments = { part1: { text: words }, part2: { text: words }, part3: { text: words } };
    expect(codes(he)).toContain("path_too_long");

    const en = clone(linearStory);
    const enWords = Array.from({ length: 200 }, () => "calm").join(" ");
    en.segments = { part1: { text: enWords }, part2: { text: enWords }, part3: { text: enWords } };
    expect(codes(en)).toEqual([]);
  });

  it("rejects an empty segment", () => {
    const story = clone(shape1Story);
    story.segments.opening.text = "   ";
    expect(codes(story)).toContain("empty_text");
  });
});

describe("Hebrew pick mentions", () => {
  const hebrewShape2 = () => {
    const story = raw(shape2Story);
    story.language = "he";
    story.prompts.pickA!.options = [
      { label: "יער", icon: "tree" },
      { label: "ים", icon: "wave" },
    ];
    return story;
  };

  it("finds a pick label with an attached Hebrew prefix", () => {
    const story = hebrewShape2();
    story.segments.middle!.text = "כשחזרו מהיער מצאו קופסה. " + story.segments.middle!.text;
    expect(codes(story)).toContain("pick_mention_in_shared");
  });

  it("does not match a label inside an unrelated Hebrew word", () => {
    const story = hebrewShape2();
    // "ימים" (days) contains "ים" but is not a mention of the sea.
    story.segments.middle!.text = "עברו כמה ימים. " + story.segments.middle!.text;
    expect(codes(story)).toEqual([]);
  });
});
