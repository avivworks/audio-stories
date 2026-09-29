// Offline stand-ins for the AI providers, for local demos and end-to-end tests without API keys
// (plan KTD13). Enabled with AI_PROVIDERS=fixture; refused in production.
import { err, ok } from "@/domain/shared/result";
import { SHAPES, promptKeys } from "@/domain/story/shapes";
import type { ContentReviewer } from "@/interfaces/content-reviewer";
import type { NarrationSynthesizer } from "@/interfaces/narration-synthesizer";
import type { StoryGenerator, StoryRequest } from "@/interfaces/story-generator";
import type { Language, StoryDocument, StoryPrompt } from "@/schemas/story/v1/story";

const FILLER: Record<Language, string> = {
  en: "The breeze was soft and the whole day felt calm, warm and bright.",
  he: "הרוח הייתה רכה וכל היום היה שקט, חמים ובהיר.",
};

const PROMPTS: Record<Language, Record<string, StoryPrompt>> = {
  en: {
    pickA: {
      text: "Where should we go: the forest or the sea?",
      options: [
        { label: "forest", icon: "tree" },
        { label: "sea", icon: "wave" },
      ],
    },
    pickB: {
      text: "Who should come along: a dragon or a rabbit?",
      options: [
        { label: "dragon", icon: "dragon" },
        { label: "rabbit", icon: "rabbit" },
      ],
    },
    choice: {
      text: "Should we open the little box now, or wait until tomorrow?",
      options: [
        { label: "open it", icon: "gift" },
        { label: "wait", icon: "moon" },
      ],
    },
  },
  he: {
    pickA: {
      text: "לאן נלך: ליער או לים?",
      options: [
        { label: "יער", icon: "tree" },
        { label: "ים", icon: "wave" },
      ],
    },
    pickB: {
      text: "מי יצטרף: דרקון או ארנב?",
      options: [
        { label: "דרקון", icon: "dragon" },
        { label: "ארנב", icon: "rabbit" },
      ],
    },
    choice: {
      text: "לפתוח את הקופסה הקטנה עכשיו, או לחכות למחר?",
      options: [
        { label: "לפתוח", icon: "gift" },
        { label: "לחכות", icon: "moon" },
      ],
    },
  },
};

const OPENERS: Record<Language, (name: string) => string> = {
  en: (name) => `Once upon a time, ${name} woke up with a smile.`,
  he: (name) => `היה היה, ${name} התעוררו עם חיוך.`,
};

// Pick scenes name their own option; everything shared stays neutral (plan R8).
const PICK_SCENE: Record<Language, (label: string) => string> = {
  en: (label) => `Soon the ${label} was right there.`,
  he: (label) => `ומהר מאוד ${label} היה שם.`,
};

// Target words per slot so every path of every shape lands inside the 3–6 minute window.
const WORDS_PER_SLOT: Record<string, number> = {
  part1: 120,
  part2: 120,
  part3: 120,
  opening: 100,
  pickA1: 60,
  pickA2: 60,
  pickB1: 60,
  pickB2: 60,
  middle: 90,
  ending1: 90,
  ending2: 90,
};
// Shape 1 has only an opening and an ending per path, so both run longer.
const SHAPE1_WORDS: Record<string, number> = { opening: 220, ending1: 120, ending2: 120 };

const pad = (lead: string, language: Language, words: number) => {
  const sentences = [lead];
  while (sentences.join(" ").split(/\s+/).length < words) sentences.push(FILLER[language]);
  return sentences.join(" ");
};

export function fixtureStory(request: StoryRequest): StoryDocument {
  const shape = SHAPES[request.shape];
  const prompts = Object.fromEntries(promptKeys(shape).map((key) => [key, PROMPTS[request.language][key]!]));
  const segments = Object.fromEntries(
    shape.segments.map((segment) => {
      let lead =
        segment.key === "opening" || segment.key === "part1"
          ? OPENERS[request.language](request.childNickname)
          : "";
      if (segment.role === "pick")
        lead = PICK_SCENE[request.language](prompts[segment.pick]!.options[segment.option].label);
      const words =
        (request.shape === "shape1" ? SHAPE1_WORDS[segment.key] : undefined) ?? WORDS_PER_SLOT[segment.key]!;
      return [segment.key, { text: pad(lead, request.language, words) }];
    }),
  );
  return {
    schemaVersion: 1,
    shape: request.shape,
    language: request.language,
    title:
      request.language === "he" ? `הסיפור של ${request.childNickname}` : `${request.childNickname}'s story`,
    segments,
    prompts,
  };
}

export const fixtureGenerator: StoryGenerator = {
  async generate(request) {
    // Markers in the world let end-to-end tests exercise failures:
    // "[malformed]" → output that fails the story schema; "[fail]" → a provider refusal.
    if (request.world.includes("[malformed]")) {
      return err({
        kind: "validation",
        message: "The story did not match the requested structure",
        details: ["segments.opening: missing"],
      });
    }
    if (request.world.includes("[fail]")) {
      return err({
        kind: "provider",
        code: "rejected",
        retryable: false,
        message: "Fixture generation failure",
      });
    }
    const story = fixtureStory(request);
    // "[tts-fail]" puts a marker in the opening that the fixture narrator refuses to speak.
    if (request.world.includes("[tts-fail]")) {
      const key = story.segments.opening ? "opening" : "part1";
      story.segments[key] = { text: `${story.segments[key]!.text} [tts-fail]` };
    }
    return ok(story);
  },
};

export const fixtureReviewer: ContentReviewer = {
  async review(_story, context) {
    const rejected = context.contentRules.includes("[reject]");
    return ok({ approved: !rejected, reasons: rejected ? ["Fixture review rejection"] : [] });
  },
};

// Silent MPEG-1 Layer III frames (about 26 ms each), one frame per word.
export function silentMp3(frames: number): Uint8Array {
  const frame = new Uint8Array(208);
  frame.set([0xff, 0xfb, 0x50, 0xc4]);
  const bytes = new Uint8Array(frame.length * frames);
  for (let i = 0; i < frames; i++) bytes.set(frame, i * frame.length);
  return bytes;
}

export const fixtureSynthesizer: NarrationSynthesizer = {
  async synthesize(text) {
    if (text.includes("[tts-fail]")) {
      return err({
        kind: "provider",
        code: "rejected",
        retryable: false,
        message: "Fixture narration failure",
      });
    }
    const frames = Math.max(10, text.split(/\s+/).length);
    return ok({
      audio: silentMp3(frames),
      mimeType: "audio/mpeg",
      durationMs: Math.round((frames * 1152 * 1000) / 44100),
    });
  },
};

export function fixturesEnabled(): boolean {
  if (process.env.AI_PROVIDERS !== "fixture") return false;
  if (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production") {
    throw new Error("AI_PROVIDERS=fixture is not allowed in production");
  }
  return true;
}
