import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { generateVersion, giveUpGeneration } from "@/application/jobs/generate-version";
import { runNextJob, type RunnerDeps } from "@/application/jobs/runner";
import { ok, err } from "@/domain/shared/result";
import { english } from "@/infrastructure/language/english";
import { hebrew } from "@/infrastructure/language/hebrew";
import { SupabaseJobQueue } from "@/infrastructure/supabase/job-queue";
import { SupabaseStoryRepository } from "@/infrastructure/supabase/story-repository";
import type { ContentReviewer, ReviewVerdict } from "@/interfaces/content-reviewer";
import type { ProviderFailure } from "@/interfaces/errors";
import type { StoryGenerator, StoryRequest } from "@/interfaces/story-generator";
import { StoryDocumentSchema, type StoryDocument } from "@/schemas/story/v1/story";
import { shape1Story } from "../unit/story/fixtures/stories";
import { admin, createChild, createParent } from "./support/supabase";

const valid = StoryDocumentSchema.parse(shape1Story);
const withThreeEndings = {
  ...valid,
  segments: { ...valid.segments, ending3: { text: "Extra." } },
} as StoryDocument;
const outage: ProviderFailure = {
  kind: "provider",
  code: "unavailable",
  retryable: true,
  message: "503 from provider",
};

// Scripted providers: each call takes the next scripted answer and records the request.
function scripted() {
  const requests: StoryRequest[] = [];
  let stories: (StoryDocument | ProviderFailure)[] = [];
  let verdicts: ReviewVerdict[] = [];
  const generator: StoryGenerator = {
    async generate(request) {
      requests.push(request);
      const next = stories.shift() ?? valid;
      return "kind" in next ? err(next) : ok(next);
    },
  };
  const reviewer: ContentReviewer = {
    async review() {
      return ok(verdicts.shift() ?? { approved: true, reasons: [] });
    },
  };
  return {
    generator,
    reviewer,
    requests,
    script: (s: (StoryDocument | ProviderFailure)[], v: ReviewVerdict[] = []) => {
      stories = s;
      verdicts = v;
    },
  };
}

describe("generation job", () => {
  const stories = new SupabaseStoryRepository(admin());
  const queue = new SupabaseJobQueue(admin());
  let parentId: string;
  let childId: string;
  let providers: ReturnType<typeof scripted>;

  const deps = () => ({
    stories,
    generator: providers.generator,
    reviewer: providers.reviewer,
    languages: { en: english, he: hebrew },
  });

  const runner = (): RunnerDeps => ({
    queue,
    handlers: {
      generate_version: {
        run: (job) => generateVersion(job, deps()),
        giveUp: (job, m) => giveUpGeneration(job, m, deps()),
      },
      narrate_clip: { run: async () => {}, giveUp: async () => {} },
    },
  });

  const newVersion = async () => {
    const { versionId } = await stories.createStory({
      parentId,
      childProfileId: childId,
      isBaseline: false,
      shape: "shape1",
      language: "en",
      inputs: {
        world: "A seaside village",
        characters: "Noa",
        preferences: "kites",
        contentRules: "Nothing scary",
      },
    });
    await queue.enqueue({ kind: "generate_version", versionId });
    return versionId;
  };

  const version = async (id: string) => {
    const read = await stories.getVersion(id);
    if (!read.ok) throw new Error(read.error.message);
    return read.value;
  };

  beforeAll(async () => {
    const parent = await createParent();
    parentId = parent.id;
    childId = await createChild(parent, "Noa");
  });

  beforeEach(async () => {
    providers = scripted();
    await admin().from("jobs").delete().neq("id", 0);
  });

  it("moves a story that passes the rules and the review into review", async () => {
    const id = await newVersion();
    providers.script([valid]);
    expect(await runNextJob(runner())).toBe(true);
    const v = await version(id);
    expect(v.state).toBe("in_review");
    expect(v.document).toEqual(valid);
  });

  it("sends the child's nickname and age with the parent's inputs", async () => {
    await newVersion();
    await runNextJob(runner());
    expect(providers.requests[0]).toMatchObject({
      childNickname: "Noa",
      ageYears: 4,
      world: "A seaside village",
      contentRules: "Nothing scary",
      shape: "shape1",
    });
  });

  it("regenerates once with the rule failure as a note, then succeeds (AE3)", async () => {
    const id = await newVersion();
    providers.script([withThreeEndings, valid]);
    await runNextJob(runner());
    expect(providers.requests).toHaveLength(2);
    expect(providers.requests[1]!.note).toContain("ending3");
    expect((await version(id)).state).toBe("in_review");
  });

  it("fails with the reasons after a second rule failure, with no draft shown", async () => {
    const id = await newVersion();
    providers.script([withThreeEndings, withThreeEndings]);
    await runNextJob(runner());
    const v = await version(id);
    expect(v.state).toBe("failed");
    expect(v.document).toBeNull();
    expect(v.failure).toMatchObject({ kind: "rules", retryable: true });
    expect(JSON.stringify(v.failure)).toContain("ending3");
  });

  it("treats a safety-review rejection like a rule failure", async () => {
    const id = await newVersion();
    providers.script(
      [valid, valid],
      [
        { approved: false, reasons: ["Too scary"] },
        { approved: false, reasons: ["Too scary"] },
      ],
    );
    await runNextJob(runner());
    const v = await version(id);
    expect(v.state).toBe("failed");
    expect(v.failure).toMatchObject({ kind: "review", reasons: ["Too scary"] });
  });

  it("retries a provider outage later instead of failing the story", async () => {
    const id = await newVersion();
    providers.script([outage]);
    await runNextJob(runner());
    expect((await version(id)).state).toBe("generating");
    const { data } = await admin().from("jobs").select("state, attempts, run_after, last_error").single();
    expect(data).toMatchObject({ state: "queued", attempts: 1, last_error: "503 from provider" });
    expect(new Date(data!.run_after).getTime()).toBeGreaterThan(Date.now());
  });

  it("marks the story failed and retryable once a provider outage runs out of attempts", async () => {
    const id = await newVersion();
    await admin().from("jobs").update({ max_attempts: 1 }).neq("id", 0);
    providers.script([outage]);
    await runNextJob(runner());
    const v = await version(id);
    expect(v.state).toBe("failed");
    expect(v.failure).toMatchObject({ kind: "provider", retryable: true });
    const { data } = await admin().from("jobs").select("state").single();
    expect(data?.state).toBe("failed");
  });

  it("does nothing for a version that already left generation", async () => {
    const id = await newVersion();
    await stories.updateVersion(id, { state: "in_review", document: valid }, "generating");
    await runNextJob(runner());
    expect(providers.requests).toHaveLength(0);
    const { data } = await admin().from("jobs").select("state").single();
    expect(data?.state).toBe("succeeded");
  });

  it("reports an idle queue", async () => {
    expect(await runNextJob(runner())).toBe(false);
  });
});
