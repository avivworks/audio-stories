import type { ShapeId } from "@/schemas/story/v1/story";

export type PickKey = "pickA" | "pickB";
export type PromptKey = PickKey | "choice";
export type OptionIndex = 0 | 1;

export type SegmentSpec =
  | { key: string; role: "shared" }
  | { key: string; role: "pick"; pick: PickKey; option: OptionIndex }
  | { key: string; role: "ending"; option: OptionIndex };

export interface ShapeDefinition {
  id: ShapeId;
  picks: readonly PickKey[];
  hasChoice: boolean;
  // Segments in play order; only those matching the selection are played.
  segments: readonly SegmentSpec[];
}

const shared = (key: string): SegmentSpec => ({ key, role: "shared" });
const pick = (p: PickKey, option: OptionIndex): SegmentSpec => ({
  key: `${p}${option + 1}`,
  role: "pick",
  pick: p,
  option,
});
const ending = (option: OptionIndex): SegmentSpec => ({ key: `ending${option + 1}`, role: "ending", option });

// The four fixed shapes (plan R7).
export const SHAPES: Record<ShapeId, ShapeDefinition> = {
  linear: {
    id: "linear",
    picks: [],
    hasChoice: false,
    segments: [shared("part1"), shared("part2"), shared("part3")],
  },
  shape1: {
    id: "shape1",
    picks: [],
    hasChoice: true,
    segments: [shared("opening"), ending(0), ending(1)],
  },
  shape2: {
    id: "shape2",
    picks: ["pickA"],
    hasChoice: true,
    segments: [shared("opening"), pick("pickA", 0), pick("pickA", 1), shared("middle"), ending(0), ending(1)],
  },
  shape3: {
    id: "shape3",
    picks: ["pickA", "pickB"],
    hasChoice: true,
    segments: [
      shared("opening"),
      pick("pickA", 0),
      pick("pickA", 1),
      pick("pickB", 0),
      pick("pickB", 1),
      shared("middle"),
      ending(0),
      ending(1),
    ],
  },
};

export const promptKeys = (shape: ShapeDefinition): PromptKey[] =>
  shape.hasChoice ? [...shape.picks, "choice"] : [...shape.picks];

export const segmentKeys = (shape: ShapeDefinition): string[] => shape.segments.map((s) => s.key);
