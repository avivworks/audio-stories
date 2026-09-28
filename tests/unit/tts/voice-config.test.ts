import { describe, expect, it } from "vitest";
import { parseVoiceChoice, voiceChoicesFromEnv } from "@/infrastructure/tts/voice-config";

describe("voice configuration", () => {
  it("parses provider, voice and optional model", () => {
    expect(parseVoiceChoice("elevenlabs:abc123:eleven_v4")).toEqual({
      provider: "elevenlabs",
      voiceId: "abc123",
      model: "eleven_v4",
    });
    expect(parseVoiceChoice("google:he-IL-Standard-A")).toEqual({
      provider: "google",
      voiceId: "he-IL-Standard-A",
    });
  });

  it("rejects unknown providers and missing voices", () => {
    expect(() => parseVoiceChoice("azure:x")).toThrow();
    expect(() => parseVoiceChoice("google:")).toThrow();
  });

  it("reads one voice per language from the environment, allowing different providers", () => {
    expect(
      voiceChoicesFromEnv({
        NARRATION_VOICE_EN: "elevenlabs:en-voice",
        NARRATION_VOICE_HE: "google:he-IL-Wavenet-A",
      }),
    ).toEqual({
      en: { provider: "elevenlabs", voiceId: "en-voice" },
      he: { provider: "google", voiceId: "he-IL-Wavenet-A" },
    });
  });
});
