// Renders the benchmark scripts with every candidate voice and stores the clips (plan R40, U12).
// Run: npm run benchmark:generate   (reads .env.local; costs real TTS credits)
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { generateBenchmarkClips } from "@/application/benchmark";
import { serviceDb } from "@/infrastructure/composition";
import { SupabaseBenchmarkRepository } from "@/infrastructure/supabase/benchmark-repository";
import { ElevenLabsEngine } from "@/infrastructure/tts/elevenlabs/engine";
import { GoogleTtsEngine, type GoogleSpeechClient } from "@/infrastructure/tts/google/engine";
import { parseVoiceChoice } from "@/infrastructure/tts/voice-config";
import { EngineVoiceSampler } from "@/infrastructure/tts/voice-synthesizer";
import type { BenchmarkPassage } from "@/interfaces/benchmark";
import type { Language } from "@/schemas/story/v1/story";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Environment variables may already be set.
}

const candidates = JSON.parse(readFileSync("evaluation/benchmark/candidates.json", "utf8")) as Record<
  Language,
  string[]
>;
const script = (language: Language) =>
  (
    JSON.parse(readFileSync(`evaluation/benchmark/scripts/${language}.json`, "utf8")) as {
      passages: BenchmarkPassage[];
    }
  ).passages;

describe("narration benchmark generation", () => {
  it("renders every passage with every candidate voice", { timeout: 1_800_000 }, async () => {
    const { TextToSpeechClient } = await import("@google-cloud/text-to-speech");
    const sampler = new EngineVoiceSampler({
      ...(process.env.ELEVENLABS_API_KEY && {
        elevenlabs: new ElevenLabsEngine(process.env.ELEVENLABS_API_KEY),
      }),
      ...(process.env.GOOGLE_APPLICATION_CREDENTIALS && {
        google: new GoogleTtsEngine(new TextToSpeechClient() as unknown as GoogleSpeechClient),
      }),
    });
    const db = serviceDb();
    const store = {
      async put(path: string, audio: Uint8Array, mimeType: string) {
        const { error } = await db.storage
          .from("benchmark-audio")
          .upload(path, new Blob([audio.slice()], { type: mimeType }), {
            contentType: mimeType,
            upsert: true,
          });
        if (error) throw new Error(error.message);
      },
    };
    for (const language of ["en", "he"] as const) {
      const voices = candidates[language].map((value) => parseVoiceChoice(value)!);
      if (voices.length === 0) {
        console.log(`${language}: no candidate voices in evaluation/benchmark/candidates.json`);
        continue;
      }
      const result = await generateBenchmarkClips(language, script(language), voices, {
        sampler,
        store,
        clips: new SupabaseBenchmarkRepository(db),
      });
      console.log(`${language}: ${result.created} clips`, result.failures);
      expect(result.failures).toEqual([]);
    }
  });
});
