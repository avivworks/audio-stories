import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  giveUpNarration,
  narrateClip,
  publishIfComplete,
  retryNarration,
  startNarration,
  uploadRecording,
  type NarrationDeps,
} from "@/application/narration/narration";
import { runNextJob, type RunnerDeps } from "@/application/jobs/runner";
import { err, ok } from "@/domain/shared/result";
import { SupabaseAudioStore } from "@/infrastructure/supabase/audio-store";
import { SupabaseJobQueue } from "@/infrastructure/supabase/job-queue";
import { SupabaseNarrationRepository } from "@/infrastructure/supabase/narration-repository";
import { SupabaseStoryRepository } from "@/infrastructure/supabase/story-repository";
import type { NarrationSynthesizer } from "@/interfaces/narration-synthesizer";
import { ManifestSchema } from "@/schemas/story/v1/manifest";
import { StoryDocumentSchema } from "@/schemas/story/v1/story";
import { fakeMp3 } from "../support/fake-mp3";
import { shape3Story } from "../unit/story/fixtures/stories";
import { admin, createChild, createParent } from "./support/supabase";

const document = StoryDocumentSchema.parse(shape3Story);
const allSlots = [
  "opening",
  "pickA1",
  "pickA2",
  "pickB1",
  "pickB2",
  "middle",
  "ending1",
  "ending2",
  "pickA",
  "pickB",
  "choice",
];

// Speaks every slot except the ones told to fail (retryable or not).
function synthesizer(
  failing: Record<string, "hard" | "retryable"> = {},
): NarrationSynthesizer & { spoken: string[] } {
  const spoken: string[] = [];
  return {
    spoken,
    async synthesize(text) {
      const slot =
        Object.entries(document.segments).find(([, s]) => s.text === text)?.[0] ??
        Object.entries(document.prompts).find(([, p]) => p.text === text)?.[0] ??
        "?";
      spoken.push(slot);
      const mode = failing[slot];
      if (mode)
        return err({
          kind: "provider",
          code: "unavailable",
          retryable: mode === "retryable",
          message: `TTS failed on ${slot}`,
        });
      return ok({ audio: fakeMp3(20), mimeType: "audio/mpeg", durationMs: 522 });
    },
  };
}

describe("narration", () => {
  const db = admin();
  const stories = new SupabaseStoryRepository(db);
  const queue = new SupabaseJobQueue(db);
  let parentId: string;
  let childId: string;

  const deps = (synth: NarrationSynthesizer): NarrationDeps => ({
    stories,
    narration: new SupabaseNarrationRepository(db),
    audio: new SupabaseAudioStore(db),
    queue,
    synthesizer: synth,
  });

  const runner = (d: NarrationDeps): RunnerDeps => ({
    queue,
    handlers: {
      generate_version: { run: async () => {}, giveUp: async () => {} },
      narrate_clip: { run: (job) => narrateClip(job, d), giveUp: (job, m) => giveUpNarration(job, m, d) },
    },
  });

  const drain = async (d: NarrationDeps) => {
    while (await runNextJob(runner(d)));
  };

  // A story with an approved version ready to narrate.
  const approvedVersion = async (storyId?: string) => {
    if (storyId) {
      const { versionId } = await stories.createVersion(storyId, {
        state: "approved",
        shape: "shape3",
        language: "en",
        inputs: { world: "", characters: "", preferences: "", contentRules: "" },
        document,
      });
      return { storyId, versionId };
    }
    const created = await stories.createStory({
      parentId,
      childProfileId: childId,
      isBaseline: false,
      shape: "shape3",
      language: "en",
      inputs: { world: "", characters: "", preferences: "", contentRules: "" },
    });
    await stories.updateVersion(created.versionId, { state: "approved", document }, "generating");
    return created;
  };

  const state = async (versionId: string) => {
    const read = await stories.getVersion(versionId);
    return read.ok ? read.value.state : "missing";
  };
  const publishedPointer = async (storyId: string) =>
    (await db.from("stories").select("published_version_id").eq("id", storyId).single()).data
      ?.published_version_id;

  beforeAll(async () => {
    const parent = await createParent();
    parentId = parent.id;
    childId = await createChild(parent);
  });

  beforeEach(async () => {
    await db.from("jobs").delete().neq("id", 0);
  });

  it("narrates every segment and prompt after approval, then publishes with a manifest", async () => {
    const d = deps(synthesizer());
    const { storyId, versionId } = await approvedVersion();
    await startNarration(versionId, d);
    expect(await state(versionId)).toBe("narrating");
    const { count } = await db
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .eq("version_id", versionId);
    expect(count).toBe(allSlots.length);

    await drain(d);
    expect(await state(versionId)).toBe("published");
    expect(await publishedPointer(storyId)).toBe(versionId);

    const { data } = await db.from("story_versions").select("manifest").eq("id", versionId).single();
    const manifest = ManifestSchema.parse(data!.manifest);
    expect(manifest.slots.map((s) => s.key).sort()).toEqual([...allSlots].sort());
    for (const slot of manifest.slots) {
      expect(slot.path).toBe(`stories/${storyId}/versions/${versionId}/${slot.key}.mp3`);
      expect(slot.durationMs).toBe(522);
    }
    const file = await db.storage.from("story-audio").download(manifest.slots[0]!.path);
    expect(file.error).toBeNull();
  });

  it("keeps the story hidden when one clip fails, and an uploaded recording completes it (AE2)", async () => {
    const d = deps(synthesizer({ pickB2: "hard" }));
    const { storyId, versionId } = await approvedVersion();
    await startNarration(versionId, d);
    await drain(d);

    expect(await state(versionId)).toBe("narration_failed");
    expect(await publishedPointer(storyId)).toBeNull();
    const assets = await new SupabaseNarrationRepository(db).list(versionId);
    expect(assets.find((a) => a.slotKey === "pickB2")).toMatchObject({
      status: "failed",
      error: "TTS failed on pickB2",
    });
    expect(assets.filter((a) => a.status === "ready")).toHaveLength(allSlots.length - 1);

    await uploadRecording(versionId, "pickB2", { audio: fakeMp3(10), durationMs: 261 }, d);
    expect(await state(versionId)).toBe("published");
    expect(await publishedPointer(storyId)).toBe(versionId);
  });

  it("publishes after a retry once the provider recovers", async () => {
    const failing = deps(synthesizer({ middle: "hard" }));
    const { versionId } = await approvedVersion();
    await startNarration(versionId, failing);
    await drain(failing);
    expect(await state(versionId)).toBe("narration_failed");

    const healthy = deps(synthesizer());
    await retryNarration(versionId, healthy);
    await drain(healthy);
    expect(await state(versionId)).toBe("published");
  });

  it("retries a temporary TTS failure later instead of failing the clip", async () => {
    const d = deps(synthesizer({ opening: "retryable" }));
    const { versionId } = await approvedVersion();
    await startNarration(versionId, d);
    await drain(d);
    expect(await state(versionId)).toBe("narrating");
    const { data } = await db
      .from("jobs")
      .select("state, slot_key")
      .eq("version_id", versionId)
      .eq("state", "queued");
    expect(data).toEqual([{ state: "queued", slot_key: "opening" }]);
  });

  it("keeps version 1 live until version 2 has all its audio (AE1)", async () => {
    const d = deps(synthesizer());
    const first = await approvedVersion();
    await startNarration(first.versionId, d);
    await drain(d);
    expect(await publishedPointer(first.storyId)).toBe(first.versionId);

    const second = await approvedVersion(first.storyId);
    await startNarration(second.versionId, deps(synthesizer({ ending2: "retryable" })));
    await drain(deps(synthesizer({ ending2: "retryable" })));
    expect(await publishedPointer(first.storyId)).toBe(first.versionId);

    // A past timestamp, so host-vs-database clock skew cannot keep the job "not yet due".
    await db.from("jobs").update({ run_after: "2000-01-01T00:00:00Z" }).eq("version_id", second.versionId);
    await drain(d);
    expect(await publishedPointer(first.storyId)).toBe(second.versionId);
  });

  it("does not synthesize a slot that already has an uploaded recording", async () => {
    const synth = synthesizer();
    const d = deps(synth);
    const { versionId } = await approvedVersion();
    await startNarration(versionId, d);
    await uploadRecording(versionId, "opening", { audio: fakeMp3(5), durationMs: 130 }, d);
    await drain(d);
    expect(synth.spoken).not.toContain("opening");
    expect(await state(versionId)).toBe("published");
  });

  it("does not publish while slots are still pending", async () => {
    const d = deps(synthesizer());
    const { versionId } = await approvedVersion();
    await startNarration(versionId, d);
    expect(await publishIfComplete(versionId, d)).toBe(false);
  });

  it("publishes when the last pending clip lands after the parent uploaded the failed one", async () => {
    const d = deps(synthesizer({ opening: "hard" }));
    const { storyId, versionId } = await approvedVersion();
    await startNarration(versionId, d);
    // Only the first clip runs: it fails, while the other clips are still queued.
    await runNextJob(runner(d));
    expect(await state(versionId)).toBe("narration_failed");

    await uploadRecording(versionId, "opening", { audio: fakeMp3(5), durationMs: 130 }, d);
    expect(await state(versionId)).toBe("narration_failed");
    await drain(d);
    expect(await state(versionId)).toBe("published");
    expect(await publishedPointer(storyId)).toBe(versionId);
  });

  it("publishes on Retry when every clip already has audio", async () => {
    const d = deps(synthesizer());
    const { storyId, versionId } = await approvedVersion();
    await startNarration(versionId, d);
    await db.from("jobs").delete().eq("version_id", versionId);
    for (const slot of allSlots) {
      await uploadRecording(versionId, slot, { audio: fakeMp3(5), durationMs: 130 }, d);
    }
    // As left by the bug this guards against: every clip ready, version still marked failed.
    await db.from("story_versions").update({ state: "narration_failed", manifest: null }).eq("id", versionId);
    await db.from("stories").update({ published_version_id: null }).eq("id", storyId);

    await retryNarration(versionId, d);
    expect(await state(versionId)).toBe("published");
    expect(await publishedPointer(storyId)).toBe(versionId);
  });

  it("publishes a version only once, even if two jobs finish it", async () => {
    const d = deps(synthesizer());
    const { versionId } = await approvedVersion();
    await startNarration(versionId, d);
    await drain(d);
    expect(await state(versionId)).toBe("published");
    expect(await publishIfComplete(versionId, d)).toBe(false);
    expect(await stories.publishVersion(versionId, { slots: [] })).toBe(false);
  });
});
