import { beforeAll, describe, expect, it } from "vitest";
import { SupabaseJobQueue } from "@/infrastructure/supabase/job-queue";
import { SupabaseStoryRepository } from "@/infrastructure/supabase/story-repository";
import { StoryDocumentSchema } from "@/schemas/story/v1/story";
import { shape1Story } from "../unit/story/fixtures/stories";
import { admin, createChild, createParent, type TestParent } from "./support/supabase";

const inputs = { world: "A forest", characters: "Noa", preferences: "", contentRules: "" };

describe("story repository", () => {
  let parent: TestParent;
  let childId: string;

  beforeAll(async () => {
    parent = await createParent();
    childId = await createChild(parent);
  });

  const newStory = () =>
    new SupabaseStoryRepository(parent.db).createStory({
      parentId: parent.id,
      childProfileId: childId,
      isBaseline: false,
      shape: "shape1",
      language: "en",
      inputs,
    });

  it("creates a story with version 1 in generating, and numbers later versions", async () => {
    const repo = new SupabaseStoryRepository(parent.db);
    const { storyId, versionId } = await newStory();
    const first = await repo.getVersion(versionId);
    expect(first.ok && first.value).toMatchObject({
      versionNumber: 1,
      state: "generating",
      document: null,
      inputs,
    });
    const second = await repo.createVersion(storyId, {
      state: "in_review",
      shape: "shape1",
      language: "en",
      inputs,
    });
    expect(second.versionNumber).toBe(2);
  });

  it("stores and returns a valid document", async () => {
    const { versionId } = await newStory();
    const document = StoryDocumentSchema.parse(shape1Story);
    // Finishing generation is the job's move, so it runs on the service client.
    await new SupabaseStoryRepository(admin()).updateVersion(
      versionId,
      { state: "in_review", document },
      "generating",
    );
    const read = await new SupabaseStoryRepository(parent.db).getVersion(versionId);
    expect(read.ok && read.value.document).toEqual(document);
    expect(read.ok && read.value.state).toBe("in_review");
  });

  it("leaves a version alone when it is no longer in the expected state", async () => {
    const repo = new SupabaseStoryRepository(admin());
    const { versionId } = await newStory();
    const document = StoryDocumentSchema.parse(shape1Story);
    expect(await repo.updateVersion(versionId, { state: "in_review", document }, "generating")).toBe(true);
    // A stale job still thinks the version is generating.
    expect(await repo.updateVersion(versionId, { state: "failed" }, "generating")).toBe(false);
    const read = await repo.getVersion(versionId);
    expect(read.ok && read.value.state).toBe("in_review");
  });

  it("rejects a stored document that does not match the schema", async () => {
    const repo = new SupabaseStoryRepository(parent.db);
    const { versionId } = await newStory();
    await admin()
      .from("story_versions")
      .update({ document: { schemaVersion: 1, shape: "shape1" } })
      .eq("id", versionId);
    const read = await repo.getVersion(versionId);
    expect(read.ok).toBe(false);
    if (!read.ok) expect(read.error.kind).toBe("validation");
  });

  it("returns not_found for a version the parent cannot see", async () => {
    const other = await createParent();
    const { versionId } = await newStory();
    const read = await new SupabaseStoryRepository(other.db).getVersion(versionId);
    expect(read.ok).toBe(false);
    if (!read.ok) expect(read.error.kind).toBe("not_found");
  });
});

describe("job queue", () => {
  let versionId: string;

  beforeAll(async () => {
    const parent = await createParent();
    const childId = await createChild(parent);
    ({ versionId } = await new SupabaseStoryRepository(parent.db).createStory({
      parentId: parent.id,
      childProfileId: childId,
      isBaseline: false,
      shape: "shape1",
      language: "en",
      inputs,
    }));
    // Other test files' jobs must not interfere with claim assertions.
    await admin().from("jobs").delete().neq("id", 0);
  });

  it("never gives the same job to two concurrent claims", async () => {
    const queue = new SupabaseJobQueue(admin());
    const ids = await Promise.all(
      Array.from({ length: 5 }, () => queue.enqueue({ kind: "generate_version", versionId })),
    );
    const claims = await Promise.all(
      Array.from({ length: 10 }, () => new SupabaseJobQueue(admin()).claim(300)),
    );
    const claimed = claims.filter((job) => job !== null).map((job) => job!.id);
    expect(new Set(claimed).size).toBe(claimed.length);
    expect(claimed.sort()).toEqual(ids.sort());
    await Promise.all(claimed.map((id) => queue.succeed(id)));
  });

  it("does not return a job scheduled for later", async () => {
    const queue = new SupabaseJobQueue(admin());
    const id = await queue.enqueue({ kind: "generate_version", versionId });
    expect((await queue.claim(300))?.id).toBe(id);
    await queue.retryLater(id, "provider unavailable", 60);
    expect(await queue.claim(300)).toBeNull();
    await queue.fail(id, "done with test");
  });

  it("reclaims a job whose lease expired after a crash", async () => {
    const shortLease = new SupabaseJobQueue(admin());
    const id = await shortLease.enqueue({ kind: "narrate_clip", versionId, slotKey: "opening" });
    const first = await shortLease.claim(1);
    expect(first?.id).toBe(id);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const again = await shortLease.claim(1);
    expect(again?.id).toBe(id);
    expect(again?.attempts).toBe(2);
    await shortLease.succeed(id);
  });
});
