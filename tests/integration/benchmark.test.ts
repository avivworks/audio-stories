import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { generateBenchmarkClips } from "@/application/benchmark";
import { err, ok } from "@/domain/shared/result";
import { SupabaseBenchmarkRepository } from "@/infrastructure/supabase/benchmark-repository";
import type { BenchmarkPassage } from "@/interfaces/benchmark";
import type { VoiceSampler } from "@/interfaces/narration-synthesizer";
import { fakeMp3 } from "../support/fake-mp3";
import { admin, createParent, type TestParent } from "./support/supabase";

const passages = (
  JSON.parse(readFileSync("evaluation/benchmark/scripts/he.json", "utf8")) as { passages: BenchmarkPassage[] }
).passages;
const voices = [
  { provider: "elevenlabs" as const, voiceId: "v-el", model: "eleven_v4" },
  { provider: "google" as const, voiceId: "he-IL-Wavenet-A" },
];

describe("narration benchmark (R40)", () => {
  const db = admin();
  let operator: TestParent;
  let sessionId: string;

  const sampler = (failing?: string): VoiceSampler => ({
    async speakWith(text, _language, voice) {
      if (voice.voiceId === failing)
        return err({ kind: "provider", code: "rejected", retryable: false, message: "no access" });
      return ok({ audio: fakeMp3(10), mimeType: "audio/mpeg", durationMs: 261 + text.length });
    },
  });
  const store = {
    async put(path: string, audio: Uint8Array, mimeType: string) {
      const { error } = await db.storage
        .from("benchmark-audio")
        .upload(path, new Blob([audio.slice()], { type: mimeType }), { contentType: mimeType, upsert: true });
      if (error) throw new Error(error.message);
    },
  };

  beforeAll(async () => {
    await db.from("benchmark_clips").delete().neq("passage_id", "");
    operator = await createParent({ operator: true });
  });

  it("creates one clip per passage and voice", async () => {
    const result = await generateBenchmarkClips("he", passages, voices, {
      sampler: sampler(),
      store,
      clips: new SupabaseBenchmarkRepository(db),
    });
    expect(result).toEqual({ created: passages.length * voices.length, failures: [] });
    expect(await new SupabaseBenchmarkRepository(operator.db).listClips("he")).toHaveLength(
      passages.length * voices.length,
    );
  });

  it("reports a voice the provider refuses without stopping the others", async () => {
    const result = await generateBenchmarkClips("he", passages.slice(0, 1), voices, {
      sampler: sampler("v-el"),
      store,
      clips: new SupabaseBenchmarkRepository(db),
    });
    expect(result.created).toBe(1);
    expect(result.failures[0]).toContain("no access");
  });

  it("saves ratings on all five criteria and averages them per voice", async () => {
    const repo = new SupabaseBenchmarkRepository(operator.db);
    sessionId = await repo.createSession("he", 4);
    const [first, second] = (await repo.listClips("he")).filter((clip) => clip.voice.provider === "google");
    await repo.rate(sessionId, first!.id, {
      naturalness: 4,
      pronunciation: 3,
      followed: "yes",
      pleasant: 5,
      namesAndDialogue: 2,
      notes: "stumbled on Tzipi",
    });
    await repo.rate(sessionId, second!.id, {
      naturalness: 2,
      pronunciation: 5,
      followed: "partly",
      pleasant: 3,
      namesAndDialogue: 4,
      notes: "",
    });
    expect((await repo.ratedClipIds(sessionId)).sort()).toEqual([first!.id, second!.id].sort());

    const { data } = await operator.db
      .from("benchmark_results")
      .select("*")
      .eq("provider", "google")
      .eq("language", "he");
    expect(data?.[0]).toMatchObject({
      ratings: 2,
      naturalness: 3,
      pronunciation: 4,
      followed_share: 0.75,
      pleasant: 4,
      names_and_dialogue: 3,
    });
  });

  it("keeps clips, sessions and audio away from non-operators", async () => {
    const parent = await createParent();
    expect((await parent.db.from("benchmark_clips").select("id")).data ?? []).toEqual([]);
    expect((await parent.db.from("benchmark_sessions").insert({ language: "he" })).error).not.toBeNull();
    const clip = (await new SupabaseBenchmarkRepository(operator.db).listClips("he"))[0]!;
    expect((await parent.db.storage.from("benchmark-audio").download(clip.storagePath)).error).not.toBeNull();
  });
});
