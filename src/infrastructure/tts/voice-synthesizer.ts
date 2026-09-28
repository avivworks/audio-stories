import { err, type Result } from "@/domain/shared/result";
import type { ProviderFailure } from "@/interfaces/errors";
import type {
  NarrationSynthesizer,
  SynthesizedAudio,
  VoiceSampler,
} from "@/interfaces/narration-synthesizer";
import type { Language } from "@/schemas/story/v1/story";
import type { TtsProvider, VoiceChoice } from "./voice-config";

// One provider's speech call for an explicit voice; the router below decides which one to use.
export interface VoiceEngine {
  speak(
    text: string,
    language: Language,
    voice: VoiceChoice,
  ): Promise<Result<SynthesizedAudio, ProviderFailure>>;
}

// Routes each language to its configured provider and voice.
export class ConfiguredNarrationSynthesizer implements NarrationSynthesizer {
  constructor(
    private readonly voices: Partial<Record<Language, VoiceChoice>>,
    private readonly engines: Partial<Record<TtsProvider, VoiceEngine>>,
  ) {}

  async synthesize(text: string, language: Language) {
    const voice = this.voices[language];
    const engine = voice && this.engines[voice.provider];
    if (!voice || !engine) {
      return err({
        kind: "provider",
        code: "rejected",
        retryable: false,
        message: `No narration voice is configured for ${language}`,
      } satisfies ProviderFailure);
    }
    return engine.speak(text, language, voice);
  }
}

// Speaks with whichever engine the named voice belongs to (narration benchmark).
export class EngineVoiceSampler implements VoiceSampler {
  constructor(private readonly engines: Partial<Record<TtsProvider, VoiceEngine>>) {}

  async speakWith(text: string, language: Language, voice: VoiceChoice) {
    const engine = this.engines[voice.provider];
    if (!engine) {
      return err({
        kind: "provider",
        code: "rejected",
        retryable: false,
        message: `No ${voice.provider} credentials are configured`,
      } satisfies ProviderFailure);
    }
    return engine.speak(text, language, voice);
  }
}
