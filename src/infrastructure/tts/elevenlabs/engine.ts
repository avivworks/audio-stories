import { err, ok } from "@/domain/shared/result";
import type { ProviderFailure } from "@/interfaces/errors";
import type { Language } from "@/schemas/story/v1/story";
import { mp3DurationMs } from "../mp3";
import type { VoiceChoice } from "../voice-config";
import type { VoiceEngine } from "../voice-synthesizer";

// eleven_multilingual_v2 (the API default) does not support Hebrew; the v4 line does.
const DEFAULT_MODEL = "eleven_v4";
// Mono 64 kbps: speech quality, small files for streaming now and download later.
const OUTPUT_FORMAT = "mp3_44100_64";

export class ElevenLabsEngine implements VoiceEngine {
  constructor(
    private readonly apiKey: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async speak(text: string, language: Language, voice: VoiceChoice) {
    let response: Response;
    try {
      response = await this.fetchFn(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice.voiceId)}?output_format=${OUTPUT_FORMAT}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "xi-api-key": this.apiKey },
          body: JSON.stringify({ text, model_id: voice.model ?? DEFAULT_MODEL, language_code: language }),
          signal: AbortSignal.timeout(120_000),
        },
      );
    } catch (error) {
      return err(failure("unavailable", true, `ElevenLabs request failed: ${String(error)}`));
    }
    if (!response.ok) {
      const retryable = response.status === 429 || response.status >= 500;
      const code = response.status === 429 ? "rate_limited" : retryable ? "unavailable" : "rejected";
      return err(
        failure(code, retryable, `ElevenLabs returned ${response.status}: ${await response.text()}`),
      );
    }
    const audio = new Uint8Array(await response.arrayBuffer());
    return ok({ audio, mimeType: "audio/mpeg" as const, durationMs: mp3DurationMs(audio) });
  }
}

const failure = (code: ProviderFailure["code"], retryable: boolean, message: string): ProviderFailure => ({
  kind: "provider",
  code,
  retryable,
  message,
});
