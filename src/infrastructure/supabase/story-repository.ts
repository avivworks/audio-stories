import { AgeYearsSchema } from "@/schemas/profile";
import { err, ok, type Result } from "@/domain/shared/result";
import type { VersionState } from "@/domain/story/lifecycle";
import type { ValidationFailure } from "@/interfaces/errors";
import type {
  NewStory,
  NotFound,
  StoryInputs,
  StoryRepository,
  VersionRecord,
} from "@/interfaces/repositories";
import {
  StoryDocumentSchema,
  type Language,
  type ShapeId,
  type StoryDocument,
} from "@/schemas/story/v1/story";
import type { Json } from "./database.types";
import type { Db } from "./client";

// Works with either a parent's session client (row-level security applies) or the service client.
export class SupabaseStoryRepository implements StoryRepository {
  constructor(private readonly db: Db) {}

  async createStory(story: NewStory) {
    const { data, error } = await this.db
      .from("stories")
      .insert({
        parent_id: story.parentId,
        child_profile_id: story.childProfileId,
        is_baseline: story.isBaseline,
      })
      .select("id")
      .single();
    if (error) throw new Error(`Could not create story: ${error.message}`);
    const { versionId } = await this.createVersion(data.id, {
      state: "generating",
      shape: story.shape,
      language: story.language,
      inputs: story.inputs,
    });
    return { storyId: data.id, versionId };
  }

  async createVersion(
    storyId: string,
    version: {
      state: VersionState;
      shape: ShapeId;
      language: Language;
      inputs: StoryInputs;
      document?: StoryDocument | null;
    },
  ) {
    const { data: latest } = await this.db
      .from("story_versions")
      .select("version_number")
      .eq("story_id", storyId)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    const versionNumber = (latest?.version_number ?? 0) + 1;
    const { data, error } = await this.db
      .from("story_versions")
      .insert({
        story_id: storyId,
        version_number: versionNumber,
        state: version.state,
        shape: version.shape,
        language: version.language,
        inputs: version.inputs as unknown as Json,
        document: (version.document ?? null) as unknown as Json,
      })
      .select("id")
      .single();
    if (error) throw new Error(`Could not create version: ${error.message}`);
    return { versionId: data.id, versionNumber };
  }

  async getVersion(versionId: string): Promise<Result<VersionRecord, ValidationFailure | NotFound>> {
    const { data, error } = await this.db
      .from("story_versions")
      .select("*")
      .eq("id", versionId)
      .maybeSingle();
    if (error) throw new Error(`Could not read version: ${error.message}`);
    if (!data) return err({ kind: "not_found", message: `Version ${versionId} not found` });

    // Stored documents are external input too: validate before they reach domain logic.
    let document: StoryDocument | null = null;
    if (data.document !== null) {
      const parsed = StoryDocumentSchema.safeParse(data.document);
      if (!parsed.success) {
        return err({
          kind: "validation",
          message: `Stored document for version ${versionId} does not match schema v1`,
          details: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
        });
      }
      document = parsed.data;
    }
    return ok({
      id: data.id,
      storyId: data.story_id,
      versionNumber: data.version_number,
      state: data.state as VersionState,
      shape: data.shape as ShapeId,
      language: data.language as Language,
      inputs: data.inputs as unknown as StoryInputs,
      document,
      failure: data.failure,
    });
  }

  async getChildForVersion(versionId: string) {
    const { data, error } = await this.db
      .from("story_versions")
      .select(
        "stories!story_versions_story_id_fkey(child_profiles!stories_child_profile_id_fkey(nickname, age_years))",
      )
      .eq("id", versionId)
      .single();
    if (error) throw new Error(`Could not read child for version: ${error.message}`);
    const child = data.stories?.child_profiles;
    return child ? { nickname: child.nickname, ageYears: AgeYearsSchema.parse(child.age_years) } : null;
  }

  async updateVersion(
    versionId: string,
    changes: { state?: VersionState; document?: StoryDocument; failure?: unknown; inputs?: StoryInputs },
  ) {
    const { error } = await this.db
      .from("story_versions")
      .update({
        ...(changes.state !== undefined && { state: changes.state }),
        ...(changes.document !== undefined && { document: changes.document as unknown as Json }),
        ...(changes.failure !== undefined && { failure: changes.failure as Json }),
        ...(changes.inputs !== undefined && { inputs: changes.inputs as unknown as Json }),
        updated_at: new Date().toISOString(),
      })
      .eq("id", versionId);
    if (error) throw new Error(`Could not update version: ${error.message}`);
  }
}
