import { StoryDocumentSchema, type Language, type StoryDocument } from "@/schemas/story/v1/story";
import type { LanguageProfile } from "./language";
import { PATH_MINUTES } from "./language";
import { enumerateSelections, playSteps } from "./paths";
import { SHAPES, promptKeys, segmentKeys, type PickKey } from "./shapes";

export type RuleCode =
  | "schema"
  | "missing_segment"
  | "unexpected_segment"
  | "missing_prompt"
  | "unexpected_prompt"
  | "empty_text"
  | "pick_mention_in_shared"
  | "other_pick_mention"
  | "path_too_short"
  | "path_too_long";

export interface RuleFailure {
  code: RuleCode;
  message: string;
  slot?: string;
}

export type ValidationResult = { ok: true; story: StoryDocument } | { ok: false; failures: RuleFailure[] };

// Checks raw content against the schema and the story rules (plan R7–R11).
export function validateStory(raw: unknown, profiles: Record<Language, LanguageProfile>): ValidationResult {
  const parsed = StoryDocumentSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      failures: parsed.error.issues.map((issue) => ({
        code: "schema",
        message: `${issue.path.join(".") || "document"}: ${issue.message}`,
      })),
    };
  }
  const story = parsed.data;
  const profile = profiles[story.language];
  const failures = [...checkStructure(story), ...checkText(story)];
  // Mentions and length only make sense once every slot is present and non-empty.
  if (failures.length === 0)
    failures.push(...checkPickMentions(story, profile), ...checkLength(story, profile));
  return failures.length === 0 ? { ok: true, story } : { ok: false, failures };
}

function checkStructure(story: StoryDocument): RuleFailure[] {
  const shape = SHAPES[story.shape];
  const failures: RuleFailure[] = [];
  const diff = (expected: string[], actual: string[], kind: "segment" | "prompt") => {
    for (const key of expected.filter((k) => !actual.includes(k))) {
      failures.push({ code: `missing_${kind}`, message: `${story.shape} needs ${kind} ${key}`, slot: key });
    }
    for (const key of actual.filter((k) => !expected.includes(k))) {
      failures.push({
        code: `unexpected_${kind}`,
        message: `${story.shape} has no ${kind} ${key}`,
        slot: key,
      });
    }
  };
  diff(segmentKeys(shape), Object.keys(story.segments), "segment");
  diff(promptKeys(shape), Object.keys(story.prompts), "prompt");
  return failures;
}

function checkText(story: StoryDocument): RuleFailure[] {
  const blank = (text: string) => text.trim().length === 0;
  const failures: RuleFailure[] = [];
  for (const [key, segment] of Object.entries(story.segments)) {
    if (blank(segment.text))
      failures.push({ code: "empty_text", message: `Segment ${key} is empty`, slot: key });
  }
  for (const [key, prompt] of Object.entries(story.prompts)) {
    if (blank(prompt.text))
      failures.push({ code: "empty_text", message: `Prompt ${key} is empty`, slot: key });
  }
  return failures;
}

// Shared scenes and endings name no pick; a pick-bound scene names only its own pick (plan R8).
function checkPickMentions(story: StoryDocument, profile: LanguageProfile): RuleFailure[] {
  const shape = SHAPES[story.shape];
  const failures: RuleFailure[] = [];
  const labels = shape.picks.flatMap((pick) =>
    story.prompts[pick]!.options.map((option, index) => ({ pick, index, label: option.label })),
  );

  for (const segment of shape.segments) {
    const text = story.segments[segment.key]!.text;
    for (const { pick, index, label } of labels) {
      if (!profile.mentions(text, label)) continue;
      if (segment.role !== "pick") {
        failures.push({
          code: "pick_mention_in_shared",
          message: `${segment.key} is shared by every path but mentions the pick "${label}"`,
          slot: segment.key,
        });
      } else if (!isOwnPick(segment.pick, segment.option, pick, index)) {
        failures.push({
          code: "other_pick_mention",
          message: `${segment.key} mentions "${label}", which belongs to another pick`,
          slot: segment.key,
        });
      }
    }
  }
  return failures;
}

const isOwnPick = (segmentPick: PickKey, segmentOption: number, pick: PickKey, option: number) =>
  segmentPick === pick && segmentOption === option;

// Every path must fit the 3–6 minute target at the language's narration pace (plan R10).
function checkLength(story: StoryDocument, profile: LanguageProfile): RuleFailure[] {
  const min = PATH_MINUTES.min * profile.wordsPerMinute;
  const max = PATH_MINUTES.max * profile.wordsPerMinute;
  const failures = new Map<string, RuleFailure>();

  for (const selection of enumerateSelections(story.shape)) {
    const words = playSteps(story.shape, selection).reduce((total, step) => {
      const text = step.kind === "segment" ? story.segments[step.key]!.text : story.prompts[step.key]!.text;
      return total + profile.countWords(text);
    }, 0);
    if (words < min && !failures.has("short")) {
      failures.set("short", {
        code: "path_too_short",
        message: `A path has ${words} words; the minimum is ${min}`,
      });
    }
    if (words > max && !failures.has("long")) {
      failures.set("long", {
        code: "path_too_long",
        message: `A path has ${words} words; the maximum is ${max}`,
      });
    }
  }
  return [...failures.values()];
}
