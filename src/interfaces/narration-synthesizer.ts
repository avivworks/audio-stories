import type { Result } from "@/domain/shared/result";
import type { Language } from "@/schemas/story/v1/story";
import type { ProviderFailure } from "./errors";

export interface SynthesizedAudio {
  audio: Uint8Array;
  mimeType: "audio/mpeg";
  durationMs: number;
}

// Turns text into narration. Which provider and voice speak each language is configuration at the
// provider layer, never a story or domain decision (plan R21).
export interface NarrationSynthesizer {
  synthesize(text: string, language: Language): Promise<Result<SynthesizedAudio, ProviderFailure>>;
}

// One explicit voice from one provider, e.g. for the narration benchmark.
export interface VoiceSpec {
  provider: "elevenlabs" | "google";
  voiceId: string;
  model?: string;
}

// Speaks with a named voice, bypassing the per-language configuration (benchmark only).
export interface VoiceSampler {
  speakWith(
    text: string,
    language: Language,
    voice: VoiceSpec,
  ): Promise<Result<SynthesizedAudio, ProviderFailure>>;
}
