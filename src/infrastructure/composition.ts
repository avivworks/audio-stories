import { TextToSpeechClient } from "@google-cloud/text-to-speech";
import { generateVersion, giveUpGeneration } from "@/application/jobs/generate-version";
import { giveUpNarration, narrateClip, type NarrationDeps } from "@/application/narration/narration";
import type { RunnerDeps } from "@/application/jobs/runner";
import { english } from "./language/english";
import { hebrew } from "./language/hebrew";
import { createAnthropicAdapters } from "./llm/anthropic/adapter";
import { SupabaseAudioStore } from "./supabase/audio-store";
import { createServiceClient } from "./supabase/client";
import { SupabaseNarrationRepository } from "./supabase/narration-repository";
import { ElevenLabsEngine } from "./tts/elevenlabs/engine";
import { GoogleTtsEngine, type GoogleSpeechClient } from "./tts/google/engine";
import { voiceChoicesFromEnv } from "./tts/voice-config";
import { ConfiguredNarrationSynthesizer } from "./tts/voice-synthesizer";
import { SupabaseJobQueue } from "./supabase/job-queue";
import { SupabaseStoryRepository } from "./supabase/story-repository";

const required = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
};

export const languageProfiles = { en: english, he: hebrew };

// Server-side wiring for the job runner (composition root; the only place adapters meet use cases).
export function createRunnerDeps(): RunnerDeps {
  const db = createServiceClient(required("NEXT_PUBLIC_SUPABASE_URL"), required("SUPABASE_SERVICE_ROLE_KEY"));
  const stories = new SupabaseStoryRepository(db);
  const { generator, reviewer } = createAnthropicAdapters({
    model: process.env.ANTHROPIC_MODEL || "claude-opus-5",
  });
  const generateDeps = { stories, generator, reviewer, languages: languageProfiles };
  const queue = new SupabaseJobQueue(db);
  const narrationDeps: NarrationDeps = {
    stories,
    narration: new SupabaseNarrationRepository(db),
    audio: new SupabaseAudioStore(db),
    queue,
    synthesizer: createNarrationSynthesizer(),
  };
  return {
    queue,
    handlers: {
      generate_version: {
        run: (job) => generateVersion(job, generateDeps),
        giveUp: (job, message) => giveUpGeneration(job, message, generateDeps),
      },
      narrate_clip: {
        run: (job) => narrateClip(job, narrationDeps),
        giveUp: (job, message) => giveUpNarration(job, message, narrationDeps),
      },
    },
  };
}

// Voices per language come from NARRATION_VOICE_EN / NARRATION_VOICE_HE (set from the benchmark).
export function createNarrationSynthesizer() {
  const voices = voiceChoicesFromEnv(process.env);
  const usesGoogle = Object.values(voices).some((voice) => voice?.provider === "google");
  const elevenLabsKey = process.env.ELEVENLABS_API_KEY;
  return new ConfiguredNarrationSynthesizer(voices, {
    ...(elevenLabsKey && { elevenlabs: new ElevenLabsEngine(elevenLabsKey) }),
    ...(usesGoogle && {
      google: new GoogleTtsEngine(new TextToSpeechClient() as unknown as GoogleSpeechClient),
    }),
  });
}
