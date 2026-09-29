import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  approve,
  createStory,
  discard,
  editSlot,
  quickApproveTapped,
  regenerate,
  removeStory,
  type StoryServiceDeps,
} from "@/application/story-service";
import { english } from "@/infrastructure/language/english";
import { hebrew } from "@/infrastructure/language/hebrew";
import { SupabaseAudioStore } from "@/infrastructure/supabase/audio-store";
import { SupabaseJobQueue } from "@/infrastructure/supabase/job-queue";
import { SupabaseNarrationRepository } from "@/infrastructure/supabase/narration-repository";
import { SupabasePilotEvents } from "@/infrastructure/supabase/pilot-events";
import { SupabaseStoryRepository } from "@/infrastructure/supabase/story-repository";
import { StoryDocumentSchema } from "@/schemas/story/v1/story";
import { shape3Story } from "../unit/story/fixtures/stories";
import { admin, createChild, createParent, type TestParent } from "./support/supabase";

const document = StoryDocumentSchema.parse(shape3Story);
const inputs = {
  world: "A seaside village",
  characters: "Noa",
  preferences: "",
  contentRules: "Nothing scary",
};

describe("story service (acting as the parent)", () => {
  let parent: TestParent;
  let childId: string;
  let deps: StoryServiceDeps;
  let wakes = 0;

  const serviceDb = admin();
  const stories = () => new SupabaseStoryRepository(parent.db);
  const version = async (id: string) => {
    const read = await stories().getVersion(id);
    if (!read.ok) throw new Error(read.error.message);
    return read.value;
  };
  const events = async (type: string, versionId: string) =>
    (
      await serviceDb
        .from("pilot_events")
        .select("event_type, properties")
        .eq("version_id", versionId)
        .eq("event_type", type)
    ).data ?? [];

  // A story whose latest version is in review with the Shape 3 fixture.
  const inReview = async () => {
    const created = await createStory(
      { parentId: parent.id, childProfileId: childId, shape: "shape3", language: "en", inputs },
      deps,
    );
    await serviceDb
      .from("story_versions")
      .update({ state: "in_review", document })
      .eq("id", created.versionId);
    return created;
  };

  beforeAll(async () => {
    parent = await createParent();
    childId = await createChild(parent);
    const queue = new SupabaseJobQueue(serviceDb);
    deps = {
      stories: new SupabaseStoryRepository(parent.db),
      queue,
      narration: {
        stories: new SupabaseStoryRepository(serviceDb),
        narration: new SupabaseNarrationRepository(serviceDb),
        audio: new SupabaseAudioStore(serviceDb),
        queue,
        synthesizer: {
          synthesize: async () => ({
            ok: false,
            error: { kind: "provider", code: "rejected", retryable: false, message: "unused" },
          }),
        },
      },
      events: new SupabasePilotEvents(parent.db),
      languages: { en: english, he: hebrew },
      wakeRunner: () => {
        wakes++;
      },
    };
  });

  beforeEach(async () => {
    wakes = 0;
    await serviceDb.from("jobs").delete().neq("id", 0);
  });

  it("creates a story, queues its generation and wakes the runner", async () => {
    const { storyId, versionId } = await createStory(
      { parentId: parent.id, childProfileId: childId, shape: "shape1", language: "he", inputs },
      deps,
    );
    expect((await version(versionId)).state).toBe("generating");
    const { data } = await serviceDb.from("jobs").select("kind, version_id").eq("version_id", versionId);
    expect(data).toEqual([{ kind: "generate_version", version_id: versionId }]);
    expect(wakes).toBe(1);
    expect((await stories().listForChild(childId)).map((s) => s.storyId)).toContain(storyId);
  });

  it("saves a valid edit to a draft in place", async () => {
    const { versionId } = await inReview();
    const text = `${document.segments.opening!.text} The sun was warm.`;
    const result = await editSlot(versionId, { kind: "segment", key: "opening" }, text, deps);
    expect(result).toEqual({ ok: true, value: { versionId } });
    expect((await version(versionId)).document?.segments.opening?.text).toBe(text);
  });

  it("rejects an edit that puts a pick into a shared scene, and saves nothing", async () => {
    const { versionId } = await inReview();
    const result = await editSlot(
      versionId,
      { kind: "segment", key: "middle" },
      "Back from the forest they rested.",
      deps,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.reasons?.join()).toContain("forest");
    expect((await version(versionId)).document).toEqual(document);
  });

  it("edits of a published story create version 2 while version 1 stays published (AE1)", async () => {
    const { storyId, versionId } = await inReview();
    await serviceDb.from("story_versions").update({ state: "published" }).eq("id", versionId);
    await serviceDb.from("stories").update({ published_version_id: versionId }).eq("id", storyId);

    const result = await editSlot(
      versionId,
      { kind: "segment", key: "ending1" },
      `${document.segments.ending1!.text} Yay.`,
      deps,
    );
    expect(result.ok).toBe(true);
    const newId = result.ok ? result.value.versionId : "";
    expect(newId).not.toBe(versionId);
    expect(await version(newId)).toMatchObject({ state: "in_review", versionNumber: 2 });
    expect((await version(versionId)).state).toBe("published");
    expect((await stories().getStory(storyId))?.publishedVersionId).toBe(versionId);
  });

  it("records a Quick approve tap and leaves the story in review (AE7)", async () => {
    const { versionId } = await inReview();
    await quickApproveTapped(versionId, deps);
    expect((await version(versionId)).state).toBe("in_review");
    expect(await events("quick_approve_tapped", versionId)).toHaveLength(1);
  });

  it("approves a draft: locks it, starts narration per slot and records review time", async () => {
    const { versionId } = await inReview();
    const result = await approve(versionId, 95_000, deps);
    expect(result.ok).toBe(true);
    expect((await version(versionId)).state).toBe("narrating");
    const { count } = await serviceDb
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .eq("version_id", versionId)
      .eq("kind", "narrate_clip");
    expect(count).toBe(11);
    expect((await events("approved", versionId))[0]?.properties).toMatchObject({
      reviewMs: 95_000,
      shape: "shape3",
    });
  });

  it("refuses to approve a draft whose text breaks the story rules, however it was written", async () => {
    const { versionId } = await inReview();
    // Written straight through the API with the parent's session, skipping editSlot's checks.
    const broken = structuredClone(document);
    broken.segments.middle = { text: "Back from the forest they rested." };
    const write = await parent.db.from("story_versions").update({ document: broken }).eq("id", versionId);
    expect(write.error).toBeNull();

    const result = await approve(versionId, null, deps);
    expect(result).toMatchObject({ ok: false, error: { code: "rules_failed" } });
    expect((await version(versionId)).state).toBe("in_review");
  });

  it("refuses to approve a story that is still generating", async () => {
    const { versionId } = await createStory(
      { parentId: parent.id, childProfileId: childId, shape: "shape1", language: "en", inputs },
      deps,
    );
    const result = await approve(versionId, null, deps);
    expect(result).toMatchObject({ ok: false, error: { code: "illegal_transition" } });
  });

  it("refuses to approve a published version and changes nothing (illegal transition)", async () => {
    const { versionId } = await inReview();
    await serviceDb.from("story_versions").update({ state: "published" }).eq("id", versionId);
    const result = await approve(versionId, null, deps);
    expect(result).toMatchObject({ ok: false, error: { kind: "business", code: "illegal_transition" } });
    expect((await version(versionId)).state).toBe("published");
    const { count } = await serviceDb
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .eq("version_id", versionId)
      .eq("kind", "narrate_clip");
    expect(count).toBe(0);
  });

  it("regenerates a draft in place with the parent's note", async () => {
    const { versionId } = await inReview();
    await regenerate(versionId, "Make the ending funnier", deps);
    const v = await version(versionId);
    expect(v.state).toBe("generating");
    expect(v.inputs.note).toBe("Make the ending funnier");
    expect(wakes).toBeGreaterThan(0);
  });

  it("regenerating a published story makes a new generating version", async () => {
    const { versionId } = await inReview();
    await serviceDb.from("story_versions").update({ state: "published" }).eq("id", versionId);
    const result = await regenerate(versionId, "", deps);
    expect(result.ok && result.value.versionId).not.toBe(versionId);
    if (result.ok) expect((await version(result.value.versionId)).state).toBe("generating");
  });

  it("discards a draft", async () => {
    const { versionId } = await inReview();
    await discard(versionId, deps);
    expect((await version(versionId)).state).toBe("discarded");
  });

  it("removes a story from the child's library", async () => {
    const { storyId } = await inReview();
    await removeStory(storyId, deps);
    expect((await stories().getStory(storyId))?.removedAt).not.toBeNull();
  });

  it("does not let another parent act on the story", async () => {
    const { versionId } = await inReview();
    const other = await createParent();
    const result = await approve(versionId, null, {
      ...deps,
      stories: new SupabaseStoryRepository(other.db),
    });
    expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect((await version(versionId)).state).toBe("in_review");
  });
});
