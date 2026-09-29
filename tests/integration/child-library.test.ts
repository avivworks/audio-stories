import { beforeAll, describe, expect, it } from "vitest";
import { childLibrary } from "@/application/child-library";
import { SupabaseAudioStore } from "@/infrastructure/supabase/audio-store";
import { SupabaseChildLibrary } from "@/infrastructure/supabase/child-library";
import { SupabaseStoryRepository } from "@/infrastructure/supabase/story-repository";
import { StoryDocumentSchema } from "@/schemas/story/v1/story";
import { fakeMp3 } from "../support/fake-mp3";
import { linearStory } from "../unit/story/fixtures/stories";
import { admin, createChild, createParent, type TestParent } from "./support/supabase";

const document = StoryDocumentSchema.parse(linearStory);
const inputs = { world: "", characters: "", preferences: "", contentRules: "" };

describe("child library (R23, R32)", () => {
  const db = admin();
  let parent: TestParent;
  let noa: string;
  let ido: string;

  // Creates a story and, unless told otherwise, publishes it with audio for every slot.
  async function story(
    owner: TestParent,
    childId: string | null,
    options: { publish?: boolean; baseline?: boolean } = {},
  ) {
    const { storyId, versionId } = await new SupabaseStoryRepository(owner.db).createStory({
      parentId: owner.id,
      childProfileId: childId,
      isBaseline: options.baseline ?? false,
      shape: "linear",
      language: "en",
      inputs,
    });
    if (options.publish === false) return { storyId, versionId };
    const slots = ["part1", "part2", "part3"].map((key) => ({
      key,
      kind: "segment" as const,
      path: `stories/${storyId}/versions/${versionId}/${key}.mp3`,
      durationMs: 500,
    }));
    for (const slot of slots) {
      await db.storage
        .from("story-audio")
        .upload(slot.path, new Blob([fakeMp3(5).slice()]), { contentType: "audio/mpeg" });
    }
    await db
      .from("story_versions")
      .update({ state: "published", document, manifest: { slots } })
      .eq("id", versionId);
    await db.from("stories").update({ published_version_id: versionId }).eq("id", storyId);
    return { storyId, versionId };
  }

  const library = (owner: TestParent, childId: string) =>
    childLibrary(childId, {
      library: new SupabaseChildLibrary(owner.db),
      audio: new SupabaseAudioStore(owner.db),
    });

  beforeAll(async () => {
    parent = await createParent();
    [noa, ido] = await Promise.all([createChild(parent, "Noa"), createChild(parent, "Ido")]);
  });

  it("lists only the child's own published, non-removed stories, with playable audio", async () => {
    const published = await story(parent, noa);
    await story(parent, noa, { publish: false });
    const removed = await story(parent, noa);
    await db.from("stories").update({ removed_at: new Date().toISOString() }).eq("id", removed.storyId);
    await story(parent, ido);

    const stories = await library(parent, noa);
    expect(stories.map((s) => s.storyId)).toEqual([published.storyId]);
    const url = stories[0]!.audio.part1!;
    expect((await fetch(url)).ok).toBe(true);
  });

  it("includes a baseline story once the parent adds it to the child's library", async () => {
    const operator = await createParent({ operator: true });
    const baseline = await story(operator, null, { baseline: true });
    const before = await library(parent, ido);
    expect(before.some((s) => s.storyId === baseline.storyId)).toBe(false);

    await parent.db.from("library_entries").insert({ child_profile_id: ido, story_id: baseline.storyId });
    const after = await library(parent, ido);
    expect(after.find((s) => s.storyId === baseline.storyId)).toMatchObject({ isBaseline: true });
  });

  it("shows another parent nothing from this child's library", async () => {
    const other = await createParent();
    expect(await library(other, noa)).toEqual([]);
  });

  describe("keeps a broken story out while the rest still play", () => {
    let child: string;
    let healthy: { storyId: string; versionId: string };

    beforeAll(async () => {
      child = await createChild(parent, "Maya");
      healthy = await story(parent, child);
    });

    const onlyHealthy = async () =>
      expect((await library(parent, child)).map((s) => s.storyId)).toEqual([healthy.storyId]);

    it("skips a story whose stored document does not match the schema", async () => {
      const { versionId } = await story(parent, child);
      await db
        .from("story_versions")
        .update({ document: { schemaVersion: 1, shape: "linear" } })
        .eq("id", versionId);
      await onlyHealthy();
    });

    it("skips a story whose stored manifest does not match the schema", async () => {
      const { versionId } = await story(parent, child);
      await db
        .from("story_versions")
        .update({ manifest: { slots: [{ key: "part1" }] } })
        .eq("id", versionId);
      await onlyHealthy();
    });

    it("skips a story with a missing audio file", async () => {
      const { storyId, versionId } = await story(parent, child);
      await db.storage.from("story-audio").remove([`stories/${storyId}/versions/${versionId}/part2.mp3`]);
      await onlyHealthy();
    });

    it("skips a story whose pointed-at version is no longer published", async () => {
      const { versionId } = await story(parent, child);
      await db.from("story_versions").update({ state: "in_review" }).eq("id", versionId);
      await onlyHealthy();
    });
  });
});
