import type { ShapeId } from "@/schemas/story/v1/story";
import { SHAPES, type OptionIndex, type PickKey, type PromptKey } from "./shapes";

export interface Selection {
  picks: Partial<Record<PickKey, OptionIndex>>;
  choice?: OptionIndex;
}

export type PlayStep = { kind: "prompt"; key: PromptKey } | { kind: "segment"; key: string };

// Ordered steps for one path: upfront pick prompts, then the story, with the choice before the ending.
export function playSteps(shapeId: ShapeId, selection: Selection): PlayStep[] {
  const shape = SHAPES[shapeId];
  for (const key of Object.keys(selection.picks) as PickKey[]) {
    if (!shape.picks.includes(key)) throw new Error(`Shape ${shapeId} has no ${key}`);
  }
  for (const key of shape.picks) {
    if (selection.picks[key] === undefined) throw new Error(`Selection is missing ${key}`);
  }
  if (shape.hasChoice && selection.choice === undefined) throw new Error("Selection is missing choice");
  if (!shape.hasChoice && selection.choice !== undefined) throw new Error(`Shape ${shapeId} has no choice`);

  const steps: PlayStep[] = shape.picks.map((key) => ({ kind: "prompt", key }));
  let choiceAdded = false;
  for (const segment of shape.segments) {
    if (segment.role === "pick" && selection.picks[segment.pick] !== segment.option) continue;
    if (segment.role === "ending") {
      if (!choiceAdded) {
        steps.push({ kind: "prompt", key: "choice" });
        choiceAdded = true;
      }
      if (selection.choice !== segment.option) continue;
    }
    steps.push({ kind: "segment", key: segment.key });
  }
  return steps;
}

// Every possible selection for a shape, one per path.
export function enumerateSelections(shapeId: ShapeId): Selection[] {
  const shape = SHAPES[shapeId];
  let selections: Selection[] = [{ picks: {} }];
  for (const key of shape.picks) {
    selections = selections.flatMap((s) =>
      ([0, 1] as const).map((option) => ({ ...s, picks: { ...s.picks, [key]: option } })),
    );
  }
  if (shape.hasChoice) {
    selections = selections.flatMap((s) => ([0, 1] as const).map((choice) => ({ ...s, choice })));
  }
  return selections;
}
