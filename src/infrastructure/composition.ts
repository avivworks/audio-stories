import { TextToSpeechClient } from "@google-cloud/text-to-speech";
import { generateVersion, giveUpGeneration } from "@/application/jobs/generate-version";
import type { RunnerDeps } from "@/application/jobs/runner";
import { giveUpNarration, narrateClip, type NarrationDeps } from "@/application/narration/narration";
import type { StoryServiceDeps } from "@/application/story-service";
import type { ContentReviewer } from "@/interfaces/content-reviewer";
import type { NarrationSynthesizer } from "@/interfaces/narration-synthesizer";
import type { StoryGenerator } from "@/interfaces/story-generator";
import { fixtureGenerator, fixtureReviewer, fixtureSynthesizer, fixturesEnabled } from "./fixtures/providers";
import { english } from "./language/english";
import { hebrew } from "./language/hebrew";
import { modelChoicesFromEnv } from "./llm/config";
import { createLlmAdapters } from "./llm/factory";
import { SupabaseAudioStore } from "./supabase/audio-store";
import { createServiceClient, type Db } from "./supabase/client";
import { SupabaseJobQueue } from "./supabase/job-queue";
import { SupabaseNarrationRepository } from "./supabase/narration-repository";
import { SupabasePilotEvents } from "./supabase/pilot-events";
import { SupabaseStoryRepository } from "./supabase/story-repository";
import { ElevenLabsEngine } from "./tts/elevenlabs/engine";
import { GoogleTtsEngine, type GoogleSpeechClient } from "./tts/google/engine";
import { voiceChoicesFromEnv } from "./tts/voice-config";
import { ConfiguredNarrationSynthesizer } from "./tts/voice-synthesizer";

// Composition root: the only place adapters meet use cases.

const required = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
};

export const languageProfiles = { en: english, he: hebrew };

export const serviceDb = (): Db =>
  createServiceClient(required("NEXT_PUBLIC_SUPABASE_URL"), required("SUPABASE_SERVICE_ROLE_KEY"));

interface AiProviders {
  generator: StoryGenerator;
  reviewer: ContentReviewer;
  synthesizer: NarrationSynthesizer;
}

// Real providers, or offline fixtures with AI_PROVIDERS=fixture (never in production).
export function aiProviders(): AiProviders {
  if (fixturesEnabled()) {
    return { generator: fixtureGenerator, reviewer: fixtureReviewer, synthesizer: fixtureSynthesizer };
  }
  const { generator, reviewer } = createLlmAdapters(modelChoicesFromEnv(process.env));
  return { generator, reviewer, synthesizer: createNarrationSynthesizer() };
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

function narrationDeps(
  stories: SupabaseStoryRepository,
  db: Db,
  synthesizer: NarrationSynthesizer,
): NarrationDeps {
  return {
    stories,
    narration: new SupabaseNarrationRepository(db),
    audio: new SupabaseAudioStore(db),
    queue: new SupabaseJobQueue(db),
    synthesizer,
  };
}

// Server-side wiring for the job runner.
export function createRunnerDeps(): RunnerDeps {
  const db = serviceDb();
  const stories = new SupabaseStoryRepository(db);
  const { generator, reviewer, synthesizer } = aiProviders();
  const generateDeps = { stories, generator, reviewer, languages: languageProfiles };
  const narration = narrationDeps(stories, db, synthesizer);
  return {
    queue: narration.queue,
    handlers: {
      generate_version: {
        run: (job, context) => generateVersion(job, generateDeps, context),
        giveUp: (job, message) => giveUpGeneration(job, message, generateDeps),
      },
      narrate_clip: {
        run: (job) => narrateClip(job, narration),
        giveUp: (job, message) => giveUpNarration(job, message, narration),
      },
    },
  };
}

// Services for a signed-in parent. Stories are read and changed through the parent's own session,
// so row-level security guards every step; narration (which publishes), jobs and audio files are
// server-only and go through the service client after the story service has read the version
// through that session, which is the ownership check.
export function createParentServices(sessionDb: Db, wakeRunner: () => void): StoryServiceDeps {
  const stories = new SupabaseStoryRepository(sessionDb);
  const db = serviceDb();
  const narration = narrationDeps(new SupabaseStoryRepository(db), db, aiProviders().synthesizer);
  return {
    stories,
    queue: narration.queue,
    narration,
    events: new SupabasePilotEvents(sessionDb),
    languages: languageProfiles,
    wakeRunner,
  };
}
