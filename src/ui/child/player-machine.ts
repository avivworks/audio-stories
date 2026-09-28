// The child player's behavior as a pure state machine (plan R24, R25, R33).
// Stages: upfront picks → story scenes → mid-story choice → chosen ending → done.
import { playSteps, SHAPES, type Selection } from "@/application/story-view";
import type { ShapeId } from "@/schemas/story/v1/story";

type PickKey = "pickA" | "pickB";
type Option = 0 | 1;

export interface PlayerState {
  shape: ShapeId;
  picks: Partial<Record<PickKey, Option>>;
  choice?: Option;
  // Audio currently playing or waiting to replay; null while waiting for a tap with nothing playing.
  current: { kind: "prompt" | "segment"; key: string } | null;
  // Set while the two choice buttons are showing.
  awaiting: "pickA" | "pickB" | "choice" | null;
  // How many times the current prompt has been repeated for lack of a tap (at most once).
  repeats: number;
  done: boolean;
}

export type PlayerEvent =
  { type: "audio_ended" } | { type: "tapped"; option: Option } | { type: "no_tap_timeout" };

export function startPlayer(shape: ShapeId): PlayerState {
  const state: PlayerState = { shape, picks: {}, current: null, awaiting: null, repeats: 0, done: false };
  return { ...state, current: firstUnplayed(state, []) };
}

// All audio slots in the order this child hears them, given the choices made so far.
function heard(state: PlayerState): { kind: "prompt" | "segment"; key: string }[] {
  const shape = SHAPES[state.shape];
  const selection: Selection = {
    picks: Object.fromEntries(shape.picks.map((pick) => [pick, state.picks[pick] ?? 0])),
    ...(shape.hasChoice && { choice: state.choice ?? 0 }),
  };
  const steps = playSteps(state.shape, selection);
  // Stop at the first decision the child has not made yet.
  const cut = steps.findIndex(
    (step) =>
      step.kind === "prompt" &&
      ((step.key === "choice" && state.choice === undefined) ||
        (step.key !== "choice" && state.picks[step.key as PickKey] === undefined)),
  );
  return cut === -1 ? steps : steps.slice(0, cut + 1);
}

function firstUnplayed(state: PlayerState, played: string[]) {
  return heard(state).find((step) => !played.includes(`${step.kind}:${step.key}`)) ?? null;
}

// Keys already heard, derived from where the current step sits in the sequence.
function playedBefore(state: PlayerState): string[] {
  const sequence = heard(state);
  const index = state.current
    ? sequence.findIndex((s) => s.kind === state.current!.kind && s.key === state.current!.key)
    : sequence.length;
  return sequence.slice(0, index === -1 ? sequence.length : index).map((s) => `${s.kind}:${s.key}`);
}

export function advance(state: PlayerState, event: PlayerEvent): PlayerState {
  if (state.done) return state;

  if (event.type === "audio_ended" && state.current) {
    if (state.current.kind === "prompt") {
      // The prompt has been read out: show the two buttons and wait.
      return { ...state, awaiting: state.current.key as PlayerState["awaiting"], current: null };
    }
    const played = [...playedBefore(state), `segment:${state.current.key}`];
    const next = firstUnplayed(state, played);
    return next ? { ...state, current: next } : { ...state, current: null, done: true };
  }

  if (event.type === "tapped" && state.awaiting) {
    const decided: PlayerState =
      state.awaiting === "choice"
        ? { ...state, choice: event.option }
        : { ...state, picks: { ...state.picks, [state.awaiting]: event.option } };
    const played = [...heard(state).map((s) => `${s.kind}:${s.key}`)];
    const next = firstUnplayed(decided, played);
    return { ...decided, awaiting: null, repeats: 0, current: next, done: next === null };
  }

  if (event.type === "no_tap_timeout" && state.awaiting && state.repeats === 0) {
    // Repeat the prompt once; after that the buttons simply keep waiting. Never choose for the child.
    return { ...state, current: { kind: "prompt", key: state.awaiting }, awaiting: null, repeats: 1 };
  }

  return state;
}

// A compact signature of the path taken, e.g. "A2B1C2", for pilot replay metrics.
export function pathSignature(state: PlayerState): string {
  const part = (letter: string, option: Option | undefined) =>
    option === undefined ? "" : `${letter}${option + 1}`;
  return (
    `${part("A", state.picks.pickA)}${part("B", state.picks.pickB)}${part("C", state.choice)}` || "linear"
  );
}
