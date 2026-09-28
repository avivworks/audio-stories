import { describe, expect, it } from "vitest";
import {
  advance,
  pathSignature,
  startPlayer,
  type PlayerEvent,
  type PlayerState,
} from "@/ui/child/player-machine";

const ended: PlayerEvent = { type: "audio_ended" };
const tap = (option: 0 | 1): PlayerEvent => ({ type: "tapped", option });
const run = (state: PlayerState, events: PlayerEvent[]) => events.reduce(advance, state);
const now = (s: PlayerState) =>
  s.current
    ? `${s.current.kind}:${s.current.key}`
    : s.awaiting
      ? `wait:${s.awaiting}`
      : s.done
        ? "done"
        : "idle";

// Plays a whole story, recording every audio slot heard.
function trace(state: PlayerState, taps: (0 | 1)[]): string[] {
  const heard: string[] = [];
  const queue = [...taps];
  while (!state.done) {
    heard.push(now(state));
    state = state.awaiting ? advance(state, tap(queue.shift()!)) : advance(state, ended);
  }
  return heard;
}

describe("child player", () => {
  it("plays a Shape 3 path: both picks up front, scenes, then the choice and ending (AE4)", () => {
    expect(trace(startPlayer("shape3"), [1, 0, 1])).toEqual([
      "prompt:pickA",
      "wait:pickA",
      "prompt:pickB",
      "wait:pickB",
      "segment:opening",
      "segment:pickA2",
      "segment:pickB1",
      "segment:middle",
      "prompt:choice",
      "wait:choice",
      "segment:ending2",
    ]);
  });

  it("plays a Linear story straight through with no prompts (AE8)", () => {
    expect(trace(startPlayer("linear"), [])).toEqual(["segment:part1", "segment:part2", "segment:part3"]);
  });

  it("plays Shape 1 as opening, choice, ending", () => {
    expect(trace(startPlayer("shape1"), [0])).toEqual([
      "segment:opening",
      "prompt:choice",
      "wait:choice",
      "segment:ending1",
    ]);
  });

  it("repeats an unanswered prompt once, then keeps waiting without choosing (AE10)", () => {
    let state = run(startPlayer("shape1"), [ended, ended]);
    expect(now(state)).toBe("wait:choice");
    state = advance(state, { type: "no_tap_timeout" });
    expect(now(state)).toBe("prompt:choice");
    state = advance(state, ended);
    expect(now(state)).toBe("wait:choice");
    state = advance(state, { type: "no_tap_timeout" });
    expect(now(state)).toBe("wait:choice");
    expect(state.choice).toBeUndefined();
    expect(now(advance(state, tap(1)))).toBe("segment:ending2");
  });

  it("ignores taps while audio is playing", () => {
    const state = startPlayer("shape1");
    expect(advance(state, tap(0))).toEqual(state);
  });

  it("signs the path taken", () => {
    const state = run(startPlayer("shape3"), [
      ended,
      tap(1),
      ended,
      tap(0),
      ended,
      ended,
      ended,
      ended,
      ended,
      tap(1),
    ]);
    expect(pathSignature(state)).toBe("A2B1C2");
    expect(pathSignature(startPlayer("linear"))).toBe("linear");
  });
});
