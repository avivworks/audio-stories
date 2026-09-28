import type { Language } from "@/schemas/story/v1/story";

export type TtsProvider = "elevenlabs" | "google";

export interface VoiceChoice {
  provider: TtsProvider;
  voiceId: string;
  // Optional provider model, e.g. an ElevenLabs model id.
  model?: string;
}

// Parses "provider:voiceId[:model]", e.g. "elevenlabs:21m00Tcm4TlvDq8ikWAM:eleven_v4" or
// "google:he-IL-Standard-A". Set per language from the narration benchmark (plan R21, R40).
export function parseVoiceChoice(value: string | undefined): VoiceChoice | null {
  if (!value) return null;
  const [provider, voiceId, model] = value.split(":");
  if ((provider !== "elevenlabs" && provider !== "google") || !voiceId) {
    throw new Error(`Invalid voice setting "${value}"; expected elevenlabs:<voice> or google:<voice>`);
  }
  return { provider, voiceId, ...(model ? { model } : {}) };
}

export function voiceChoicesFromEnv(
  env: Record<string, string | undefined>,
): Partial<Record<Language, VoiceChoice>> {
  const choices: Partial<Record<Language, VoiceChoice>> = {};
  const en = parseVoiceChoice(env.NARRATION_VOICE_EN);
  const he = parseVoiceChoice(env.NARRATION_VOICE_HE);
  if (en) choices.en = en;
  if (he) choices.he = he;
  return choices;
}
