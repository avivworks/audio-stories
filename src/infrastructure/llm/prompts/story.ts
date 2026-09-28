import { PATH_MINUTES } from "@/domain/story/language";
import { SHAPES } from "@/domain/story/shapes";
import type { ReviewContext } from "@/interfaces/content-reviewer";
import type { StoryRequest } from "@/interfaces/story-generator";
import { ICON_KEYS } from "@/schemas/story/v1/icons";
import type { Language, ShapeId, StoryDocument } from "@/schemas/story/v1/story";
import { english } from "../../language/english";
import { hebrew } from "../../language/hebrew";

// Language behavior lives here, at the content/provider layer (plan R27).
const LANGUAGE_INSTRUCTIONS: Record<Language, string> = {
  en: "Write the title, every segment, every prompt and every option label in English.",
  he: "Write the title, every segment, every prompt and every option label in Modern Hebrew, without niqqud. Keep sentences short and easy to narrate aloud.",
};

const PROFILES = { en: english, he: hebrew };

const SHAPE_INSTRUCTIONS: Record<ShapeId, string> = {
  linear:
    "A linear story with no choices. Fill part1, part2 and part3: three consecutive parts of one story.",
  shape1:
    "One mid-story choice. `opening` is heard by everyone. Then the `choice` prompt offers two options: `ending1` continues from the first option and `ending2` from the second.",
  shape2:
    "One upfront pick and one mid-story choice. The `pickA` prompt is asked before the story starts. `opening` is heard by everyone, then `pickA1` (only for the first pickA option) or `pickA2` (only for the second), then `middle` for everyone, then the `choice` prompt, then `ending1` or `ending2`.",
  shape3:
    "Two upfront picks and one mid-story choice. The `pickA` and `pickB` prompts are asked back to back before the story starts. `opening` is heard by everyone, then `pickA1` or `pickA2`, then `pickB1` or `pickB2`, then `middle` for everyone, then the `choice` prompt, then `ending1` or `ending2`.",
};

export const STORY_SYSTEM_PROMPT = `You write short interactive audio stories for young children who cannot read yet. A parent describes the world, the characters and their rules; you fill a fixed story structure. Every part will be narrated aloud and approved by the parent before the child hears it.

Rules for every story:
- Upfront picks and the mid-story choice each have exactly two options. Option labels are one or two concrete, picturable words (a place, a friend, an object, an action), and each option gets the icon from the allowed list that best shows the choice itself, not its outcome.
- Each prompt is spoken by the narrator to the child: a short question that names both options, for example "Where should we go: the forest or the sea?"
- A pick scene (pickA1, pickA2, pickB1, pickB2) may mention only its own option. It must never mention an option of any other pick.
- Shared scenes (opening, middle, part1–part3) and both endings are heard on every path, so they must make sense whichever picks the child made and must never name any pick option. If a pick chooses the hero, refer to the hero in shared scenes without naming them ("our friend", "the little explorer").
- The endings follow the mid-story choice and may reflect it.
- Keep everything gentle, warm and suitable for the child's age and the parent's rules. No violence, danger that lingers, or frightening images.
- Use simple vocabulary for the child's age, short sentences, and a little repetition that young listeners enjoy.`;

export function storyUserPrompt(request: StoryRequest): string {
  const profile = PROFILES[request.language];
  const minWords = PATH_MINUTES.min * profile.wordsPerMinute;
  const maxWords = PATH_MINUTES.max * profile.wordsPerMinute;
  const shape = SHAPES[request.shape];
  const lines = [
    `Structure: ${SHAPE_INSTRUCTIONS[request.shape]}`,
    shape.picks.length > 0 || shape.hasChoice
      ? `Allowed icons: ${ICON_KEYS.join(", ")}.`
      : "This structure has no prompts; leave prompts empty.",
    `Length: every path a child can hear (its segments plus its prompts) must be between ${minWords} and ${maxWords} words. Aim for about ${Math.round((minWords + maxWords) / 2)}.`,
    LANGUAGE_INSTRUCTIONS[request.language],
    "",
    `Child: ${request.childNickname}, age ${request.ageYears}.`,
    `World: ${request.world}`,
    `Characters: ${request.characters}`,
    `Preferences: ${request.preferences}`,
    `Parent's content rules: ${request.contentRules || "none beyond the general rules"}`,
  ];
  if (request.note) lines.push("", `Note for this version: ${request.note}`);
  return lines.join("\n");
}

export const REVIEW_SYSTEM_PROMPT = `You are a careful safety reviewer for audio stories for young children. A separate writer produced the story; you decide whether a parent should even see it for approval.

Reject the story if any part of it (title, segments, prompts, option labels):
- breaks one of the parent's content rules;
- contains violence, cruelty, lingering danger, frightening images, or anything distressing for the stated age;
- contains unsafe behavior a young child might copy;
- contains language, themes or references unsuitable for the stated age.

Approve it otherwise. When you reject, give short, specific reasons in English that a parent can act on. When you approve, return no reasons.`;

export function reviewUserPrompt(story: StoryDocument, context: ReviewContext): string {
  return [
    `Child's age: ${context.ageYears}.`,
    `Parent's content rules: ${context.contentRules || "none beyond the general rules"}`,
    "",
    "Story (JSON):",
    JSON.stringify({ title: story.title, segments: story.segments, prompts: story.prompts }, null, 2),
  ].join("\n");
}
