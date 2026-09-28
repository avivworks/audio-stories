// Contract every TTS engine must pass behind the NarrationSynthesizer port (plan KTD6).
import { describe, expect, it } from "vitest";
import type { VoiceEngine } from "@/infrastructure/tts/voice-synthesizer";
import type { VoiceChoice } from "@/infrastructure/tts/voice-config";

export type TtsOutage = "server_error" | "rate_limit" | "bad_request" | "network";

export interface TtsHarness {
  engine(): VoiceEngine;
  voice: VoiceChoice;
  succeedWith(audio: Uint8Array): void;
  fail(outage: TtsOutage): void;
  // What the engine sent for the last call, as plain JSON.
  lastRequest(): unknown;
}

export function describeTtsContract(name: string, setup: () => TtsHarness, sample: Uint8Array) {
  describe(`${name} satisfies the narration contract`, () => {
    it.each(["en", "he"] as const)("returns MP3 audio with its duration for %s", async (language) => {
      const h = setup();
      h.succeedWith(sample);
      const result = await h.engine().speak("Once upon a time", language, h.voice);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value.mimeType).toBe("audio/mpeg");
        expect(result.value.audio).toEqual(sample);
        expect(result.value.durationMs).toBeGreaterThan(0);
      }
    });

    it("sends the text and the configured voice", async () => {
      const h = setup();
      h.succeedWith(sample);
      await h.engine().speak("שלום עולם", "he", h.voice);
      const sent = JSON.stringify(h.lastRequest());
      expect(sent).toContain("שלום עולם");
      expect(sent).toContain(h.voice.voiceId);
    });

    it.each([
      ["server_error", true],
      ["rate_limit", true],
      ["network", true],
      ["bad_request", false],
    ] as const)("maps %s to a provider failure (retryable: %s)", async (outage, retryable) => {
      const h = setup();
      h.fail(outage);
      const result = await h.engine().speak("Hello", "en", h.voice);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error).toMatchObject({ kind: "provider", retryable });
    });
  });
}
