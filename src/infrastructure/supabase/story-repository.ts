import type { Manifest } from "@/schemas/story/v1/manifest";
import { AgeYearsSchema } from "@/schemas/profile";
import { err, ok, type Result } from "@/domain/shared/result";
import type { VersionState } from "@/domain/story/lifecycle";
import type { ValidationFailure } from "@/interfaces/errors";
import type {
  NewStory,
  NotFound,
  StoryInputs,
  StoryRepository,
  StorySummary,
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

const SUMMARY_COLUMNS =
  "id, child_profile_id, is_baseline, published_version_id, removed_at, created_at, story_versions!story_versions_story_id_fkey(id, version_number, state, shape, language, document)";

interface SummaryRow {
  id: string;
  child_profile_id: string | null;
  is_baseline: boolean;
  published_version_id: string | null;
  removed_at: string | null;
  created_at: string;
  story_versions: {
    id: string;
    version_number: number;
    state: string;
    shape: string;
    language: string;
    document: Json | null;
  }[];
}

function toSummary(row: SummaryRow): StorySummary | null {
  const latest = [...row.story_versions].sort((a, b) => b.version_number - a.version_number)[0];
  if (!latest) return null;
  const title = (latest.document as { title?: unknown } | null)?.title;
  return {
    storyId: row.id,
    childProfileId: row.child_profile_id,
    isBaseline: row.is_baseline,
    publishedVersionId: row.published_version_id,
    removedAt: row.removed_at,
    createdAt: row.created_at,
    latest: {
      versionId: latest.id,
      versionNumber: latest.version_number,
      state: latest.state as VersionState,
      shape: latest.shape as ShapeId,
      language: latest.language as Language,
      title: typeof title === "string" ? title : null,
    },
  };
}

// Works with either a parent's session client (row-level security applies) or the service client.
export class SupabaseStoryRepository implements StoryRepository {
  constructor(private readonly db: Db) {}

  async listForChild(childProfileId: string) {
    const { data, error } = await this.db
      .from("stories")
      .select(SUMMARY_COLUMNS)
      .eq("child_profile_id", childProfileId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(`Could not list stories: ${error.message}`);
    return data.map(toSummary).filter((summary): summary is StorySummary => summary !== null);
  }

  async getStory(storyId: string) {
    const { data, error } = await this.db
      .from("stories")
      .select(SUMMARY_COLUMNS)
      .eq("id", storyId)
      .maybeSingle();
    if (error) throw new Error(`Could not read story: ${error.message}`);
    return data ? toSummary(data) : null;
  }

  async listBaselines(options: { includeUnpublished: boolean }) {
    let query = this.db.from("stories").select(SUMMARY_COLUMNS).eq("is_baseline", true);
    if (!options.includeUnpublished) query = query.not("published_version_id", "is", null);
    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(`Could not list baseline stories: ${error.message}`);
    return data.map(toSummary).filter((summary): summary is StorySummary => summary !== null);
  }

  async addToLibrary(childProfileId: string, storyId: string) {
    const { error } = await this.db
      .from("library_entries")
      .upsert({ child_profile_id: childProfileId, story_id: storyId }, { ignoreDuplicates: true });
    if (error) throw new Error(`Could not add story to library: ${error.message}`);
  }

  async libraryStoryIds(childProfileId: string) {
    const { data, error } = await this.db
      .from("library_entries")
      .select("story_id")
      .eq("child_profile_id", childProfileId);
    if (error) throw new Error(`Could not read library: ${error.message}`);
    return data.map((row) => row.story_id);
  }

  async setRemoved(storyId: string, removed: boolean) {
    const { error } = await this.db
      .from("stories")
      .update({ removed_at: removed ? new Date().toISOString() : null })
      .eq("id", storyId);
    if (error) throw new Error(`Could not update story: ${error.message}`);
  }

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

  async publishVersion(versionId: string, manifest: Manifest) {
    const { data, error } = await this.db
      .from("story_versions")
      .update({
        state: "published",
        manifest: manifest as unknown as Json,
        updated_at: new Date().toISOString(),
      })
      .eq("id", versionId)
      .select("story_id")
      .single();
    if (error) throw new Error(`Could not publish version: ${error.message}`);
    const { error: storyError } = await this.db
      .from("stories")
      .update({ published_version_id: versionId, removed_at: null })
      .eq("id", data.story_id);
    if (storyError) throw new Error(`Could not point story at published version: ${storyError.message}`);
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
