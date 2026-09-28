import { generateVersion, giveUpGeneration } from "@/application/jobs/generate-version";
import type { RunnerDeps } from "@/application/jobs/runner";
import { english } from "./language/english";
import { hebrew } from "./language/hebrew";
import { createAnthropicAdapters } from "./llm/anthropic/adapter";
import { createServiceClient } from "./supabase/client";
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
  return {
    queue: new SupabaseJobQueue(db),
    handlers: {
      generate_version: {
        run: (job) => generateVersion(job, generateDeps),
        giveUp: (job, message) => giveUpGeneration(job, message, generateDeps),
      },
      // Narration jobs arrive with U9.
      narrate_clip: {
        run: async () => {
          throw new Error("Narration is not implemented yet");
        },
        giveUp: async () => {},
      },
    },
  };
}
