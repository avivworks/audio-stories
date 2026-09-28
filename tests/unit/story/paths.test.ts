import { describe, expect, it } from "vitest";
import { enumerateSelections, playSteps } from "@/domain/story/paths";

const keys = (steps: ReturnType<typeof playSteps>) => steps.map((s) => `${s.kind}:${s.key}`);

describe("playSteps", () => {
  it("plays a Shape 3 path with picks up front, then scenes, then the choice and ending (AE4)", () => {
    const steps = playSteps("shape3", { picks: { pickA: 1, pickB: 0 }, choice: 1 });
    expect(keys(steps)).toEqual([
      "prompt:pickA",
      "prompt:pickB",
      "segment:opening",
      "segment:pickA2",
      "segment:pickB1",
      "segment:middle",
      "prompt:choice",
      "segment:ending2",
    ]);
  });

  it("plays a Linear story as its three parts with no prompts (AE8)", () => {
    expect(keys(playSteps("linear", { picks: {} }))).toEqual([
      "segment:part1",
      "segment:part2",
      "segment:part3",
    ]);
  });

  it("plays Shape 1 as opening, choice, ending", () => {
    expect(keys(playSteps("shape1", { picks: {}, choice: 0 }))).toEqual([
      "segment:opening",
      "prompt:choice",
      "segment:ending1",
    ]);
  });

  it("rejects a selection that is missing a pick the shape needs", () => {
    expect(() => playSteps("shape2", { picks: {}, choice: 0 })).toThrow(/pickA/);
  });

  it("rejects a missing choice, and a choice the shape does not have", () => {
    expect(() => playSteps("shape1", { picks: {} })).toThrow(/choice/);
    expect(() => playSteps("linear", { picks: {}, choice: 0 })).toThrow(/choice/);
  });

  it("rejects a pick the shape does not have", () => {
    expect(() => playSteps("shape1", { picks: { pickA: 0 }, choice: 0 })).toThrow(/pickA/);
  });
});

describe("enumerateSelections", () => {
  it.each([
    ["linear", 1],
    ["shape1", 2],
    ["shape2", 4],
    ["shape3", 8],
  ] as const)("%s has %i paths", (shape, count) => {
    expect(enumerateSelections(shape)).toHaveLength(count);
  });

  it("gives every Shape 3 path a distinct sequence of segments", () => {
    const sequences = enumerateSelections("shape3").map((sel) => keys(playSteps("shape3", sel)).join(","));
    expect(new Set(sequences).size).toBe(8);
  });
});
