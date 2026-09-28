import { err, ok } from "@/domain/shared/result";
import type { ProviderFailure } from "@/interfaces/errors";
import type { Language } from "@/schemas/story/v1/story";
import { mp3DurationMs } from "../mp3";
import type { VoiceChoice } from "../voice-config";
import type { VoiceEngine } from "../voice-synthesizer";

const LANGUAGE_CODES: Record<Language, string> = { en: "en-US", he: "he-IL" };

// gRPC status codes that are worth retrying: CANCELLED, DEADLINE_EXCEEDED, RESOURCE_EXHAUSTED,
// ABORTED, INTERNAL, UNAVAILABLE.
const RETRYABLE_CODES = new Set([1, 4, 8, 10, 13, 14]);

// The part of @google-cloud/text-to-speech's client this engine uses.
export interface GoogleSpeechClient {
  synthesizeSpeech(request: {
    input: { text: string };
    voice: { languageCode: string; name: string };
    audioConfig: { audioEncoding: "MP3"; sampleRateHertz?: number };
  }): Promise<[{ audioContent?: Uint8Array | string | null }, ...unknown[]]>;
}

export class GoogleTtsEngine implements VoiceEngine {
  constructor(private readonly client: GoogleSpeechClient) {}

  async speak(text: string, language: Language, voice: VoiceChoice) {
    try {
      const [response] = await this.client.synthesizeSpeech({
        input: { text },
        voice: { languageCode: LANGUAGE_CODES[language], name: voice.voiceId },
        audioConfig: { audioEncoding: "MP3" },
      });
      const content = response.audioContent;
      if (!content || content.length === 0) {
        return err(failure("unavailable", true, "Google TTS returned no audio"));
      }
      const audio = typeof content === "string" ? new Uint8Array(Buffer.from(content, "base64")) : content;
      return ok({ audio, mimeType: "audio/mpeg" as const, durationMs: mp3DurationMs(audio) });
    } catch (error) {
      const code = (error as { code?: unknown }).code;
      const retryable = typeof code === "number" && RETRYABLE_CODES.has(code);
      return err(
        failure(
          code === 8 ? "rate_limited" : retryable ? "unavailable" : "rejected",
          retryable,
          String(error),
        ),
      );
    }
  }
}

const failure = (code: ProviderFailure["code"], retryable: boolean, message: string): ProviderFailure => ({
  kind: "provider",
  code,
  retryable,
  message,
});
