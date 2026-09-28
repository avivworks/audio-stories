import { describe, expect, it } from "vitest";
import { ElevenLabsEngine } from "@/infrastructure/tts/elevenlabs/engine";
import { GoogleTtsEngine, type GoogleSpeechClient } from "@/infrastructure/tts/google/engine";
import { ConfiguredNarrationSynthesizer, type VoiceEngine } from "@/infrastructure/tts/voice-synthesizer";
import { fakeMp3 } from "../support/fake-mp3";
import { describeTtsContract, type TtsHarness, type TtsOutage } from "./narration-synthesizer.contract";

const sample = fakeMp3(50);

function elevenLabsHarness(): TtsHarness {
  let respond: () => Promise<Response> = async () => new Response(new Blob([sample.slice()]));
  let last: { url: string; body: unknown } | undefined;
  const fetchFn = (async (url: string, init: RequestInit) => {
    last = { url, body: JSON.parse(String(init.body)) };
    return respond();
  }) as unknown as typeof fetch;
  const statusFor: Record<Exclude<TtsOutage, "network">, number> = {
    server_error: 503,
    rate_limit: 429,
    bad_request: 422,
  };
  return {
    voice: { provider: "elevenlabs", voiceId: "voice-123", model: "eleven_v4" },
    engine: () => new ElevenLabsEngine("key", fetchFn),
    succeedWith: (audio) => (respond = async () => new Response(new Blob([audio.slice()]))),
    fail: (outage) =>
      (respond =
        outage === "network"
          ? async () => Promise.reject(new TypeError("fetch failed"))
          : async () => new Response("error", { status: statusFor[outage] })),
    lastRequest: () => last,
  };
}

function googleHarness(): TtsHarness {
  let respond: () => Promise<[{ audioContent: Uint8Array }]> = async () => [{ audioContent: sample }];
  let last: unknown;
  const client: GoogleSpeechClient = {
    synthesizeSpeech: async (request) => {
      last = request;
      return respond();
    },
  };
  const grpcCode: Record<TtsOutage, number> = {
    server_error: 13,
    rate_limit: 8,
    network: 14,
    bad_request: 3,
  };
  return {
    voice: { provider: "google", voiceId: "he-IL-Wavenet-A" },
    engine: () => new GoogleTtsEngine(client),
    succeedWith: (audio) => (respond = async () => [{ audioContent: audio }]),
    fail: (outage) =>
      (respond = async () => Promise.reject(Object.assign(new Error(outage), { code: grpcCode[outage] }))),
    lastRequest: () => last,
  };
}

describeTtsContract("ElevenLabsEngine", elevenLabsHarness, sample);
describeTtsContract("GoogleTtsEngine", googleHarness, sample);

describe("ConfiguredNarrationSynthesizer", () => {
  const recording = (name: string, calls: string[]): VoiceEngine => ({
    speak: async (_text, language, voice) => {
      calls.push(`${name}:${language}:${voice.voiceId}`);
      return { ok: true, value: { audio: sample, mimeType: "audio/mpeg", durationMs: 1 } };
    },
  });

  it("routes each language to its configured provider and voice", async () => {
    const calls: string[] = [];
    const synth = new ConfiguredNarrationSynthesizer(
      { en: { provider: "elevenlabs", voiceId: "en-v" }, he: { provider: "google", voiceId: "he-v" } },
      { elevenlabs: recording("elevenlabs", calls), google: recording("google", calls) },
    );
    await synth.synthesize("Hello", "en");
    await synth.synthesize("שלום", "he");
    expect(calls).toEqual(["elevenlabs:en:en-v", "google:he:he-v"]);
  });

  it("changing the Hebrew voice setting switches provider without touching callers", async () => {
    const calls: string[] = [];
    const engines = { elevenlabs: recording("elevenlabs", calls), google: recording("google", calls) };
    await new ConfiguredNarrationSynthesizer(
      { he: { provider: "google", voiceId: "g" } },
      engines,
    ).synthesize("א", "he");
    await new ConfiguredNarrationSynthesizer(
      { he: { provider: "elevenlabs", voiceId: "e" } },
      engines,
    ).synthesize("א", "he");
    expect(calls).toEqual(["google:he:g", "elevenlabs:he:e"]);
  });

  it("fails without retrying when a language has no voice configured", async () => {
    const result = await new ConfiguredNarrationSynthesizer({}, {}).synthesize("Hello", "en");
    expect(result).toMatchObject({ ok: false, error: { kind: "provider", retryable: false } });
  });
});
