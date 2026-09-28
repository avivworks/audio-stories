import { beforeAll, describe, expect, it } from "vitest";
import { SupabaseStoryRepository } from "@/infrastructure/supabase/story-repository";
import { admin, createChild, createParent, type TestParent } from "./support/supabase";

const inputs = { world: "A forest", characters: "Noa", preferences: "", contentRules: "" };

describe("row-level security", () => {
  let a: TestParent;
  let b: TestParent;
  let operator: TestParent;
  let aChild: string;
  let aStory: { storyId: string; versionId: string };

  beforeAll(async () => {
    [a, b, operator] = await Promise.all([createParent(), createParent(), createParent({ operator: true })]);
    aChild = await createChild(a);
    aStory = await new SupabaseStoryRepository(a.db).createStory({
      parentId: a.id,
      childProfileId: aChild,
      isBaseline: false,
      shape: "shape1",
      language: "en",
      inputs,
    });
    await admin()
      .storage.from("story-audio")
      .upload(`stories/${aStory.storyId}/versions/${aStory.versionId}/opening.mp3`, new Blob(["audio"]), {
        contentType: "audio/mpeg",
      });
  });

  it("lets a parent read their own child profile, story and version", async () => {
    expect((await a.db.from("child_profiles").select("id").eq("id", aChild)).data).toHaveLength(1);
    expect((await a.db.from("stories").select("id").eq("id", aStory.storyId)).data).toHaveLength(1);
    expect((await a.db.from("story_versions").select("id").eq("id", aStory.versionId)).data).toHaveLength(1);
  });

  it("hides one parent's child profile, story, version and audio from another", async () => {
    expect((await b.db.from("child_profiles").select("id").eq("id", aChild)).data).toEqual([]);
    expect((await b.db.from("stories").select("id").eq("id", aStory.storyId)).data).toEqual([]);
    expect((await b.db.from("story_versions").select("id").eq("id", aStory.versionId)).data).toEqual([]);
    const download = await b.db.storage
      .from("story-audio")
      .download(`stories/${aStory.storyId}/versions/${aStory.versionId}/opening.mp3`);
    expect(download.error).not.toBeNull();
  });

  it("stops a parent from creating a story for someone else's child", async () => {
    const { error } = await b.db
      .from("stories")
      .insert({ parent_id: b.id, child_profile_id: aChild, is_baseline: false });
    expect(error).not.toBeNull();
  });

  it("stops a non-operator from creating a baseline story", async () => {
    const { error } = await a.db
      .from("stories")
      .insert({ parent_id: a.id, child_profile_id: null, is_baseline: true });
    expect(error).not.toBeNull();
  });

  describe("baseline stories", () => {
    let baseline: { storyId: string; versionId: string };
    let draftVersionId: string;

    beforeAll(async () => {
      const repo = new SupabaseStoryRepository(operator.db);
      baseline = await repo.createStory({
        parentId: operator.id,
        childProfileId: null,
        isBaseline: true,
        shape: "linear",
        language: "en",
        inputs,
      });
      ({ versionId: draftVersionId } = await repo.createVersion(baseline.storyId, {
        state: "in_review",
        shape: "linear",
        language: "en",
        inputs,
      }));
      await admin()
        .from("stories")
        .update({ published_version_id: baseline.versionId })
        .eq("id", baseline.storyId);
      for (const version of [baseline.versionId, draftVersionId]) {
        await admin()
          .storage.from("story-audio")
          .upload(`stories/${baseline.storyId}/versions/${version}/part1.mp3`, new Blob(["audio"]), {
            contentType: "audio/mpeg",
          });
      }
    });

    it("lets any parent read a published baseline story and its published audio", async () => {
      expect((await a.db.from("stories").select("id").eq("id", baseline.storyId)).data).toHaveLength(1);
      expect((await a.db.from("story_versions").select("id").eq("id", baseline.versionId)).data).toHaveLength(
        1,
      );
      const download = await a.db.storage
        .from("story-audio")
        .download(`stories/${baseline.storyId}/versions/${baseline.versionId}/part1.mp3`);
      expect(download.error).toBeNull();
    });

    it("hides unpublished versions of a baseline story and their audio", async () => {
      expect((await a.db.from("story_versions").select("id").eq("id", draftVersionId)).data).toEqual([]);
      const download = await a.db.storage
        .from("story-audio")
        .download(`stories/${baseline.storyId}/versions/${draftVersionId}/part1.mp3`);
      expect(download.error).not.toBeNull();
    });

    it("does not let a parent modify a baseline story or its version", async () => {
      await a.db.from("stories").update({ removed_at: new Date().toISOString() }).eq("id", baseline.storyId);
      await a.db.from("story_versions").update({ state: "removed" }).eq("id", baseline.versionId);
      const story = await admin().from("stories").select("removed_at").eq("id", baseline.storyId).single();
      const version = await admin()
        .from("story_versions")
        .select("state")
        .eq("id", baseline.versionId)
        .single();
      expect(story.data?.removed_at).toBeNull();
      expect(version.data?.state).toBe("generating");
    });

    it("lets a parent add a published baseline story to their own child's library only", async () => {
      const own = await a.db
        .from("library_entries")
        .insert({ child_profile_id: aChild, story_id: baseline.storyId });
      expect(own.error).toBeNull();
      const other = await b.db
        .from("library_entries")
        .insert({ child_profile_id: aChild, story_id: baseline.storyId });
      expect(other.error).not.toBeNull();
    });
  });

  describe("pilot events", () => {
    it("lets a parent record an event but not read events", async () => {
      const insert = await a.db
        .from("pilot_events")
        .insert({ event_type: "test_event", story_id: aStory.storyId });
      expect(insert.error).toBeNull();
      expect((await a.db.from("pilot_events").select("id")).data).toEqual([]);
    });

    it("lets the operator read events", async () => {
      const { data } = await operator.db.from("pilot_events").select("id").eq("parent_id", a.id);
      expect(data?.length).toBeGreaterThan(0);
    });

    it("stops a parent from recording an event as someone else", async () => {
      const { error } = await a.db.from("pilot_events").insert({ event_type: "spoof", parent_id: b.id });
      expect(error).not.toBeNull();
    });
  });

  it("keeps jobs away from parents", async () => {
    const { error } = await a.db
      .from("jobs")
      .insert({ kind: "generate_version", version_id: aStory.versionId });
    expect(error).not.toBeNull();
    // Parents have no privileges on jobs at all, so the read is refused rather than filtered.
    const read = await a.db.from("jobs").select("id");
    expect(read.data ?? []).toEqual([]);
  });
});
